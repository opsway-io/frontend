import { FunctionComponent, ReactNode } from "react";
import {
  Box,
  Button,
  Card,
  Chip,
  Container,
  Divider,
  List,
  ListItem,
  ListItemDecorator,
  Sheet,
  Stack,
  Table,
  Typography,
} from "@mui/joy";
import { BsCheckLg } from "react-icons/bs";
import { createLazyFileRoute } from "@tanstack/react-router";
import { Helmet } from "react-helmet";

export const Route = createLazyFileRoute("/pricing/")({
  component: Index,
});

interface ProductTierSpec {
  tier: "Free" | "Pro" | "Scale";
  price: string;
  summary: string;
  highlighted?: boolean;
}

interface ProductPricingSpec {
  name: string;
  tagline: string;
  accentColor: string;
  url: string;
  overageRate: string;
  tiers: ProductTierSpec[];
}

const PRODUCT_PRICING: ProductPricingSpec[] = [
  {
    name: "Opsway Monitoring",
    tagline:
      "Multi-location probes, anomaly detection, status pages, and on-call alerting.",
    accentColor: "#79ab5d",
    url: "https://monitoring.opsway.eu",
    overageRate: "PAYG overage on Pro/Scale: €1.00 / extra monitor",
    tiers: [
      {
        tier: "Free",
        price: "€0",
        summary: "5 monitors · 1 status page · 60s checks · 7d retention",
      },
      {
        tier: "Pro",
        price: "€9",
        highlighted: true,
        summary: "50 monitors · 5 status pages · 30s checks · 30d retention",
      },
      {
        tier: "Scale",
        price: "€39",
        summary: "250 monitors · 25 status pages · 10s checks · 90d–365d retention",
      },
    ],
  },
  {
    name: "Opsway Log Search",
    tagline:
      "Semantic vector & SQL log engine, OTLP ingestion, and built-in MCP server.",
    accentColor: "#5185a5",
    url: "https://logs.opsway.eu",
    overageRate: "PAYG overage on Pro/Scale: €0.50 / extra GB",
    tiers: [
      {
        tier: "Free",
        price: "€0",
        summary: "1 GB / mo · 7d hot / 14d cold retention · SQL & vector search",
      },
      {
        tier: "Pro",
        price: "€12",
        highlighted: true,
        summary: "50 GB / mo · 30d retention · PII redaction & PAYG overage",
      },
      {
        tier: "Scale",
        price: "€49",
        summary:
          "500 GB / mo SaaS (unlimited on BYOC) · 90d–365d retention",
      },
    ],
  },
  {
    name: "Agent Context",
    tagline:
      "Git AST parsing & Kubernetes manifest GraphRAG for line-level root-cause diagnosis.",
    accentColor: "#2dd4bf",
    url: "https://agent-context.opsway.eu",
    overageRate: "PAYG overage on Pro/Scale: €10 / project · €2 / repo",
    tiers: [
      {
        tier: "Free",
        price: "€0",
        summary: "1 project · 3 repos · 25k GraphRAG vector chunks",
      },
      {
        tier: "Pro",
        price: "€12",
        highlighted: true,
        summary: "5 projects · 25 repos · 250k chunks · webhook re-indexing",
      },
      {
        tier: "Scale",
        price: "€49",
        summary:
          "25 projects · 150 repos · 2M chunks (unlimited on BYOC)",
      },
    ],
  },
  {
    name: "Autonomous Agents",
    tagline:
      "Managed AI SRE investigations, Unified MCP Gateway, and automated remediation.",
    accentColor: "#a871b7",
    url: "https://agents.opsway.eu",
    overageRate: "PAYG overage on Pro/Scale: €0.25 / run · €5 / 1M tokens",
    tiers: [
      {
        tier: "Free",
        price: "€0",
        summary: "3 AI runs / mo · 100k tokens · Unlimited BYOA & MCP",
      },
      {
        tier: "Pro",
        price: "€15",
        highlighted: true,
        summary: "30 AI runs / mo · 2M tokens · 1-click remediation · 90d history",
      },
      {
        tier: "Scale",
        price: "€59",
        summary:
          "250 AI runs / mo · 20M tokens · Auto-remediation · 180d–365d history",
      },
    ],
  },
];

