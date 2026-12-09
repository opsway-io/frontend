import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Divider,
  FormControl,
  FormLabel,
  Input,
  Sheet,
  Stack,
  Typography,
} from "@mui/joy";
import { FunctionComponent, useState } from "react";
import type {
  DataPlaneMode,
  TeamDataPlane,
} from "../../../../api/endpoints/dataPlanes";
import type { ProductSlug } from "../../../../api/endpoints/platform";
import ConfirmDialog from "../../../../components/ConfirmDialog/ConfirmDialog";
import SettingsCard from "../../../../components/SettingsCard/SettingsCard";
import useAuthenticationStore from "../../../../hooks/authentication.store";
import {
  useConfigureDataPlane,
  useRotateDataPlaneToken,
  useTeamDataPlanes,
} from "../../../../hooks/dataPlanes.query";

const PRODUCT_META: Record<
  ProductSlug,
  { title: string; subtitle: string; helmChart: string; defaultPort: number }
> = {
  log_search: {
    title: "Log Search",
    subtitle:
      "Model 1 ships logs via Vector/OTel to logs.opsway.eu. Model 2 runs Log Search + Milvus inside your VPC over an outbound opsway-relay reverse tunnel.",
    helmChart: "./deploy/helm/log-search",
    defaultPort: 8080,
  },
  monitoring: {
    title: "Monitoring",
    subtitle:
      "Model 1 probes from Opsway global PoPs. Model 2 runs private probers & data plane inside your internal cluster over opsway-relay.",
    helmChart: "opsway/monitoring-dataplane",
    defaultPort: 8002,
  },
  pantomath: {
    title: "Agent Context (Pantomath)",
    subtitle:
      "Model 1 indexes repositories in Opsway Cloud. Model 2 keeps source code graphs & embeddings strictly inside your own cluster.",
    helmChart: "opsway/pantomath-dataplane",
    defaultPort: 8000,
  },
  managed_agent: {
    title: "Autonomous Agents",
    subtitle:
      "Model 1 runs investigations on Opsway Hub. Model 2 executes agent workers & remediation runners inside your private VPC.",
    helmChart: "opsway/agents-dataplane",
    defaultPort: 8003,
  },
};

function buildHelmSnippet(
  dp: TeamDataPlane,
  teamId: number,
  tokenPlaceholder: string,
): string {
  const meta = PRODUCT_META[dp.product];
  if (dp.product === "log_search") {
    return `helm install opsway-log-search ${meta.helmChart} \\
  --namespace opsway-log-search --create-namespace \\
  --set relay.enabled=true \\
  --set relay.token="${tokenPlaceholder}" \\
  --set relay.region="${dp.region || "eu-central-1"}" \\
  --set localCollector.tenantId="team_${teamId}"`;
  }
  return `# Run opsway-relay sidecar next to your self-hosted ${meta.title} service:
OPSWAY_HUB_URL="https://api.opsway.eu" \\
OPSWAY_RELAY_TOKEN="${tokenPlaceholder}" \\
OPSWAY_UPSTREAM_URL="http://127.0.0.1:${meta.defaultPort}" \\
OPSWAY_RELAY_REGION="${dp.region || "eu-central-1"}" \\
./opsway-relay`;
}

