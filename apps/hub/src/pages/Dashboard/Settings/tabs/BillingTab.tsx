import {
  Alert,
  Box,
  Button,
  Card,
  Chip,
  List,
  ListItem,
  ListItemDecorator,
  Stack,
  Typography,
} from "@mui/joy";
import {
  BillingBillableSlug,
  BillingEntitlementTier,
  BillingProductSlug,
  ProductBillingShell,
  ProductUsageCard,
  ShellQuotaItem,
  ShellStatItem,
} from "@opsway/shell";
import { enqueueSnackbar } from "notistack";
import { FunctionComponent, useMemo, useState } from "react";
import { BsCheckLg } from "react-icons/bs";
import { IoOpenOutline, IoShieldCheckmarkOutline } from "react-icons/io5";
import type { TeamUsageResponse } from "../../../../api/endpoints/suite";
import ConfirmDialog from "../../../../components/ConfirmDialog/ConfirmDialog";
import Placeholder from "../../../../components/Placeholder/Placeholder";
import { usePlatformProducts } from "../../../../hooks/platform.query";
import {
  useEntitlements,
  useTeamUsage,
  useUpdateEntitlement,
} from "../../../../hooks/suite.query";
import {
  useBillingSummary,
  useCurrentTeam,
  useOpenCustomerPortal,
  useResumeSubscription,
  useUpsertProductAddon,
} from "../../../../hooks/team.query";
import { getSubdomainMode } from "../../../../routes/subdomain";
import { normalizePlanId } from "../billingPlans";
import UsageTab from "./UsageTab";

const PRODUCT_META: Record<
  BillingProductSlug,
  { title: string; description: string; accentColor: string }
> = {
  monitoring: {
    title: "Opsway Monitoring",
    description:
      "Multi-location probes, IsolationForest anomaly detection, status pages, and on-call alerting.",
    accentColor: "#79ab5d",
  },
  log_search: {
    title: "Opsway Log Search",
    description:
      "Milvus vector & SQL log engine, OTLP log ingestion, semantic log search, and built-in MCP server.",
    accentColor: "#5185a5",
  },
  pantomath: {
    title: "Agent Context",
    description:
      "Git AST parsing & Kubernetes manifest property graph for line-level root-cause diagnosis.",
    accentColor: "#2dd4bf",
  },
  managed_agent: {
    title: "Autonomous Agents",
    description:
      "Managed AI SRE investigations, Unified MCP Gateway (/v1/mcp), and automated remediation.",
    accentColor: "#a871b7",
  },
};

const DEFAULT_ENTERPRISE_PLATFORM = {
  product: "platform" as const,
  tier: "ENTERPRISE" as const,
  name: "Enterprise Platform",
  description:
    "Workspace-wide add-on for self-hosted BYOC Data Planes, enterprise identity, compliance, and dedicated support.",
  price: 99,
  currency: "eur",
  interval: "month",
  lookupKey: "addon_platform_enterprise",
  features: [
    "BYOC Data Plane (Model 2) — run product data planes in your own VPC/cluster via outbound reverse tunnel with unlimited self-hosted ingestion & repos",
    "SSO / SAML & SCIM workspace identity management",
    "Audit log export & up to 365-day compliance retention",
    "Priority 24/7 support & dedicated SLA",
  ],
};