const ENTERPRISE_PLATFORM_FEATURES = [
  "BYOC Data Plane (Model 2) — run any product's data plane inside your own VPC/cluster via outbound reverse tunnel with unlimited self-hosted ingestion & repos",
  "SSO / SAML & SCIM workspace identity management",
  "Audit log export & up to 365-day compliance retention across products",
  "Priority 24/7 support & dedicated SLA",
];

function Index() {
  return (
    <>
      <Helmet>
        <title>Pricing - opsway.eu</title>
        <meta
          name="keywords"
          content="pricing, plans, free, pro, scale, enterprise platform, byoc, unlimited team members"
        />
      </Helmet>

      <Container maxWidth="lg" sx={{ pt: { xs: 8, md: 12 }, pb: 10 }}>
        <Box sx={{ textAlign: "center", maxWidth: 780, mx: "auto" }}>
          <Stack
            direction="row"
            spacing={1}
            justifyContent="center"
            alignItems="center"
            flexWrap="wrap"
          >
            <Typography level="body-md" fontWeight={600} textColor="primary.300">
              Pricing
            </Typography>
            <Chip size="sm" variant="soft" color="success">
              Unlimited team members on every plan
            </Chip>
          </Stack>
          <Typography
            level="h1"
            sx={{
              mt: 1.5,
              fontSize: { xs: "2.25rem", md: "3rem" },
              fontWeight: 600,
              letterSpacing: "-0.02em",
              lineHeight: 1.15,
            }}
          >
            Pay only for the products you use
          </Typography>

          <Typography
            textColor="text.secondary"
            sx={{ mt: 2.5, fontSize: { xs: "1.05rem", md: "1.2rem" } }}
          >
            Every Opsway product is completely standalone—start Free, invite your
            entire engineering team at no per-seat cost, and scale each product
            independently (Free · Pro · Scale) on one unified invoice.
          </Typography>
        </Box>

        {/* 4 Isolated Product Pricing Cards */}
        <Box
          sx={{
            mt: { xs: 6, md: 8 },
            display: "grid",
            gap: { xs: 2.5, md: 3 },
            gridTemplateColumns: { xs: "1fr", md: "repeat(2, 1fr)" },
            alignItems: "stretch",
          }}
        >
          {PRODUCT_PRICING.map((product) => (
            <ProductPricingCard key={product.name} product={product} />
          ))}
        </Box>

        {/* Workspace-Level Enterprise Platform Add-on */}
        <Card
          variant="outlined"
          sx={{
            mt: 4,
            p: { xs: 3, md: 4 },
            borderRadius: "xl",
            borderColor: "primary.600",
            gap: 2.5,
          }}
        >
          <Stack
            direction={{ xs: "column", md: "row" }}
            justifyContent="space-between"
            alignItems={{ xs: "flex-start", md: "center" }}
            gap={2}
          >
            <Box>
              <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
                <Typography level="h3" sx={{ fontSize: "1.35rem", fontWeight: 600 }}>
                  Enterprise Platform
                </Typography>
                <Chip size="sm" variant="soft" color="primary">
                  Workspace Add-on
                </Chip>
              </Stack>
              <Typography level="body-sm" textColor="text.secondary" sx={{ mt: 0.75, maxWidth: 640 }}>
                Add self-hosted BYOC Data Planes, enterprise identity, compliance
                exports, and priority 24/7 support to any workspace—regardless of
                which products you run.
              </Typography>
            </Box>

            <Stack
              direction={{ xs: "row", md: "column" }}
              alignItems={{ xs: "center", md: "flex-end" }}
              spacing={1}
              sx={{ flexShrink: 0 }}
            >
              <Stack direction="row" alignItems="baseline" spacing={0.75}>
                <Typography
                  sx={{
                    fontSize: "2.25rem",
                    fontWeight: 600,
                    letterSpacing: "-0.03em",
                    lineHeight: 1,
                  }}
                >
                  €99
                </Typography>
                <Typography level="body-sm" textColor="text.tertiary">
                  / month
                </Typography>
              </Stack>
              <Button
                component="a"
                href="https://my.opsway.eu/billing"
                size="md"
                variant="solid"
                color="primary"
              >
                Enable in Hub
              </Button>
            </Stack>
          </Stack>

          <Divider />

          <List
            size="sm"
            sx={{
              display: "grid",
              gridTemplateColumns: { xs: "1fr", md: "repeat(2, 1fr)" },
              gap: 1,
              "--ListItem-paddingX": "0px",
              "--ListItemDecorator-size": "26px",
            }}
          >
            {ENTERPRISE_PLATFORM_FEATURES.map((feature) => (
              <ListItem key={feature}>
                <ListItemDecorator sx={{ color: "primary.400" }}>
                  <BsCheckLg />
                </ListItemDecorator>
                <Typography level="body-sm" textColor="text.secondary">
                  {feature}
                </Typography>
              </ListItem>
            ))}
          </List>
        </Card>

        <Typography
          level="h2"
          textAlign="center"
          sx={{
            mt: { xs: 10, md: 12 },
            mb: 4,
            fontSize: { xs: "1.5rem", md: "1.875rem" },
            fontWeight: 600,
            letterSpacing: "-0.02em",
          }}
        >
          Quota &amp; feature comparison
        </Typography>

        <FeatureOverview />
      </Container>
    </>
  );
}