const DataPlanesTab: FunctionComponent = () => {
  const teamId = useAuthenticationStore((state) => state.currentTeamId) || 1;
  const { data, isLoading, refetch } = useTeamDataPlanes();
  const configureMutation = useConfigureDataPlane();
  const rotateMutation = useRotateDataPlaneToken();

  const [revealedTokens, setRevealedTokens] = useState<
    Partial<Record<ProductSlug, string>>
  >({});
  const [regionDrafts, setRegionDrafts] = useState<
    Partial<Record<ProductSlug, string>>
  >({});
  const [nameDrafts, setNameDrafts] = useState<
    Partial<Record<ProductSlug, string>>
  >({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<
    | { type: "mode"; dp: TeamDataPlane; mode: DataPlaneMode }
    | { type: "rotate"; dp: TeamDataPlane }
    | null
  >(null);

  const handleCopy = async (id: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleSetMode = async (dp: TeamDataPlane, mode: DataPlaneMode) => {
    setErrorMsg(null);
    try {
      const res = await configureMutation.mutateAsync({
        product: dp.product,
        payload: {
          mode,
          displayName: nameDrafts[dp.product] ?? dp.displayName ?? "",
          region: regionDrafts[dp.product] ?? dp.region ?? "eu-central-1",
        },
      });
      if (res?.relayToken) {
        setRevealedTokens((prev) => ({
          ...prev,
          [dp.product]: res.relayToken,
        }));
      }
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to update data plane mode",
      );
    }
  };

  const handleRotate = async (product: ProductSlug) => {
    setErrorMsg(null);
    try {
      const res = await rotateMutation.mutateAsync(product);
      if (res?.relayToken) {
        setRevealedTokens((prev) => ({
          ...prev,
          [product]: res.relayToken,
        }));
      }
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to rotate relay token",
      );
    }
  };

  const dataPlanes = data?.dataPlanes ?? [];

  return (
    <Stack spacing={3}>
      <SettingsCard
        title="Product Data Planes (Managed SaaS vs. Enterprise BYOC)"
        description="Every Opsway product supports Model 1 (Opsway Managed SaaS with a lightweight shipper) and Model 2 (Enterprise BYOC Data Plane inside your own VPC connected via outbound opsway-relay reverse tunnel — zero inbound firewall rules)."
        headerAction={
          <Button variant="outlined" size="sm" onClick={() => refetch()}>
            Refresh status
          </Button>
        }
      >
        <Stack spacing={2.5}>
          {errorMsg && (
            <Alert color="danger" variant="soft">
              {errorMsg}
            </Alert>
          )}

          {isLoading ? (
            <Box sx={{ display: "flex", justifyContent: "center", py: 4 }}>
              <CircularProgress size="sm" />
            </Box>
          ) : (
            dataPlanes.map((dp) => {
              const meta = PRODUCT_META[dp.product];
              const isByoc = dp.mode === "byoc_tunnel";
              const revealed = revealedTokens[dp.product];
              const snippetToken = revealed || "opsway_dp_<YOUR_RELAY_TOKEN>";
              const helmCmd = buildHelmSnippet(dp, teamId, snippetToken);

              return (
                <Sheet
                  key={dp.product}
                  variant="outlined"
                  sx={{ p: 2.5, borderRadius: "md" }}
                >
                  <Stack spacing={2}>
                    <Box
                      sx={{
                        display: "flex",
                        flexWrap: "wrap",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 1.5,
                      }}
                    >
                      <Box>
                        <Stack direction="row" spacing={1} alignItems="center">
                          <Typography level="title-md">{meta.title}</Typography>
                          <Chip
                            size="sm"
                            variant="soft"
                            color={
                              !isByoc
                                ? "primary"
                                : dp.connected
                                  ? "success"
                                  : "warning"
                            }
                          >
                            {!isByoc
                              ? "Model 1: Managed SaaS"
                              : dp.connected
                                ? "Model 2: BYOC Connected"
                                : "Model 2: BYOC Waiting for Relay"}
                          </Chip>
                          {isByoc && dp.agentVersion && (
                            <Chip size="sm" variant="outlined" color="neutral">
                              relay v{dp.agentVersion}
                            </Chip>
                          )}
                        </Stack>
                        <Typography level="body-xs" sx={{ mt: 0.5 }}>
                          {meta.subtitle}
                        </Typography>
                      </Box>

                      <Stack direction="row" spacing={1}>
                        <Button
                          size="sm"
                          variant={!isByoc ? "solid" : "outlined"}
                          color={!isByoc ? "primary" : "neutral"}
                          disabled={configureMutation.isPending}
                          onClick={() => {
                            if (!isByoc) return;
                            setPendingAction({
                              type: "mode",
                              dp,
                              mode: "managed_saas",
                            });
                          }}
                        >
                          Managed SaaS
                        </Button>
                        <Button
                          size="sm"
                          variant={isByoc ? "solid" : "outlined"}
                          color={isByoc ? "primary" : "neutral"}
                          disabled={configureMutation.isPending}
                          onClick={() => {
                            if (isByoc) return;
                            setPendingAction({
                              type: "mode",
                              dp,
                              mode: "byoc_tunnel",
                            });
                          }}
                        >
                          BYOC Reverse Tunnel
                        </Button>
                      </Stack>
                    </Box>

                    {isByoc && (
                      <>
                        <Divider />
                        <Stack
                          direction={{ xs: "column", sm: "row" }}
                          spacing={2}
                          alignItems={{ sm: "flex-end" }}
                        >
                          <FormControl sx={{ flex: 1 }}>
                            <FormLabel>Cluster Name</FormLabel>
                            <Input
                              size="sm"
                              placeholder="e.g. EU-Central Production"
                              value={
                                nameDrafts[dp.product] ?? dp.displayName ?? ""
                              }
                              onChange={(e) =>
                                setNameDrafts((prev) => ({
                                  ...prev,
                                  [dp.product]: e.target.value,
                                }))
                              }
                            />
                          </FormControl>
                          <FormControl sx={{ width: { xs: "100%", sm: 180 } }}>
                            <FormLabel>Region</FormLabel>
                            <Input
                              size="sm"
                              placeholder="eu-central-1"
                              value={regionDrafts[dp.product] ?? dp.region ?? ""}
                              onChange={(e) =>
                                setRegionDrafts((prev) => ({
                                  ...prev,
                                  [dp.product]: e.target.value,
                                }))
                              }
                            />
                          </FormControl>
                          <Button
                            size="sm"
                            variant="soft"
                            disabled={configureMutation.isPending}
                            onClick={() => handleSetMode(dp, "byoc_tunnel")}
                          >
                            Save metadata
                          </Button>
                          <Button
                            size="sm"
                            variant="outlined"
                            color="warning"
                            disabled={rotateMutation.isPending}
                            onClick={() =>
                              setPendingAction({ type: "rotate", dp })
                            }
                          >
                            Rotate relay token
                          </Button>
                        </Stack>

                        {revealed && (
                          <Alert color="success" variant="soft">
                            <Stack spacing={1} sx={{ width: "100%" }}>
                              <Typography level="title-sm">
                                One-time Relay Token (copy now — it will not be
                                shown again)
                              </Typography>
                              <Stack
                                direction="row"
                                spacing={1}
                                alignItems="center"
                              >
                                <Typography
                                  level="body-xs"
                                  sx={{
                                    fontFamily: "monospace",
                                    wordBreak: "break-all",
                                    flex: 1,
                                  }}
                                >
                                  {revealed}
                                </Typography>
                                <Button
                                  size="sm"
                                  variant="solid"
                                  color="success"
                                  onClick={() =>
                                    handleCopy(`tok-${dp.product}`, revealed)
                                  }
                                >
                                  {copiedId === `tok-${dp.product}`
                                    ? "Copied"
                                    : "Copy token"}
                                </Button>
                              </Stack>
                            </Stack>
                          </Alert>
                        )}

                        <Box>
                          <Stack
                            direction="row"
                            justifyContent="space-between"
                            alignItems="center"
                            sx={{ mb: 0.5 }}
                          >
                            <Typography level="body-xs" fontWeight="lg">
                              Deploy BYOC Data Plane + Outbound Relay (
                              {dp.tokenPrefix
                                ? `token prefix: ${dp.tokenPrefix}…`
                                : "generate token above"}
                              )
                            </Typography>
                            <Button
                              size="sm"
                              variant="plain"
                              onClick={() =>
                                handleCopy(`cmd-${dp.product}`, helmCmd)
                              }
                            >
                              {copiedId === `cmd-${dp.product}`
                                ? "Copied"
                                : "Copy command"}
                            </Button>
                          </Stack>
                          <Sheet
                            variant="soft"
                            sx={{
                              p: 1.5,
                              borderRadius: "sm",
                              fontFamily: "monospace",
                              fontSize: "0.75rem",
                              whiteSpace: "pre-wrap",
                              overflowX: "auto",
                            }}
                          >
                            {helmCmd}
                          </Sheet>
                        </Box>
                      </>
                    )}
                  </Stack>
                </Sheet>
              );
            })
          )}
        </Stack>
      </SettingsCard>

      <ConfirmDialog
        open={Boolean(pendingAction)}
        title={
          pendingAction?.type === "rotate"
            ? `Rotate ${PRODUCT_META[pendingAction.dp.product].title} relay token?`
            : pendingAction
              ? `Switch ${PRODUCT_META[pendingAction.dp.product].title} to ${
                  pendingAction.mode === "byoc_tunnel"
                    ? "BYOC Reverse Tunnel"
                    : "Managed SaaS"
                }?`
              : ""
        }
        confirmLabel={
          pendingAction?.type === "rotate"
            ? "Rotate token"
            : pendingAction?.mode === "byoc_tunnel"
              ? "Switch to BYOC"
              : "Switch to Managed SaaS"
        }
        confirmColor={pendingAction?.type === "rotate" ? "danger" : "warning"}
        loading={
          pendingAction?.type === "rotate"
            ? rotateMutation.isPending
            : configureMutation.isPending
        }
        onClose={() => setPendingAction(null)}
        onConfirm={() => {
          if (!pendingAction) return;
          const action = pendingAction;
          if (action.type === "rotate") {
            void handleRotate(action.dp.product).finally(() =>
              setPendingAction(null),
            );
          } else {
            void handleSetMode(action.dp, action.mode).finally(() =>
              setPendingAction(null),
            );
          }
        }}
      >
        {pendingAction?.type === "rotate" ? (
          <>
            Rotating the relay token for{" "}
            <strong>{PRODUCT_META[pendingAction.dp.product].title}</strong> will
            immediately revoke the existing token and disconnect any active{" "}
            <code>opsway-relay</code> sidecar until updated with the new token.
          </>
        ) : pendingAction?.mode === "byoc_tunnel" ? (
          <>
            UI and Unified MCP traffic for{" "}
            <strong>{PRODUCT_META[pendingAction.dp.product].title}</strong> will
            route through your cluster&apos;s outbound{" "}
            <code>opsway-relay</code> reverse tunnel instead of Opsway Managed
            SaaS.
          </>
        ) : pendingAction ? (
          <>
            UI and Unified MCP traffic for{" "}
            <strong>{PRODUCT_META[pendingAction.dp.product].title}</strong> will
            switch back to Opsway Managed SaaS and disconnect any active BYOC
            reverse tunnel routing.
          </>
        ) : null}
      </ConfirmDialog>
    </Stack>
  );
};

export default DataPlanesTab;