function getProductQuotasAndStats(
  product: BillingProductSlug,
  usage?: TeamUsageResponse,
): { quotas: ShellQuotaItem[]; stats: ShellStatItem[] } {
  if (!usage) return { quotas: [], stats: [] };

  switch (product) {
    case "monitoring":
      return {
        quotas: usage.products.monitoring.quotas,
        stats: [
          { label: "Probe Executions", value: usage.products.monitoring.probeExecutions },
          { label: "Active Heartbeats", value: usage.products.monitoring.activeHeartbeats },
          { label: "Incidents Opened", value: usage.products.monitoring.incidentsOpened },
          { label: "Notifications Sent", value: usage.products.monitoring.notificationsSent },
          ...(usage.products.monitoring.retentionDays
            ? [
                {
                  label: "Check Retention",
                  value: `${usage.products.monitoring.retentionDays}d`,
                },
              ]
            : []),
        ],
      };
    case "log_search":
      return {
        quotas: usage.products.logSearch.quotas,
        stats: [
          { label: "Events Ingested", value: usage.products.logSearch.eventsIngested },
          { label: "Active Services", value: usage.products.logSearch.activeServices },
          { label: "Trigger Rules", value: usage.products.logSearch.triggerRules },
          { label: "Log-Triggered RCAs", value: usage.products.logSearch.logTriggeredInvestigations },
          ...(usage.products.logSearch.retentionDays
            ? [
                {
                  label: "Hot Retention",
                  value: `${usage.products.logSearch.retentionDays}d`,
                },
              ]
            : []),
        ],
      };
    case "pantomath":
      return {
        quotas: usage.products.pantomath.quotas,
        stats: [
          { label: "Linked Repos", value: usage.products.pantomath.linkedRepositories },
          { label: "Vector Chunks", value: usage.products.pantomath.vectorChunks },
          { label: "Graph Edges", value: usage.products.pantomath.graphEdges },
          { label: "Queries Executed", value: usage.products.pantomath.queriesExecuted },
        ],
      };
    case "managed_agent":
      return {
        quotas: usage.products.managedAgent.quotas,
        stats: [
          { label: "Managed Runs", value: usage.products.managedAgent.managedRuns },
          { label: "BYOA Runs", value: usage.products.managedAgent.byoaRuns },
          { label: "LLM Tokens Used", value: usage.products.managedAgent.tokensUsed },
          { label: "MCP Calls", value: usage.products.managedAgent.mcpCalls },
        ],
      };
  }
}

const ALL_PRODUCTS: BillingProductSlug[] = [
  "monitoring",
  "log_search",
  "pantomath",
  "managed_agent",
];