const ProductPricingCard: FunctionComponent<{ product: ProductPricingSpec }> = ({
  product,
}) => {
  return (
    <Card
      variant="outlined"
      sx={{
        p: { xs: 2.5, md: 3.5 },
        borderRadius: "xl",
        gap: 2.5,
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
      }}
    >
      <Stack spacing={2}>
        <Stack direction="row" justifyContent="space-between" alignItems="flex-start" gap={1}>
          <Box>
            <Stack direction="row" spacing={1} alignItems="center">
              <Box
                sx={{
                  width: 10,
                  height: 10,
                  borderRadius: "50%",
                  bgcolor: product.accentColor,
                  flexShrink: 0,
                }}
              />
              <Typography level="title-lg">{product.name}</Typography>
            </Stack>
            <Typography level="body-sm" textColor="text.secondary" sx={{ mt: 0.75 }}>
              {product.tagline}
            </Typography>
          </Box>
        </Stack>

        <Stack spacing={1.25}>
          {product.tiers.map((tier) => (
            <Sheet
              key={tier.tier}
              variant="soft"
              sx={{
                p: 1.75,
                borderRadius: "md",
                border: "1px solid",
                borderColor: tier.highlighted ? "primary.600" : "divider",
                bgcolor: tier.highlighted
                  ? "rgba(81, 133, 165, 0.12)"
                  : "background.level1",
              }}
            >
              <Stack
                direction="row"
                justifyContent="space-between"
                alignItems="baseline"
                gap={1}
              >
                <Stack direction="row" spacing={1} alignItems="center">
                  <Typography level="title-sm">{tier.tier}</Typography>
                  {tier.highlighted && (
                    <Chip size="sm" variant="soft" color="primary">
                      Popular
                    </Chip>
                  )}
                </Stack>
                <Stack direction="row" alignItems="baseline" spacing={0.5}>
                  <Typography level="title-lg" fontWeight={700}>
                    {tier.price}
                  </Typography>
                  <Typography level="body-xs" textColor="text.tertiary">
                    / mo
                  </Typography>
                </Stack>
              </Stack>
              <Typography level="body-xs" textColor="text.secondary" sx={{ mt: 0.5 }}>
                {tier.summary}
              </Typography>
            </Sheet>
          ))}
        </Stack>
      </Stack>

      <Stack spacing={1.5}>
        <Typography level="body-xs" textColor="text.tertiary">
          {product.overageRate}
        </Typography>
        <Stack direction="row" spacing={1}>
          <Button
            component="a"
            href="https://my.opsway.eu/billing"
            size="sm"
            variant="solid"
            color="primary"
            sx={{ flex: 1 }}
          >
            Start Free in Hub
          </Button>
          <Button
            component="a"
            href={`${product.url}/info`}
            size="sm"
            variant="outlined"
            color="neutral"
          >
            Product Guide
          </Button>
        </Stack>
      </Stack>
    </Card>
  );
};

interface Feature {
  name: string;
  free?: boolean | string | number | ReactNode;
  pro?: boolean | string | number | ReactNode;
  scale?: boolean | string | number | ReactNode;
}

const renderValue = (value: Feature["free"]): ReactNode => {
  if (value === undefined || value === null || value === false) {
    return (
      <Typography component="span" textColor="text.tertiary">
        —
      </Typography>
    );
  }

  if (value === "yes" || value === true) {
    return (
      <Box
        component="span"
        sx={{
          color: "primary.400",
          display: "inline-flex",
          verticalAlign: "middle",
        }}
      >
        <BsCheckLg title="yes" />
      </Box>
    );
  }

  return value as ReactNode;
};

const FeatureOverview: FunctionComponent = () => {
  const features: Feature[] = [
    {
      name: "Team members (all products)",
      free: "Unlimited",
      pro: "Unlimited",
      scale: "Unlimited",
    },
    {
      name: "Unified MCP Gateway & BYO Agent",
      free: "yes",
      pro: "yes",
      scale: "yes",
    },
    {
      name: "Pay-as-you-go overage protection",
      free: "24h / +10% grace",
      pro: "72h grace + PAYG",
      scale: "72h grace + PAYG",
    },
    {
      name: "Monitoring — Monitors & heartbeats",
      free: "5 monitors · 5 heartbeats",
      pro: "50 monitors · 50 heartbeats",
      scale: "250 monitors · 250 heartbeats",
    },
    {
      name: "Monitoring — Status pages & escalations",
      free: "1 page · 1 policy",
      pro: "5 pages · 5 policies",
      scale: "25 pages · 25 policies",
    },
    {
      name: "Monitoring — Check interval & retention",
      free: "60s · 7 days",
      pro: "30s · 30 days",
      scale: "10s · 90d (up to 365d)",
    },
    {
      name: "Log Search — Monthly ingestion (SaaS)",
      free: "1 GB / mo",
      pro: "50 GB / mo",
      scale: "500 GB / mo (Unlimited BYOC)",
    },
    {
      name: "Log Search — Hot / cold retention",
      free: "7d hot / 14d cold",
      pro: "30d hot / 30d cold",
      scale: "90d default (up to 365d)",
    },
    {
      name: "Agent Context — Indexed projects & repos",
      free: "1 project · 3 repos",
      pro: "5 projects · 25 repos",
      scale: "25 projects · 150 repos",
    },
    {
      name: "Agent Context — GraphRAG vector chunks",
      free: "25,000",
      pro: "250,000",
      scale: "2,000,000",
    },
    {
      name: "Autonomous Agents — Managed AI runs",
      free: "3 / mo (100k tokens)",
      pro: "30 / mo (2M tokens)",
      scale: "250 / mo (20M tokens)",
    },
    {
      name: "Autonomous Agents — Remediation & history",
      free: "14 days",
      pro: "1-click · 90 days",
      scale: "Auto · 180d (up to 365d)",
    },
    {
      name: "Custom status page domain & branding",
      free: "yes",
      pro: "yes",
      scale: "yes",
    },
    {
      name: "BYOC Data Plane, SSO/SAML & 24/7 SLA",
      free: "Enterprise Platform (€99/mo)",
      pro: "Enterprise Platform (€99/mo)",
      scale: "Enterprise Platform (€99/mo)",
    },
  ];

  return (
    <Sheet
      variant="outlined"
      sx={{
        maxWidth: 1000,
        mx: "auto",
        borderRadius: "lg",
        overflow: "auto",
      }}
    >
      <Table
        size="md"
        hoverRow
        sx={{
          minWidth: 520,
          "--TableCell-paddingX": { xs: "12px", md: "20px" },
          "--TableCell-paddingY": "12px",
          "& th, & td": { fontSize: { xs: "sm", md: "md" } },
          "& thead th": { bgcolor: "background.level1" },
          "& thead th:not(:first-of-type), & tbody td": { textAlign: "right" },
          "& tbody th": { fontWeight: 500, color: "text.primary" },
          "& tbody td": { color: "text.secondary" },
        }}
      >
        <thead>
          <tr>
            <th style={{ width: "36%" }}>Capability</th>
            <th>Free</th>
            <th>Pro</th>
            <th>Scale</th>
          </tr>
        </thead>

        <tbody>
          {features.map((feature) => (
            <tr key={feature.name}>
              <th scope="row">{feature.name}</th>
              <td>{renderValue(feature.free)}</td>
              <td>{renderValue(feature.pro)}</td>
              <td>{renderValue(feature.scale)}</td>
            </tr>
          ))}
        </tbody>
      </Table>
    </Sheet>
  );
};