const BillingTab: FunctionComponent = () => {
  const subdomainMode = getSubdomainMode();
  const scopedProduct: BillingProductSlug | null =
    subdomainMode === "monitoring"
      ? "monitoring"
      : subdomainMode === "agent-context"
        ? "pantomath"
        : null;

  const { data: team, isPending: isLoadingTeam } = useCurrentTeam();
  const { data: billingSummary } = useBillingSummary();
  const { data: entitlementsData } = useEntitlements();
  const { data: usageData } = useTeamUsage("current_cycle");
  const { data: platformProducts } = usePlatformProducts();

  const customerPortal = useOpenCustomerPortal();
  const upsertAddon = useUpsertProductAddon();
  const resumeSub = useResumeSubscription();
  const updateEntitlement = useUpdateEntitlement();
  const [pendingDowngrade, setPendingDowngrade] = useState<{
    product: BillingBillableSlug;
    label: string;
  } | null>(null);

  const returnUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/billing`
      : undefined;

  const enforcementByProduct = useMemo(() => {
    const map: Partial<Record<BillingProductSlug, NonNullable<TeamUsageResponse["enforcement"]>[number]>> = {};
    for (const item of usageData?.enforcement ?? []) {
      map[item.product] = item;
    }
    return map;
  }, [usageData?.enforcement]);

  if (isLoadingTeam) return <Placeholder />;

  const isProductVisible = (product: BillingProductSlug) =>
    platformProducts?.products?.[product] !== false;

  const currentPlanId = normalizePlanId(
    billingSummary?.paymentPlan ?? team?.paymentPlan,
  );
  const canManageBilling = billingSummary?.canManageBilling ?? true;
  const subscription = billingSummary?.subscription ?? null;
  const entitlements =
    billingSummary?.entitlements ?? entitlementsData?.entitlements ?? [];
  const getEnt = (product: BillingBillableSlug) =>
    entitlements.find((e) => e.product === product);
  const getAddonCatalog = (product: BillingProductSlug) =>
    billingSummary?.catalog?.addons?.find((a) => a.product === product);

  const enterprisePlatform =
    billingSummary?.catalog?.enterprisePlatform ?? DEFAULT_ENTERPRISE_PLATFORM;
  const enterprisePlatformActive =
    billingSummary?.enterprisePlatformEnabled ??
    (getEnt("platform")?.tier === "ENTERPRISE" && getEnt("platform")?.enabled === true);

  const hasActiveSubscription =
    billingSummary?.hasActiveSubscription ??
    (Boolean(subscription?.stripeSubscriptionId) ||
      entitlements.some((e) => e.tier !== "FREE") ||
      enterprisePlatformActive ||
      currentPlanId !== "FREE");

  const isMutating =
    customerPortal.isPending ||
    upsertAddon.isPending ||
    resumeSub.isPending ||
    updateEntitlement.isPending;

  const openCustomerPortal = () => {
    customerPortal.mutate(returnUrl, {
      onSuccess: (url) => {
        if (url) window.location.assign(url);
      },
      onError: () => {
        enqueueSnackbar("Failed to open the billing portal", {
          variant: "error",
        });
      },
    });
  };

  const handleResumeSubscription = () => {
    resumeSub.mutate(undefined, {
      onSuccess: () => {
        enqueueSnackbar("Subscription resumed", { variant: "success" });
      },
      onError: (error) => {
        enqueueSnackbar(error.message || "Failed to resume subscription", {
          variant: "error",
        });
      },
    });
  };

  const executeSelectPlan = (
    product: BillingBillableSlug,
    tier: BillingEntitlementTier,
  ) => {
    upsertAddon.mutate(
      { product, tier, returnUrl },
      {
        onSuccess: (res) => {
          setPendingDowngrade(null);
          if (res?.checkoutUrl) {
            window.location.assign(res.checkoutUrl);
            return;
          }
          const label =
            product === "platform"
              ? enterprisePlatform.name
              : PRODUCT_META[product].title;
          enqueueSnackbar(
            tier === "FREE"
              ? `${label} downgraded to Free`
              : `Updated ${label} to ${tier === "SCALE" ? "Scale" : tier === "PRO" ? "Pro" : "Enterprise"}`,
            { variant: "success" },
          );
        },
        onError: (error) => {
          enqueueSnackbar(error.message || "Failed to update product plan", {
            variant: "error",
          });
        },
      },
    );
  };

  const handleSelectPlan = (
    product: BillingBillableSlug,
    tier: BillingEntitlementTier,
  ) => {
    if (tier === "FREE") {
      const label =
        product === "platform"
          ? enterprisePlatform.name
          : PRODUCT_META[product].title;
      setPendingDowngrade({ product, label });
      return;
    }
    executeSelectPlan(product, tier);
  };

  const handleToggleProduct = (product: BillingProductSlug, enabled: boolean) => {
    const ent = getEnt(product);
    updateEntitlement.mutate(
      { product, tier: ent?.tier ?? "FREE", enabled },
      {
        onSuccess: () => {
          enqueueSnackbar(
            `${PRODUCT_META[product].title} ${enabled ? "enabled" : "disabled"}`,
            { variant: "success" },
          );
        },
        onError: (error) => {
          enqueueSnackbar(error.message || "Failed to update product status", {
            variant: "error",
          });
        },
      },
    );
  };

  const downgradeConfirmDialog = (
    <ConfirmDialog
      open={Boolean(pendingDowngrade)}
      title={
        pendingDowngrade?.product === "platform"
          ? `Remove ${pendingDowngrade.label} add-on?`
          : `Downgrade ${pendingDowngrade?.label ?? "product"} to Free?`
      }
      confirmLabel={
        pendingDowngrade?.product === "platform"
          ? "Remove Add-on"
          : "Downgrade to Free"
      }
      loading={upsertAddon.isPending}
      onClose={() => setPendingDowngrade(null)}
      onConfirm={() => {
        if (!pendingDowngrade) return;
        executeSelectPlan(pendingDowngrade.product, "FREE");
      }}
    >
      {pendingDowngrade?.product === "platform" ? (
        <>
          Removing <strong>{pendingDowngrade.label}</strong> will revoke
          workspace-level Enterprise features including BYOC Data Plane
          routing, SSO/SAML, and extended compliance retention.
        </>
      ) : (
        <>
          Downgrading <strong>{pendingDowngrade?.label}</strong> to the Free
          tier will lower monthly quotas and retention limits to Free tier
          ceilings.
        </>
      )}
    </ConfirmDialog>
  );

  // Product-scoped billing view on standalone product subdomains
  if (scopedProduct) {
    const meta = PRODUCT_META[scopedProduct];
    const { quotas, stats } = getProductQuotasAndStats(scopedProduct, usageData);
    return (
      <Stack spacing={3}>
        <ProductBillingShell
          product={scopedProduct}
          title={meta.title}
          description={meta.description}
          accentColor={meta.accentColor}
          teamPlan={currentPlanId}
          subscription={subscription}
          entitlement={getEnt(scopedProduct)}
          quotas={quotas}
          stats={stats}
          enforcement={enforcementByProduct[scopedProduct]}
          addonCatalog={getAddonCatalog(scopedProduct)}
          canManageBilling={canManageBilling}
          isBusy={isMutating}
          hubBillingUrl="https://my.opsway.eu/billing"
          hubUsageUrl="https://my.opsway.eu/billing"
          onToggleEnabled={(enabled) => handleToggleProduct(scopedProduct, enabled)}
          onSelectAddonTier={(tier) => handleSelectPlan(scopedProduct, tier)}
          onOpenCustomerPortal={openCustomerPortal}
          onResumeSubscription={handleResumeSubscription}
        />
        <UsageTab embedded />
        {downgradeConfirmDialog}
      </Stack>
    );
  }

  // Main Opsway Hub (my.opsway.eu): product-first billing + Enterprise Platform add-on
  const isCanceling = Boolean(subscription?.cancelAtPeriodEnd);
  const isPastDue = subscription?.status === "past_due";

  return (
    <Stack spacing={3}>
      {isPastDue && (
        <Alert
          color="danger"
          variant="soft"
          endDecorator={
            canManageBilling && (
              <Button size="sm" color="danger" onClick={openCustomerPortal}>
                Update Payment Method
              </Button>
            )
          }
        >
          Your subscription payment is past due. Please update your payment method in the billing portal.
        </Alert>
      )}

      {isCanceling && (
        <Alert
          color="warning"
          variant="soft"
          endDecorator={
            canManageBilling && (
              <Button
                size="sm"
                color="warning"
                loading={resumeSub.isPending}
                onClick={handleResumeSubscription}
              >
                Resume Subscription
              </Button>
            )
          }
        >
          Your subscription is scheduled to cancel at the end of the current billing period.
        </Alert>
      )}

      {!canManageBilling && (
        <Alert color="neutral" variant="soft">
          Only team owners can change product subscriptions or manage payment methods.
        </Alert>
      )}

      <Stack
        direction={{ xs: "column", sm: "row" }}
        justifyContent="space-between"
        alignItems={{ xs: "stretch", sm: "flex-end" }}
        gap={2}
      >
        <Box>
          <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
            <Typography level="title-lg">Product Subscriptions &amp; Billing</Typography>
            <Chip size="sm" variant="soft" color="success">
              Unlimited team members
            </Chip>
          </Stack>
          <Typography level="body-sm" textColor="text.secondary" sx={{ mt: 0.5 }}>
            Pay only for the Opsway products you use. Each product starts on its Free tier and scales independently (Free · Pro · Scale) on one unified invoice.
          </Typography>
        </Box>
        <Stack direction="row" spacing={1} flexWrap="wrap">
          {hasActiveSubscription && (
            <Button
              variant="outlined"
              color="neutral"
              endDecorator={<IoOpenOutline />}
              loading={customerPortal.isPending}
              disabled={!canManageBilling}
              onClick={openCustomerPortal}
            >
              Manage subscription (billing portal)
            </Button>
          )}
        </Stack>
      </Stack>

      {/* Isolated Per-Product Subscriptions & Live Quotas */}
      <Box
        sx={{
          display: "grid",
          gap: 2,
          gridTemplateColumns: { xs: "1fr", lg: "repeat(2, 1fr)" },
        }}
      >
        {ALL_PRODUCTS.filter(isProductVisible).map((product) => {
          const meta = PRODUCT_META[product];
          const { quotas, stats } = getProductQuotasAndStats(product, usageData);
          return (
            <ProductUsageCard
              key={product}
              product={product}
              title={meta.title}
              description={meta.description}
              accentColor={meta.accentColor}
              entitlement={getEnt(product)}
              quotas={quotas}
              stats={stats}
              enforcement={enforcementByProduct[product]}
              addonCatalog={getAddonCatalog(product)}
              canManageBilling={canManageBilling}
              isBusy={isMutating}
              onToggleEnabled={(enabled) => handleToggleProduct(product, enabled)}
              onSelectAddonTier={(tier) => handleSelectPlan(product, tier)}
            />
          );
        })}
      </Box>

      {/* Workspace-Level Enterprise Platform Add-on */}
      <Card
        variant="outlined"
        sx={{
          p: { xs: 2.5, md: 3 },
          bgcolor: "background.surface",
          borderColor: enterprisePlatformActive ? "primary.500" : "divider",
          gap: 2,
        }}
      >
        <Stack
          direction={{ xs: "column", md: "row" }}
          justifyContent="space-between"
          alignItems={{ xs: "flex-start", md: "center" }}
          gap={2}
        >
          <Stack direction="row" spacing={1.5} alignItems="flex-start">
            <Box
              sx={{
                p: 1,
                borderRadius: "sm",
                bgcolor: "rgba(107, 160, 194, 0.16)",
                color: "primary.300",
                mt: 0.25,
              }}
            >
              <IoShieldCheckmarkOutline size={22} />
            </Box>
            <Box>
              <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
                <Typography level="title-md">{enterprisePlatform.name}</Typography>
                <Chip size="sm" variant="soft" color="neutral">
                  Workspace Add-on
                </Chip>
                {enterprisePlatformActive && (
                  <Chip size="sm" variant="soft" color="success">
                    Active
                  </Chip>
                )}
              </Stack>
              <Typography level="body-sm" textColor="text.secondary" sx={{ mt: 0.5 }}>
                {enterprisePlatform.description}
              </Typography>
            </Box>
          </Stack>

          <Stack
            direction={{ xs: "row", md: "column" }}
            alignItems={{ xs: "center", md: "flex-end" }}
            spacing={1}
            sx={{ flexShrink: 0 }}
          >
            <Stack direction="row" alignItems="baseline" spacing={0.5}>
              <Typography level="h3" fontWeight={700}>
                €{enterprisePlatform.price}
              </Typography>
              <Typography level="body-xs" textColor="text.tertiary">
                / {enterprisePlatform.interval}
              </Typography>
            </Stack>
            {enterprisePlatformActive ? (
              <Button
                size="sm"
                variant="outlined"
                color="neutral"
                disabled={!canManageBilling || isMutating}
                onClick={() => handleSelectPlan("platform", "FREE")}
              >
                Remove Add-on
              </Button>
            ) : (
              <Button
                size="sm"
                variant="solid"
                color="primary"
                disabled={!canManageBilling || isMutating}
                onClick={() => handleSelectPlan("platform", "ENTERPRISE")}
              >
                Add Enterprise Platform
              </Button>
            )}
          </Stack>
        </Stack>

        <List
          size="sm"
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr", md: "repeat(2, 1fr)" },
            gap: 0.75,
            "--ListItem-paddingX": "0px",
            "--ListItemDecorator-size": "24px",
          }}
        >
          {enterprisePlatform.features.map((feature) => (
            <ListItem key={feature}>
              <ListItemDecorator sx={{ color: "primary.400" }}>
                <BsCheckLg />
              </ListItemDecorator>
              <Typography level="body-xs" textColor="text.secondary">
                {feature}
              </Typography>
            </ListItem>
          ))}
        </List>
      </Card>

      {/* Unified Platform Analytics, Trends, Top Consumers & Overage Protection */}
      <Box sx={{ pt: 1 }}>
        <UsageTab embedded />
      </Box>

      {downgradeConfirmDialog}
    </Stack>
  );
};

export default BillingTab;
