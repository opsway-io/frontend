import {
  Box,
  Button,
  Card,
  Chip,
  CircularProgress,
  DialogContent,
  DialogTitle,
  Divider,
  FormControl,
  FormLabel,
  Input,
  Modal,
  ModalDialog,
  Option,
  Radio,
  RadioGroup,
  Select,
  Stack,
  Switch,
  Tab,
  Table,
  TabList,
  Tabs,
  Typography,
} from "@mui/joy";
import { FunctionComponent, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Helmet } from "react-helmet";
import { getHubApiUrl } from "../../../api/client";
import {
  IoAddOutline,
  IoBookOutline,
  IoCheckmark,
  IoCheckmarkCircle,
  IoChevronDown,
  IoChevronForward,
  IoCloseCircleOutline,
  IoCopyOutline,
  IoHardwareChipOutline,
  IoOpenOutline,
  IoPlayOutline,
  IoPulseOutline,
  IoSettingsOutline,
  IoSparklesOutline,
  IoTrashOutline,
} from "react-icons/io5";
import { PiFireSimpleBold } from "react-icons/pi";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { enqueueSnackbar } from "notistack";
import AgentInsightsBanner from "../../../components/AgentInsightsBanner/AgentInsightsBanner";
import { AgentNotificationsSection } from "./components/AgentNotificationsSection";
import AgentTriggersPanel from "./components/AgentTriggersPanel";
import {
  AgentConfig,
  AgentTriggerProduct,
  ExternalMCPServerConfig,
  RemediationPlaybookConfig,
} from "../../../api/endpoints/suite";
import Container from "../../../components/Container/Container";
import { useIncidents } from "../../../hooks/incidents.query";
import {
  useAgentConfig,
  useApproveRemediation,
  useLogSearchServices,
  useRejectRemediation,
  useTeamInvestigations,
  useTriggerAgentEvent,
  useTriggerInvestigation,
  useUpdateAgentConfig,
} from "../../../hooks/suite.query";
import PreformattedBlock from "../../../components/PreformattedBlock/PreformattedBlock";
import { resolveAgentTab } from "../../../routes/agentTabs";
import { ProductInfoContent } from "../Info/ProductInfoPage";

export const AgentsPage: FunctionComponent = () => {
  const location = useLocation();
  const [, setSearchParams] = useSearchParams();
  const currentTab =
    resolveAgentTab(location.pathname, location.search) ?? "investigations";

  const { data: incidentsData } = useIncidents(false, 0, 10);
  const { data: resolvedData } = useIncidents(true, 0, 10);

  const activeIncidents = incidentsData?.incidents || [];
  const resolvedIncidents = resolvedData?.incidents || [];
  const allIncidents = [...activeIncidents, ...resolvedIncidents];

  const [selectedIncidentId, setSelectedIncidentId] = useState<number | null>(null);
  const effectiveIncidentId = selectedIncidentId ?? allIncidents[0]?.id ?? 0;

  return (
    <>
      <Helmet>
        <title>Autonomous Agents | Opsway Platform</title>
      </Helmet>
      <Container>
        <Stack spacing={3} sx={{ py: 3 }}>
          {/* Header */}
          <Box
            sx={{
              display: "flex",
              flexDirection: { xs: "column", md: "row" },
              justifyContent: "space-between",
              alignItems: { xs: "flex-start", md: "center" },
              gap: 2,
              p: 3,
              borderRadius: "lg",
              background:
                "linear-gradient(135deg, rgba(168, 113, 183, 0.15) 0%, rgba(81, 133, 165, 0.12) 100%)",
              border: "1px solid rgba(168, 113, 183, 0.2)",
            }}
          >
            <Box>
              <Stack direction="row" alignItems="center" spacing={1.5} sx={{ mb: 0.5 }}>
                <Box
                  sx={{
                    p: 1,
                    borderRadius: "md",
                    bgcolor: "rgba(168, 113, 183, 0.2)",
                    color: "#c992d9",
                  }}
                >
                  <IoSparklesOutline size={26} />
                </Box>
                <Typography level="h2" sx={{ fontSize: { xs: "xl", md: "2xl" }, fontWeight: 700 }}>
                  Autonomous Agents
                </Typography>
                <Chip size="sm" variant="soft" sx={{ bgcolor: "rgba(168, 113, 183, 0.25)", color: "#e4b4f0" }}>
                  Autonomous SRE
                </Chip>
              </Stack>
              <Typography level="body-sm" sx={{ color: "text.secondary", maxWidth: 720 }}>
                Standalone autonomous investigation & remediation agents. Correlate uptime probe failures, ClickHouse
                telemetry, and microservice logs via the Unified FastMCP Gateway (<code>/v1/mcp</code>).
              </Typography>
            </Box>
            <Stack direction="row" spacing={1}>
              <Button
                component={Link}
                to="?tab=guide"
                variant="outlined"
                color="neutral"
                startDecorator={<IoBookOutline />}
              >
                How &amp; When to Use
              </Button>
              <Button
                component={Link}
                to="?tab=gateway"
                variant="outlined"
                color="neutral"
                startDecorator={<IoHardwareChipOutline />}
              >
                MCP Gateway (<code>/v1/mcp</code>)
              </Button>
            </Stack>
          </Box>

          {/* Contextual Suite Upsell when Log Search or Pantomath is disabled */}
          <AgentInsightsBanner />

          {/* Navigation Tabs */}
          <Tabs
            value={currentTab}
            onChange={(_, val) => setSearchParams({ tab: val as string })}
            sx={{ bgcolor: "transparent" }}
          >
            <TabList
              sx={{
                p: 0.5,
                gap: 1,
                borderRadius: "md",
                bgcolor: "background.surface",
                border: "1px solid rgba(255, 255, 255, 0.08)",
                overflowX: "auto",
                overflowY: "hidden",
                scrollbarWidth: "thin",
                "& .MuiTab-root": { whiteSpace: "nowrap", flexShrink: 0 },
              }}
            >
              <Tab value="investigations" sx={{ borderRadius: "sm", py: 1 }}>
                <Stack direction="row" spacing={1} alignItems="center">
                  <IoPulseOutline size={18} />
                  <span>Live Activity &amp; Investigations</span>
                </Stack>
              </Tab>
              <Tab value="triggers" sx={{ borderRadius: "sm", py: 1 }}>
                <Stack direction="row" spacing={1} alignItems="center">
                  <IoSparklesOutline size={18} />
                  <span>Product Triggers &amp; Hooks</span>
                </Stack>
              </Tab>
              <Tab value="policies" sx={{ borderRadius: "sm", py: 1 }}>
                <Stack direction="row" spacing={1} alignItems="center">
                  <IoSettingsOutline size={18} />
                  <span>Agent Policies &amp; Autonomy</span>
                </Stack>
              </Tab>
              <Tab value="gateway" sx={{ borderRadius: "sm", py: 1 }}>
                <Stack direction="row" spacing={1} alignItems="center">
                  <IoHardwareChipOutline size={18} />
                  <span>Unified MCP Gateway</span>
                </Stack>
              </Tab>
              <Tab value="guide" sx={{ borderRadius: "sm", py: 1 }}>
                <Stack direction="row" spacing={1} alignItems="center">
                  <IoBookOutline size={18} />
                  <span>Product Info &amp; How-To Guide</span>
                </Stack>
              </Tab>
            </TabList>
          </Tabs>

          {/* Tab 1: Live Activity & Investigations */}
          {currentTab === "investigations" && (
            <InvestigationsView
              allIncidents={allIncidents}
              selectedIncidentId={effectiveIncidentId}
              onSelectIncident={setSelectedIncidentId}
            />
          )}

          {/* Tab 2: Product Triggers & Hooks */}
          {currentTab === "triggers" && (
            <AgentTriggersPanel
              onNavigateInvestigations={() => setSearchParams({ tab: "investigations" })}
            />
          )}

          {/* Tab 3: Agent Policies & Autonomy */}
          {currentTab === "policies" && <PoliciesView />}

          {/* Tab 3: Unified MCP Gateway */}
          {currentTab === "gateway" && <MCPGatewayView />}

          {/* Tab 4: Product Info & How-To Guide */}
          {currentTab === "guide" && (
            <ProductInfoContent initialProduct="agents" embedded />
          )}
        </Stack>
      </Container>
    </>
  );
};

// ----------------------------------------------------------------------
// Subview 1: Investigations & Live Activity
// ----------------------------------------------------------------------
interface InvestigationsViewProps {
  allIncidents: Array<any>;
  selectedIncidentId: number;
  onSelectIncident: (id: number) => void;
}

const getStatusChip = (status: string) => {
  switch (status) {
    case "COMPLETED":
      return <Chip size="sm" variant="soft" color="success">COMPLETED</Chip>;
    case "RUNNING":
      return (
        <Chip
          size="sm"
          variant="soft"
          color="primary"
          startDecorator={<CircularProgress size="sm" sx={{ width: 14, height: 14 }} />}
        >
          INVESTIGATING...
        </Chip>
      );
    case "AWAITING_APPROVAL":
      return <Chip size="sm" variant="soft" color="warning">ACTION REQUIRED</Chip>;
    case "FAILED":
      return <Chip size="sm" variant="soft" color="danger">FAILED</Chip>;
    default:
      return <Chip size="sm" variant="soft" color="neutral">{status}</Chip>;
  }
};

const PRODUCT_BADGE_LABELS: Record<string, { label: string; color: "success" | "primary" | "warning" | "danger" | "neutral" }> = {
  monitoring: { label: "Monitoring", color: "success" },
  log_search: { label: "Log Search", color: "primary" },
  pantomath: { label: "Agent Context", color: "warning" },
  schedule: { label: "Scheduled", color: "primary" },
  platform: { label: "Governance", color: "danger" },
  webhook: { label: "Webhook / API", color: "neutral" },
};

const InvestigationsView: FunctionComponent<InvestigationsViewProps> = ({
  allIncidents,
  selectedIncidentId,
  onSelectIncident,
}) => {
  const { data: teamData, isPending } = useTeamInvestigations(50);
  const { data: logServicesData } = useLogSearchServices();
  const triggerInvestigation = useTriggerInvestigation(selectedIncidentId);
  const triggerAgentEvent = useTriggerAgentEvent();
  const approveRemediation = useApproveRemediation();
  const rejectRemediation = useRejectRemediation();

  const [productFilter, setProductFilter] = useState<string>("all");
  const [selectedRunId, setSelectedRunId] = useState<number | null>(null);
  const [promptModalOpen, setPromptModalOpen] = useState(false);
  const [launchMode, setLaunchMode] = useState<"adhoc" | "incident">(
    allIncidents.length > 0 ? "incident" : "adhoc"
  );
  const [adhocProduct, setAdhocProduct] = useState<AgentTriggerProduct>("monitoring");
  const [adhocService, setAdhocService] = useState("suite-wide");
  const [adhocTitle, setAdhocTitle] = useState("");
  const [userPrompt, setUserPrompt] = useState("");
  const [expandedSteps, setExpandedSteps] = useState<Record<number, boolean>>({});

  const allRuns = teamData?.investigations || [];
  const filteredRuns =
    productFilter === "all"
      ? allRuns
      : allRuns.filter((r) => (r.sourceProduct || "monitoring") === productFilter);

  const latest =
    filteredRuns.find((r) => r.id === selectedRunId) ||
    (filteredRuns.length > 0 ? filteredRuns[0] : null);

  const linkedIncident = latest?.incidentId
    ? allIncidents.find((i) => i.id === latest.incidentId)
    : null;

  const availableServices = logServicesData?.services || [];

  const handleTrigger = () => {
    if (launchMode === "incident" && allIncidents.length > 0) {
      triggerInvestigation.mutate(userPrompt || undefined, {
        onSuccess: (inv) => {
          enqueueSnackbar("Autonomous investigation started", { variant: "success" });
          setSelectedRunId(inv.id);
          setPromptModalOpen(false);
          setUserPrompt("");
        },
        onError: () => {
          enqueueSnackbar("Failed to start investigation", { variant: "error" });
        },
      });
      return;
    }

    const svc = adhocService.trim() || "suite-wide";
    const title = adhocTitle.trim() || `On-Demand Investigation: ${svc}`;
    const summary =
      userPrompt.trim() ||
      `Run a cross-product investigation for "${svc}" using Monitoring, Log Search, and Agent Context MCP tools.`;

    triggerAgentEvent.mutate(
      {
        product: adhocProduct,
        triggerType: "manual.prompt",
        triggerSource: "MANUAL_UI",
        serviceName: svc,
        title,
        summary,
        userPrompt: userPrompt.trim() || undefined,
        force: true,
      },
      {
        onSuccess: (inv) => {
          enqueueSnackbar(`Launched standalone investigation ${inv.uuid}`, { variant: "success" });
          setProductFilter("all");
          setSelectedRunId(inv.id);
          setPromptModalOpen(false);
          setAdhocTitle("");
          setUserPrompt("");
        },
        onError: () => {
          enqueueSnackbar("Failed to launch standalone investigation", { variant: "error" });
        },
      }
    );
  };

  return (
    <Stack spacing={3}>
      {/* Cross-Product Run Filter & Selector Bar */}
      <Card variant="outlined" sx={{ bgcolor: "background.surface", p: 2 }}>
        <Stack spacing={2}>
          <Stack
            direction={{ xs: "column", md: "row" }}
            justifyContent="space-between"
            alignItems={{ xs: "flex-start", md: "center" }}
            gap={2}
          >
            <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap alignItems="center">
              {[
                { key: "all", label: `All Runs (${allRuns.length})` },
                { key: "monitoring", label: "Monitoring" },
                { key: "log_search", label: "Log Search" },
                { key: "pantomath", label: "Agent Context" },
                { key: "schedule", label: "Scheduled" },
                { key: "platform", label: "Governance" },
                { key: "webhook", label: "Webhooks" },
              ].map((item) => (
                <Chip
                  key={item.key}
                  size="sm"
                  variant={productFilter === item.key ? "solid" : "outlined"}
                  color={productFilter === item.key ? "primary" : "neutral"}
                  onClick={() => {
                    setProductFilter(item.key);
                    setSelectedRunId(null);
                  }}
                  sx={{ cursor: "pointer" }}
                >
                  {item.label}
                </Chip>
              ))}
            </Stack>

            <Button
              variant="solid"
              color="primary"
              size="sm"
              startDecorator={<IoPlayOutline />}
              loading={triggerInvestigation.isPending || triggerAgentEvent.isPending}
              onClick={() => setPromptModalOpen(true)}
              sx={{ bgcolor: "#A871B7", "&:hover": { bgcolor: "#8f579d" }, flexShrink: 0 }}
            >
              Run Autonomous Investigation
            </Button>
          </Stack>

          {filteredRuns.length > 0 && (
            <Stack
              direction={{ xs: "column", md: "row" }}
              justifyContent="space-between"
              alignItems={{ xs: "flex-start", md: "center" }}
              gap={1.5}
            >
              <Box sx={{ minWidth: 280, flex: 1, maxWidth: 640 }}>
                <Typography level="body-xs" textColor="text.tertiary" sx={{ mb: 0.5 }}>
                  SELECT AGENT RUN ({filteredRuns.length} SHOWN):
                </Typography>
                <Select
                  size="sm"
                  value={latest?.id || filteredRuns[0].id}
                  onChange={(_, val) => val && setSelectedRunId(Number(val))}
                  sx={{ width: "100%" }}
                >
                  {filteredRuns.map((run) => (
                    <Option key={run.id} value={run.id}>
                      [{run.status}] {PRODUCT_BADGE_LABELS[run.sourceProduct || "monitoring"]?.label || run.sourceProduct} ·{" "}
                      {run.serviceName || "suite-wide"} ({run.triggerType || run.triggerSource}) —{" "}
                      {new Date(run.startedAt || run.createdAt).toLocaleString()}
                    </Option>
                  ))}
                </Select>
              </Box>

              {linkedIncident && (
                <Chip
                  size="sm"
                  variant="soft"
                  color={linkedIncident.resolved ? "success" : "danger"}
                  startDecorator={<PiFireSimpleBold />}
                >
                  Incident #{linkedIncident.id}: {linkedIncident.resolved ? "RESOLVED" : "ACTIVE"}
                </Chip>
              )}
            </Stack>
          )}
        </Stack>
      </Card>

      {/* Investigation Details Card */}
      {isPending ? (
        <Card variant="outlined" sx={{ p: 4, textAlign: "center", bgcolor: "background.surface" }}>
          <CircularProgress sx={{ mx: "auto", mb: 2 }} />
          <Typography level="body-sm" textColor="text.secondary">
            Loading cross-product agent investigation history...
          </Typography>
        </Card>
      ) : latest ? (
        <Card variant="outlined" sx={{ bgcolor: "background.surface", p: 3 }}>
          <Stack spacing={2.5}>
            {/* Header info */}
            <Stack
              direction={{ xs: "column", sm: "row" }}
              justifyContent="space-between"
              alignItems={{ xs: "flex-start", sm: "center" }}
              gap={1}
            >
              <Box>
                <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
                  <Typography level="title-lg" sx={{ fontWeight: 700 }}>
                    ReAct Investigation: {latest.serviceName || "Core Services"}
                  </Typography>
                  {getStatusChip(latest.status)}
                  <Chip
                    size="sm"
                    variant="soft"
                    color={PRODUCT_BADGE_LABELS[latest.sourceProduct || "monitoring"]?.color || "neutral"}
                  >
                    {PRODUCT_BADGE_LABELS[latest.sourceProduct || "monitoring"]?.label || latest.sourceProduct || "Monitoring"}
                  </Chip>
                  {latest.triggerType && (
                    <Chip size="sm" variant="outlined" color="neutral">
                      <code>{latest.triggerType}</code>
                    </Chip>
                  )}
                </Stack>
                <Typography level="body-xs" textColor="text.tertiary" sx={{ mt: 0.5 }}>
                  Run ID: <code>{latest.uuid}</code> • Triggered by: <strong>{latest.triggerSource}</strong> • Execution:{" "}
                  <strong>{latest.executionMode}</strong> • Duration:{" "}
                  <strong>{latest.durationMs}ms</strong>
                </Typography>
              </Box>

              {latest.confidenceScore && (
                <Chip size="sm" variant="outlined" color="primary">
                  Confidence: {Math.round(latest.confidenceScore * 100)}%
                </Chip>
              )}
            </Stack>

            <Divider />

            {/* Root Cause Summary */}
            {latest.rootCauseSummary && (
              <Box>
                <Typography level="title-sm" sx={{ mb: 1, fontWeight: 600, color: "text.primary" }}>
                  Diagnostic Root Cause:
                </Typography>
                <PreformattedBlock>{latest.rootCauseSummary}</PreformattedBlock>
              </Box>
            )}

            {/* Detailed Diagnosis */}
            {latest.detailedDiagnosis && (
              <Box>
                <Typography level="body-xs" textColor="text.tertiary" sx={{ mb: 0.5 }}>
                  TECHNICAL ANALYSIS
                </Typography>
                <Typography level="body-sm" sx={{ color: "text.secondary", whiteSpace: "pre-wrap" }}>
                  {latest.detailedDiagnosis}
                </Typography>
              </Box>
            )}

            {/* Proposed Remediation Action */}
            {latest.remediationActions && latest.remediationActions.length > 0 && (
              <Box>
                <Typography level="title-sm" sx={{ mb: 1, fontWeight: 600 }}>
                  Remediation Action Plan:
                </Typography>
                <Stack spacing={1.5}>
                  {latest.remediationActions.map((act) => (
                    <Card
                      key={act.id}
                      variant="outlined"
                      sx={{
                        p: 2,
                        bgcolor: "rgba(255, 255, 255, 0.02)",
                        borderColor:
                          act.status === "PENDING_APPROVAL"
                            ? "warning.400"
                            : act.status === "EXECUTED"
                            ? "success.400"
                            : "divider",
                      }}
                    >
                      <Stack
                        direction={{ xs: "column", sm: "row" }}
                        justifyContent="space-between"
                        alignItems={{ xs: "flex-start", sm: "center" }}
                        gap={1.5}
                      >
                        <Box>
                          <Stack direction="row" spacing={1} alignItems="center">
                            <Typography level="title-sm" sx={{ fontWeight: 600 }}>
                              {act.title}
                            </Typography>
                            <Chip
                              size="sm"
                              variant="soft"
                              color={
                                act.status === "VERIFIED" || act.status === "EXECUTED"
                                  ? "success"
                                  : act.status === "REJECTED" || act.status === "FAILED"
                                    ? "danger"
                                    : "warning"
                              }
                            >
                              {act.status}
                            </Chip>
                          </Stack>
                          <Typography level="body-xs" sx={{ color: "text.secondary", mt: 0.5 }}>
                            {act.description}
                          </Typography>
                          {act.diffOrCommand && (
                            <Box sx={{ mt: 1 }}>
                              <PreformattedBlock monospace>{act.diffOrCommand}</PreformattedBlock>
                            </Box>
                          )}
                          {act.verificationSummary && (
                            <Typography level="body-xs" color="success" sx={{ mt: 0.75 }}>
                              ✓ {act.verificationSummary}
                            </Typography>
                          )}
                        </Box>

                        {act.status === "PENDING_APPROVAL" && (
                          <Stack direction="row" spacing={1} alignItems="center">
                            <Button
                              size="sm"
                              variant="outlined"
                              color="danger"
                              loading={rejectRemediation.isPending}
                              onClick={() =>
                                rejectRemediation.mutate(
                                  {
                                    investigationId: latest.id,
                                    actionId: act.id,
                                  },
                                  {
                                    onSuccess: () =>
                                      enqueueSnackbar("Remediation action rejected", {
                                        variant: "info",
                                      }),
                                  }
                                )
                              }
                              startDecorator={<IoCloseCircleOutline />}
                            >
                              Reject
                            </Button>
                            <Button
                              size="sm"
                              variant="solid"
                              color="warning"
                              loading={approveRemediation.isPending}
                              onClick={() =>
                                approveRemediation.mutate(
                                  {
                                    investigationId: latest.id,
                                    actionId: act.id,
                                  },
                                  {
                                    onSuccess: () =>
                                      enqueueSnackbar("Remediation action executed & verified", {
                                        variant: "success",
                                      }),
                                  }
                                )
                              }
                              startDecorator={<IoCheckmarkCircle />}
                            >
                              Approve &amp; Execute
                            </Button>
                          </Stack>
                        )}
                      </Stack>
                    </Card>
                  ))}
                </Stack>
              </Box>
            )}

            {/* ReAct Step Trace */}
            {latest.steps && latest.steps.length > 0 && (
              <Box>
                <Typography level="title-sm" sx={{ mb: 1, fontWeight: 600 }}>
                  Agent Tool Call Traces ({latest.steps.length} steps):
                </Typography>
                <Stack spacing={1}>
                  {latest.steps.map((step) => {
                    const isExpanded = expandedSteps[step.id] || false;
                    return (
                      <Card
                        key={step.id}
                        variant="outlined"
                        sx={{ p: 1.5, bgcolor: "rgba(255, 255, 255, 0.01)" }}
                      >
                        <Stack
                          direction="row"
                          justifyContent="space-between"
                          alignItems="center"
                          onClick={() =>
                            setExpandedSteps((prev) => ({
                              ...prev,
                              [step.id]: !isExpanded,
                            }))
                          }
                          sx={{ cursor: "pointer" }}
                        >
                          <Stack direction="row" spacing={1.5} alignItems="center">
                            {isExpanded ? <IoChevronDown size={16} /> : <IoChevronForward size={16} />}
                            <Chip size="sm" variant="soft" color="neutral">
                              Step {step.stepIndex}
                            </Chip>
                            <Typography level="body-sm" sx={{ fontWeight: 600 }}>
                              <code>{step.serverName ? `${step.serverName}.${step.toolName}` : step.toolName}</code>
                            </Typography>
                          </Stack>
                          <Stack direction="row" spacing={1} alignItems="center">
                            <Typography level="body-xs" textColor="text.tertiary">
                              {step.durationMs}ms
                            </Typography>
                            <Chip size="sm" variant="soft" color={step.status === "SUCCESS" ? "success" : "neutral"}>
                              {step.status}
                            </Chip>
                          </Stack>
                        </Stack>

                        {isExpanded && (
                          <Box sx={{ mt: 1.5, pt: 1.5, borderTop: "1px solid rgba(255,255,255,0.06)" }}>
                            <Typography level="body-xs" textColor="text.tertiary" sx={{ mb: 0.5 }}>
                              TOOL OUTPUT SUMMARY:
                            </Typography>
                            <PreformattedBlock monospace>{step.outputSummary}</PreformattedBlock>
                          </Box>
                        )}
                      </Card>
                    );
                  })}
                </Stack>
              </Box>
            )}

            {/* Correlated Logs */}
            {latest.correlatedLogs && latest.correlatedLogs.length > 0 && (
              <Box>
                <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
                  <Typography level="title-sm" sx={{ fontWeight: 600 }}>
                    Correlated ClickHouse Logs ({latest.correlatedLogs.length}):
                  </Typography>
                  <Button
                    component="a"
                    href={`https://logs.opsway.eu?query=service%20%3D%20'${latest.serviceName || "default"}'`}
                    target="_blank"
                    rel="noopener noreferrer"
                    size="sm"
                    variant="plain"
                    endDecorator={<IoOpenOutline />}
                  >
                    Open in Log Search
                  </Button>
                </Stack>
                <Box sx={{ overflowX: "auto", width: "100%" }}>
                <Table size="sm" sx={{ minWidth: 560, bgcolor: "transparent" }}>
                  <thead>
                    <tr>
                      <th style={{ width: 140 }}>Timestamp</th>
                      <th style={{ width: 100 }}>Level</th>
                      <th style={{ width: 120 }}>Service</th>
                      <th>Message</th>
                    </tr>
                  </thead>
                  <tbody>
                    {latest.correlatedLogs.map((log) => (
                      <tr key={log.logId}>
                        <td style={{ fontSize: "11px", color: "#a3aab7" }}>
                          {new Date(log.timestamp).toLocaleTimeString()}
                        </td>
                        <td>
                          <Chip
                            size="sm"
                            variant="soft"
                            color={log.logLevel === "ERROR" ? "danger" : "neutral"}
                          >
                            {log.logLevel}
                          </Chip>
                        </td>
                        <td style={{ fontSize: "12px", fontWeight: 600 }}>{log.serviceName}</td>
                        <td style={{ fontFamily: "monospace", fontSize: "11px" }}>{log.message}</td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
                </Box>
              </Box>
            )}
          </Stack>
        </Card>
      ) : (
        <Card variant="outlined" sx={{ p: 4, textAlign: "center", bgcolor: "background.surface" }}>
          <IoSparklesOutline size={36} color="#A871B7" style={{ margin: "0 auto 12px" }} />
          <Typography level="title-md">No automated investigations yet</Typography>
          <Typography level="body-sm" textColor="text.secondary" sx={{ maxWidth: 450, mx: "auto", mt: 0.5, mb: 2 }}>
            Agents investigate incidents automatically when consensus fails or anomalies are detected. You can also
            trigger one manually.
          </Typography>
          <Button
            variant="solid"
            color="primary"
            onClick={() => setPromptModalOpen(true)}
            sx={{ bgcolor: "#A871B7", mx: "auto", "&:hover": { bgcolor: "#8f579d" } }}
          >
            Trigger Investigation Now
          </Button>
        </Card>
      )}

      {/* Manual Trigger Modal (Incident OR Standalone Ad-Hoc Prompt) */}
      <Modal open={promptModalOpen} onClose={() => setPromptModalOpen(false)}>
        <ModalDialog sx={{ width: 540, maxWidth: "95vw" }}>
          <DialogTitle>Launch Autonomous Investigation</DialogTitle>
          <DialogContent>
            <Stack spacing={2} sx={{ mt: 1 }}>
              <Typography level="body-sm">
                Launch a cross-product investigation across Monitoring, Log Search, and Agent Context via the Unified
                FastMCP Gateway — bound to an incident or completely standalone.
              </Typography>

              <RadioGroup
                orientation="horizontal"
                value={launchMode}
                onChange={(e) => setLaunchMode(e.target.value as "adhoc" | "incident")}
                sx={{ gap: 2 }}
              >
                <Radio value="adhoc" label="Ad-Hoc Service / Prompt" />
                <Radio
                  value="incident"
                  label={`Monitoring Incident (${allIncidents.length})`}
                  disabled={allIncidents.length === 0}
                />
              </RadioGroup>

              {launchMode === "incident" && allIncidents.length > 0 ? (
                <FormControl size="sm">
                  <FormLabel>Target Incident</FormLabel>
                  <Select
                    value={selectedIncidentId || allIncidents[0]?.id}
                    onChange={(_, val) => val && onSelectIncident(Number(val))}
                  >
                    {allIncidents.map((inc) => (
                      <Option key={inc.id} value={inc.id}>
                        #{inc.id}: {inc.title || `Incident on monitor #${inc.monitorId || 1}`}
                      </Option>
                    ))}
                  </Select>
                </FormControl>
              ) : (
                <>
                  <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
                    <FormControl size="sm" sx={{ flex: 1 }}>
                      <FormLabel>Focus Product</FormLabel>
                      <Select
                        value={adhocProduct}
                        onChange={(_, val) => val && setAdhocProduct(val as AgentTriggerProduct)}
                      >
                        <Option value="monitoring">Opsway Monitoring</Option>
                        <Option value="log_search">Opsway Log Search</Option>
                        <Option value="pantomath">Agent Context (Codebase)</Option>
                        <Option value="webhook">Suite-Wide / Custom</Option>
                      </Select>
                    </FormControl>
                    <FormControl size="sm" sx={{ flex: 1 }}>
                      <FormLabel>Target Service</FormLabel>
                      <Input
                        placeholder="suite-wide or service name"
                        value={adhocService}
                        onChange={(e) => setAdhocService(e.target.value)}
                      />
                    </FormControl>
                  </Stack>
                  {availableServices.length > 0 && (
                    <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
                      {["suite-wide", ...availableServices.slice(0, 6)].map((svc) => (
                        <Chip
                          key={svc}
                          size="sm"
                          variant={adhocService === svc ? "solid" : "outlined"}
                          onClick={() => setAdhocService(svc)}
                          sx={{ cursor: "pointer" }}
                        >
                          {svc}
                        </Chip>
                      ))}
                    </Stack>
                  )}
                  <FormControl size="sm">
                    <FormLabel>Investigation Title (Optional)</FormLabel>
                    <Input
                      placeholder="e.g. Post-deploy checkout latency audit"
                      value={adhocTitle}
                      onChange={(e) => setAdhocTitle(e.target.value)}
                    />
                  </FormControl>
                </>
              )}

              <FormControl size="sm">
                <FormLabel>Investigation Prompt / Operator Focus</FormLabel>
                <Input
                  placeholder="e.g. Why did checkout latency spike at 14:10? Check DB pool and recent deploys..."
                  value={userPrompt}
                  onChange={(e) => setUserPrompt(e.target.value)}
                />
              </FormControl>
              <Stack direction="row" spacing={1.5} justifyContent="flex-end" sx={{ mt: 1 }}>
                <Button variant="outlined" color="neutral" onClick={() => setPromptModalOpen(false)}>
                  Cancel
                </Button>
                <Button
                  variant="solid"
                  onClick={handleTrigger}
                  loading={triggerInvestigation.isPending || triggerAgentEvent.isPending}
                  sx={{ bgcolor: "#A871B7", "&:hover": { bgcolor: "#8f579d" } }}
                >
                  Start Investigation
                </Button>
              </Stack>
            </Stack>
          </DialogContent>
        </ModalDialog>
      </Modal>
    </Stack>
  );
};

// ----------------------------------------------------------------------
// Subview 2: Policies & Autonomy Settings
// ----------------------------------------------------------------------
const PoliciesView: FunctionComponent = () => {
  const { data: config, isPending } = useAgentConfig();

  if (isPending || !config) {
    return (
      <Card variant="outlined" sx={{ bgcolor: "background.surface", p: 4, textAlign: "center" }}>
        <CircularProgress size="md" />
        <Typography level="body-sm" sx={{ mt: 1.5 }}>
          Loading autonomous agent policies...
        </Typography>
      </Card>
    );
  }

  return <PoliciesForm key={config.id} config={config} />;
};

const PoliciesForm: FunctionComponent<{ config: AgentConfig }> = ({ config }) => {
  const updateConfig = useUpdateAgentConfig();

  const [enabled, setEnabled] = useState(config.enabled ?? true);
  const [mode, setMode] = useState<"MANAGED" | "BYOA_WEBHOOK" | "BYO_LLM">(
    config.executionMode || "MANAGED"
  );
  const [remediationLevel, setRemediationLevel] = useState<
    "ADVISORY" | "APPROVAL_REQUIRED" | "AUTONOMOUS"
  >(config.remediationLevel || "APPROVAL_REQUIRED");
  const [actionNotificationEnabled, setActionNotificationEnabled] = useState(
    config.actionNotificationEnabled ?? true
  );
  const [actionNotificationChannels, setActionNotificationChannels] = useState<string[]>(
    config.actionNotificationChannels ?? ["email", "slack"]
  );
  const [autoConsensus, setAutoConsensus] = useState(config.autoTriggerOnConsensus ?? true);
  const [autoAnomaly, setAutoAnomaly] = useState(config.autoTriggerOnAnomaly ?? true);
  const [autoLogSpike, setAutoLogSpike] = useState(config.autoTriggerOnLogSpike ?? true);
  const [minOccurrences, setMinOccurrences] = useState(config.minOccurrences ?? 1);
  const [cooldown, setCooldown] = useState(config.cooldownMinutes ?? 30);
  const [webhookUrl, setWebhookUrl] = useState(config.byoaWebhookUrl || "");
  const [webhookSecret, setWebhookSecret] = useState(config.byoaWebhookSecret || "");
  const [llmProvider, setLlmProvider] = useState(config.customLlmProvider || "openai");
  const [llmBaseUrl, setLlmBaseUrl] = useState(config.customLlmBaseUrl || "");
  const [llmModel, setLlmModel] = useState(config.customLlmModel || "gpt-4o");
  const [llmApiKey, setLlmApiKey] = useState("");
  const [externalMcpServers, setExternalMcpServers] = useState<ExternalMCPServerConfig[]>(
    config.externalMcpServers ?? []
  );
  const [remediationPlaybooks, setRemediationPlaybooks] = useState<RemediationPlaybookConfig[]>(
    config.remediationPlaybooks ?? []
  );

  // Draft inputs for adding External MCP Server & Remediation Playbook
  const [mcpName, setMcpName] = useState("");
  const [mcpUrl, setMcpUrl] = useState("");
  const [mcpAuthHeader, setMcpAuthHeader] = useState("");

  const [pbName, setPbName] = useState("");
  const [pbPattern, setPbPattern] = useState("");
  const [pbUrl, setPbUrl] = useState("");
  const [pbMethod, setPbMethod] = useState("POST");
  const [pbRequiresApproval, setPbRequiresApproval] = useState(true);

  const handleAddMcpServer = () => {
    if (!mcpName.trim() || !mcpUrl.trim()) return;
    setExternalMcpServers((prev) => [
      ...prev,
      {
        name: mcpName.trim(),
        url: mcpUrl.trim(),
        transport: "streamable-http",
        authHeader: mcpAuthHeader.trim() || undefined,
        enabled: true,
      },
    ]);
    setMcpName("");
    setMcpUrl("");
    setMcpAuthHeader("");
  };

  const handleAddPlaybook = () => {
    if (!pbName.trim() || !pbUrl.trim()) return;
    setRemediationPlaybooks((prev) => [
      ...prev,
      {
        id: `pb_${Date.now()}`,
        name: pbName.trim(),
        triggerPattern: pbPattern.trim() || "*",
        actionType: "WEBHOOK",
        targetUrl: pbUrl.trim(),
        method: pbMethod,
        requiresApproval: pbRequiresApproval,
      },
    ]);
    setPbName("");
    setPbPattern("");
    setPbUrl("");
  };

  const handleSave = () => {
    updateConfig.mutate(
      {
        enabled,
        executionMode: mode,
        remediationLevel,
        actionNotificationEnabled,
        actionNotificationChannels,
        autoTriggerOnConsensus: autoConsensus,
        autoTriggerOnAnomaly: autoAnomaly,
        autoTriggerOnLogSpike: autoLogSpike,
        minOccurrences: Math.max(1, minOccurrences),
        cooldownMinutes: cooldown,
        byoaWebhookUrl: webhookUrl.trim(),
        byoaWebhookSecret:
          webhookSecret && webhookSecret !== "********" ? webhookSecret : undefined,
        customLlmProvider: llmProvider,
        customLlmBaseUrl: llmBaseUrl.trim(),
        customLlmModel: llmModel,
        ...(llmApiKey ? { customLlmApiKey: llmApiKey } : {}),
        externalMcpServers,
        remediationPlaybooks,
      },
      {
        onSuccess: () =>
          enqueueSnackbar("Autonomous agent policies saved", { variant: "success" }),
        onError: () =>
          enqueueSnackbar("Failed to save policies", { variant: "error" }),
      }
    );
  };

  return (
    <Card variant="outlined" sx={{ bgcolor: "background.surface", p: 3 }}>
      <Stack spacing={3}>
        <Stack direction="row" justifyContent="space-between" alignItems="center">
          <Box>
            <Typography level="title-lg" sx={{ fontWeight: 700 }}>
              Autonomous Agent Policies
            </Typography>
            <Typography level="body-sm" textColor="text.secondary">
              Configure how AI agents execute across the Opsway suite: native managed agents, Bring Your Own Agent
              (BYOA) via webhooks, or Bring Your Own LLM.
            </Typography>
          </Box>
          <Stack direction="row" spacing={1.5} alignItems="center">
            <Typography level="title-sm">Autonomous Engine Enabled</Typography>
            <Switch checked={enabled} onChange={(e) => setEnabled(e.target.checked)} />
          </Stack>
        </Stack>

        <Divider />

        {/* Execution Mode */}
        <FormControl>
          <FormLabel sx={{ fontWeight: 600 }}>Execution Provider Mode</FormLabel>
          <RadioGroup
            value={mode}
            onChange={(e) => setMode(e.target.value as any)}
            sx={{ gap: 1.5, mt: 1 }}
          >
            <Card variant="outlined" sx={{ p: 2 }}>
              <Radio
                value="MANAGED"
                label={
                  <Box>
                    <Typography level="title-sm" sx={{ fontWeight: 600 }}>
                      Managed Opsway Agent (Default)
                    </Typography>
                    <Typography level="body-xs" textColor="text.secondary">
                      Full-service autonomous SRE agent powered by Opsway cloud models and zero-configuration tool execution.
                    </Typography>
                  </Box>
                }
              />
            </Card>

            <Card variant="outlined" sx={{ p: 2 }}>
              <Radio
                value="BYOA_WEBHOOK"
                label={
                  <Box>
                    <Typography level="title-sm" sx={{ fontWeight: 600 }}>
                      Bring Your Own Agent (BYOA Webhook)
                    </Typography>
                    <Typography level="body-xs" textColor="text.secondary">
                      Dispatch triggers to your external LangGraph, CrewAI, AutoGen, or custom agent webhook.
                    </Typography>
                  </Box>
                }
              />
            </Card>

            <Card variant="outlined" sx={{ p: 2 }}>
              <Radio
                value="BYO_LLM"
                label={
                  <Box>
                    <Typography level="title-sm" sx={{ fontWeight: 600 }}>
                      Bring Your Own LLM (Direct Keys)
                    </Typography>
                    <Typography level="body-xs" textColor="text.secondary">
                      Use your own OpenAI, Anthropic Claude 3.5 Sonnet, or self-hosted Ollama model instance.
                    </Typography>
                  </Box>
                }
              />
            </Card>
          </RadioGroup>
        </FormControl>

        {mode === "BYOA_WEBHOOK" && (
          <Stack spacing={2} sx={{ p: 2, bgcolor: "rgba(255, 255, 255, 0.02)", borderRadius: "md" }}>
            <FormControl>
              <FormLabel>Webhook Endpoint URL</FormLabel>
              <Input
                placeholder="https://agents.company.com/webhook/opsway"
                value={webhookUrl}
                onChange={(e) => setWebhookUrl(e.target.value)}
              />
            </FormControl>
            <FormControl>
              <FormLabel>HMAC Verification Secret</FormLabel>
              <Input
                type="password"
                placeholder="whsec_..."
                value={webhookSecret}
                onChange={(e) => setWebhookSecret(e.target.value)}
              />
            </FormControl>
          </Stack>
        )}

        {mode === "BYO_LLM" && (
          <Stack spacing={2} sx={{ p: 2, bgcolor: "rgba(255, 255, 255, 0.02)", borderRadius: "md" }}>
            <FormControl>
              <FormLabel>Model Provider</FormLabel>
              <Select value={llmProvider} onChange={(_, val) => val && setLlmProvider(val as string)}>
                <Option value="openai">OpenAI (GPT-4o / GPT-4o-mini)</Option>
                <Option value="anthropic">Anthropic (Claude 3.5 Sonnet)</Option>
                <Option value="ollama">Self-Hosted Ollama / Local vLLM</Option>
              </Select>
            </FormControl>
            <FormControl>
              <FormLabel>Model Identifier</FormLabel>
              <Input value={llmModel} onChange={(e) => setLlmModel(e.target.value)} />
            </FormControl>
            <FormControl>
              <FormLabel>Custom API Base URL (Optional — Ollama / vLLM / OpenRouter)</FormLabel>
              <Input
                placeholder="e.g. http://ollama.internal:11434/v1"
                value={llmBaseUrl}
                onChange={(e) => setLlmBaseUrl(e.target.value)}
              />
            </FormControl>
            <FormControl>
              <FormLabel>Provider API Key</FormLabel>
              <Input
                type="password"
                placeholder="sk-..."
                value={llmApiKey}
                onChange={(e) => setLlmApiKey(e.target.value)}
              />
            </FormControl>
          </Stack>
        )}

        <Divider />

        {/* Autonomy Level */}
        <FormControl>
          <FormLabel sx={{ fontWeight: 600 }}>Autonomy & Remediation Policy</FormLabel>
          <RadioGroup
            value={remediationLevel}
            onChange={(e) => setRemediationLevel(e.target.value as any)}
            sx={{ gap: 1.5, mt: 1 }}
          >
            <Card variant="outlined" sx={{ p: 2 }}>
              <Radio
                value="ADVISORY"
                label={
                  <Box>
                    <Typography level="title-sm" sx={{ fontWeight: 600 }}>
                      Advisory Only (Safe Mode)
                    </Typography>
                    <Typography level="body-xs" textColor="text.secondary">
                      Agent investigates root cause and suggests runbooks; never attempts system mutations.
                    </Typography>
                  </Box>
                }
              />
            </Card>

            <Card variant="outlined" sx={{ p: 2 }}>
              <Radio
                value="APPROVAL_REQUIRED"
                label={
                  <Box>
                    <Typography level="title-sm" sx={{ fontWeight: 600 }}>
                      Supervised (Human Approval Required - Recommended)
                    </Typography>
                    <Typography level="body-xs" textColor="text.secondary">
                      Agent investigates, drafts remediation diff/command, and waits for a 1-click engineer approval.
                    </Typography>
                  </Box>
                }
              />
            </Card>

            <Card variant="outlined" sx={{ p: 2 }}>
              <Radio
                value="AUTONOMOUS"
                label={
                  <Box>
                    <Typography level="title-sm" sx={{ fontWeight: 600 }}>
                      Full Autonomy (Self-Healing)
                    </Typography>
                    <Typography level="body-xs" textColor="text.secondary">
                      Automatically executes pre-approved remediation playbooks if agent diagnostic confidence &gt; 90%.
                    </Typography>
                  </Box>
                }
              />
            </Card>
          </RadioGroup>
        </FormControl>

        <Divider />

        {/* Action Required Notifications */}
        <AgentNotificationsSection
          enabled={actionNotificationEnabled}
          onEnabledChange={setActionNotificationEnabled}
          channels={actionNotificationChannels}
          onChannelsChange={setActionNotificationChannels}
        />

        <Divider />

        {/* Triggers & Cooldown */}
        <Box>
          <Typography level="title-sm" sx={{ fontWeight: 600, mb: 1.5 }}>
            Automated Trigger Conditions
          </Typography>
          <Stack spacing={2}>
            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <Box>
                <Typography level="body-sm" sx={{ fontWeight: 500 }}>
                  Trigger on Probe Consensus Failure
                </Typography>
                <Typography level="body-xs" textColor="text.secondary">
                  Automatically start investigation when 3+ geographical probe locations confirm downtime.
                </Typography>
              </Box>
              <Switch checked={autoConsensus} onChange={(e) => setAutoConsensus(e.target.checked)} />
            </Stack>

            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <Box>
                <Typography level="body-sm" sx={{ fontWeight: 500 }}>
                  Trigger on Forecaster Anomaly Detection
                </Typography>
                <Typography level="body-xs" textColor="text.secondary">
                  Trigger investigation when response latency or error rates exceed statistical confidence intervals.
                </Typography>
              </Box>
              <Switch checked={autoAnomaly} onChange={(e) => setAutoAnomaly(e.target.checked)} />
            </Stack>

            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <Box>
                <Typography level="body-sm" sx={{ fontWeight: 500 }}>
                  Trigger on Log Error Rate Spike
                </Typography>
                <Typography level="body-xs" textColor="text.secondary">
                  Correlate incoming 5xx or critical log surges in Log Search ClickHouse database.
                </Typography>
              </Box>
              <Switch checked={autoLogSpike} onChange={(e) => setAutoLogSpike(e.target.checked)} />
            </Stack>

            <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ pt: 1 }}>
              <FormControl>
                <FormLabel>Minimum Occurrences Before Trigger</FormLabel>
                <Input
                  type="number"
                  value={minOccurrences}
                  slotProps={{ input: { min: 1, max: 50 } }}
                  onChange={(e) => setMinOccurrences(Math.max(1, Number(e.target.value) || 1))}
                  sx={{ maxWidth: 220 }}
                />
              </FormControl>
              <FormControl>
                <FormLabel>Per-Incident Investigation Cooldown (Minutes)</FormLabel>
                <Input
                  type="number"
                  value={cooldown}
                  onChange={(e) => setCooldown(Number(e.target.value) || 0)}
                  sx={{ maxWidth: 220 }}
                />
              </FormControl>
            </Stack>
          </Stack>
        </Box>

        <Divider />

        {/* External MCP Servers */}
        <Box>
          <Typography level="title-sm" sx={{ fontWeight: 600, mb: 0.5 }}>
            External MCP Tool Servers
          </Typography>
          <Typography level="body-xs" textColor="text.secondary" sx={{ mb: 1.5 }}>
            Connect external Model Context Protocol servers (GitHub, Kubernetes, PagerDuty, Grafana) so autonomous investigations can invoke custom read/write tools.
          </Typography>

          <Stack spacing={1.25}>
            {externalMcpServers.map((srv, idx) => (
              <Card key={`${srv.name}-${idx}`} variant="outlined" sx={{ p: 1.5 }}>
                <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1.5}>
                  <Box sx={{ minWidth: 0 }}>
                    <Typography level="title-sm">{srv.name}</Typography>
                    <Typography level="body-xs" sx={{ fontFamily: "monospace" }} textColor="text.tertiary" noWrap>
                      {srv.url}
                    </Typography>
                  </Box>
                  <Stack direction="row" spacing={1} alignItems="center">
                    <Switch
                      size="sm"
                      checked={srv.enabled !== false}
                      onChange={(e) =>
                        setExternalMcpServers((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, enabled: e.target.checked } : item
                          )
                        )
                      }
                    />
                    <Button
                      size="sm"
                      variant="plain"
                      color="danger"
                      onClick={() =>
                        setExternalMcpServers((prev) => prev.filter((_, i) => i !== idx))
                      }
                      startDecorator={<IoTrashOutline />}
                    >
                      Remove
                    </Button>
                  </Stack>
                </Stack>
              </Card>
            ))}

            <Stack direction={{ xs: "column", md: "row" }} spacing={1}>
              <Input
                size="sm"
                placeholder="Server name (e.g. github-mcp)"
                value={mcpName}
                onChange={(e) => setMcpName(e.target.value)}
                sx={{ flex: 1 }}
              />
              <Input
                size="sm"
                placeholder="https://mcp.company.internal/mcp"
                value={mcpUrl}
                onChange={(e) => setMcpUrl(e.target.value)}
                sx={{ flex: 1.5 }}
              />
              <Input
                size="sm"
                type="password"
                placeholder="Bearer token / Auth header (optional)"
                value={mcpAuthHeader}
                onChange={(e) => setMcpAuthHeader(e.target.value)}
                sx={{ flex: 1 }}
              />
              <Button
                size="sm"
                variant="outlined"
                color="neutral"
                startDecorator={<IoAddOutline />}
                onClick={handleAddMcpServer}
              >
                Add MCP
              </Button>
            </Stack>
          </Stack>
        </Box>

        <Divider />

        {/* Remediation Playbooks */}
        <Box>
          <Typography level="title-sm" sx={{ fontWeight: 600, mb: 0.5 }}>
            Remediation Playbooks &amp; Self-Healing Webhooks
          </Typography>
          <Typography level="body-xs" textColor="text.secondary" sx={{ mb: 1.5 }}>
            Register pre-approved webhook runbooks (e.g. rollout restart, cache flush, autoscaler bump) that the agent can propose or execute when diagnostic patterns match.
          </Typography>

          <Stack spacing={1.25}>
            {remediationPlaybooks.map((pb) => (
              <Card key={pb.id} variant="outlined" sx={{ p: 1.5 }}>
                <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1.5}>
                  <Box sx={{ minWidth: 0 }}>
                    <Stack direction="row" spacing={1} alignItems="center">
                      <Typography level="title-sm">{pb.name}</Typography>
                      <Chip size="sm" variant="soft" color={pb.requiresApproval ? "warning" : "success"}>
                        {pb.requiresApproval ? "Requires Approval" : "Auto-Execute"}
                      </Chip>
                    </Stack>
                    <Typography level="body-xs" sx={{ fontFamily: "monospace" }} textColor="text.tertiary" noWrap>
                      Pattern: {pb.triggerPattern} → {pb.method} {pb.targetUrl}
                    </Typography>
                  </Box>
                  <Button
                    size="sm"
                    variant="plain"
                    color="danger"
                    onClick={() =>
                      setRemediationPlaybooks((prev) => prev.filter((item) => item.id !== pb.id))
                    }
                    startDecorator={<IoTrashOutline />}
                  >
                    Remove
                  </Button>
                </Stack>
              </Card>
            ))}

            <Stack direction={{ xs: "column", md: "row" }} spacing={1} alignItems={{ xs: "stretch", md: "center" }}>
              <Input
                size="sm"
                placeholder="Playbook name (e.g. Restart Checkout)"
                value={pbName}
                onChange={(e) => setPbName(e.target.value)}
                sx={{ flex: 1 }}
              />
              <Input
                size="sm"
                placeholder="Trigger pattern (e.g. pool exhausted)"
                value={pbPattern}
                onChange={(e) => setPbPattern(e.target.value)}
                sx={{ flex: 1 }}
              />
              <Select
                size="sm"
                value={pbMethod}
                onChange={(_, val) => val && setPbMethod(val)}
                sx={{ width: 95 }}
              >
                <Option value="POST">POST</Option>
                <Option value="PUT">PUT</Option>
              </Select>
              <Input
                size="sm"
                placeholder="https://ops.company.internal/hooks/restart"
                value={pbUrl}
                onChange={(e) => setPbUrl(e.target.value)}
                sx={{ flex: 1.4 }}
              />
              <Stack direction="row" spacing={0.75} alignItems="center">
                <Switch
                  size="sm"
                  checked={pbRequiresApproval}
                  onChange={(e) => setPbRequiresApproval(e.target.checked)}
                />
                <Typography level="body-xs" sx={{ whiteSpace: "nowrap" }}>
                  Approve first
                </Typography>
              </Stack>
              <Button
                size="sm"
                variant="outlined"
                color="neutral"
                startDecorator={<IoAddOutline />}
                onClick={handleAddPlaybook}
              >
                Add Playbook
              </Button>
            </Stack>
          </Stack>
        </Box>

        <Stack direction="row" justifyContent="flex-end" sx={{ pt: 2 }}>
          <Button
            variant="solid"
            onClick={handleSave}
            loading={updateConfig.isPending}
            sx={{ bgcolor: "#A871B7", "&:hover": { bgcolor: "#8f579d" } }}
          >
            Save Policies
          </Button>
        </Stack>
      </Stack>
    </Card>
  );
};

// ----------------------------------------------------------------------
// Subview 3: Unified MCP Gateway
// ----------------------------------------------------------------------
interface DiscoveredMcpTool {
  name: string;
  description?: string;
}

function getToolScopeBadge(name: string): { label: string; color: "success" | "primary" | "warning" | "neutral" } {
  if (name.startsWith("monitoring.")) return { label: "Monitoring", color: "success" };
  if (name.startsWith("logs.")) return { label: "Log Search", color: "primary" };
  if (name.startsWith("agents.")) return { label: "Autonomous Agents", color: "warning" };
  if (name.startsWith("pantomath.")) return { label: "Agent Context", color: "neutral" };
  return { label: "Hub Suite", color: "neutral" };
}

const MCPGatewayView: FunctionComponent = () => {
  const [copied, setCopied] = useState(false);
  const hubApiBase = getHubApiUrl();
  const mcpEndpointUrl = `${hubApiBase}/v1/mcp`;

  const {
    data: mcpProbe,
    isLoading: mcpLoading,
    isError: mcpError,
    refetch: refetchMcp,
  } = useQuery({
    queryKey: ["unifiedMcpTools", mcpEndpointUrl],
    queryFn: async () => {
      const res = await fetch(mcpEndpointUrl, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          method: "tools/list",
          params: {},
        }),
      });
      if (!res.ok) {
        throw new Error(`MCP gateway returned HTTP ${res.status}`);
      }
      const payload = (await res.json()) as {
        result?: { tools?: DiscoveredMcpTool[]; protocolVersion?: string };
        error?: { message?: string };
      };
      if (payload.error) {
        throw new Error(payload.error.message || "MCP gateway returned an error");
      }
      return {
        tools: payload.result?.tools ?? [],
        protocolVersion: payload.result?.protocolVersion || "2024-11-05",
      };
    },
    retry: false,
  });

  const mcpConfigSnippet = JSON.stringify(
    {
      mcpServers: {
        opsway: {
          url: mcpEndpointUrl,
          headers: {
            Authorization: "Bearer YOUR_OPSWAY_API_KEY",
          },
        },
      },
    },
    null,
    2
  );

  const copyConfig = () => {
    navigator.clipboard.writeText(mcpConfigSnippet);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const liveTools = mcpProbe?.tools ?? [];

  return (
    <Card variant="outlined" sx={{ bgcolor: "background.surface", p: 3 }}>
      <Stack spacing={3}>
        <Box>
          <Typography level="title-lg" sx={{ fontWeight: 700 }}>
            Opsway Unified Model Context Protocol (FastMCP) Gateway
          </Typography>
          <Typography level="body-sm" textColor="text.secondary">
            Connect Claude Desktop, Cursor, Windsurf, Cline, or custom agent frameworks to the federated Opsway suite
            via standard Model Context Protocol.
          </Typography>
        </Box>

        <Divider />

        {/* Server Endpoint Card */}
        <Card variant="outlined" sx={{ p: 2, bgcolor: "rgba(255, 255, 255, 0.02)" }}>
          <Stack
            direction={{ xs: "column", sm: "row" }}
            justifyContent="space-between"
            alignItems={{ xs: "flex-start", sm: "center" }}
            gap={2}
          >
            <Box>
              <Typography level="body-xs" textColor="text.tertiary">
                STREAMABLE HTTP / SSE MCP ENDPOINT
              </Typography>
              <Typography level="title-md" sx={{ fontFamily: "monospace", mt: 0.5 }}>
                {mcpEndpointUrl}
              </Typography>
            </Box>
            <Stack direction="row" spacing={1} alignItems="center">
              {mcpLoading ? (
                <Chip size="sm" variant="soft" color="neutral">
                  CHECKING…
                </Chip>
              ) : mcpError ? (
                <Chip size="sm" variant="soft" color="danger">
                  UNREACHABLE
                </Chip>
              ) : (
                <Chip size="sm" variant="soft" color="success">
                  ONLINE (MCP {mcpProbe?.protocolVersion} · {liveTools.length} tools)
                </Chip>
              )}
              <Button size="sm" variant="plain" color="neutral" onClick={() => refetchMcp()}>
                Refresh
              </Button>
            </Stack>
          </Stack>
        </Card>

        {/* Tool Registry */}
        <Box>
          <Typography level="title-sm" sx={{ fontWeight: 600, mb: 1.5 }}>
            Exposed MCP Tools Registry (Live Discovery)
          </Typography>
          {mcpLoading ? (
            <Stack direction="row" spacing={1.5} alignItems="center" sx={{ py: 2 }}>
              <CircularProgress size="sm" />
              <Typography level="body-sm" textColor="text.secondary">
                Querying federated MCP tools from {mcpEndpointUrl}…
              </Typography>
            </Stack>
          ) : mcpError ? (
            <Typography level="body-sm" color="danger" sx={{ py: 1 }}>
              Unable to query live tool registry from {mcpEndpointUrl}. Ensure you have an active session or API key and click Refresh.
            </Typography>
          ) : liveTools.length === 0 ? (
            <Typography level="body-sm" textColor="text.tertiary" sx={{ py: 1 }}>
              No MCP tools are currently enabled for this workspace. Enable products in Opsway Hub to federate their tools here.
            </Typography>
          ) : (
            <Box sx={{ overflowX: "auto", width: "100%" }}>
              <Table size="sm" sx={{ minWidth: 580, bgcolor: "transparent" }}>
                <thead>
                  <tr>
                    <th style={{ width: 260 }}>Tool Name</th>
                    <th style={{ width: 150 }}>Service Scope</th>
                    <th>Description</th>
                  </tr>
                </thead>
                <tbody>
                  {liveTools.map((tool) => {
                    const scope = getToolScopeBadge(tool.name);
                    return (
                      <tr key={tool.name}>
                        <td><code>{tool.name}</code></td>
                        <td>
                          <Chip size="sm" variant="soft" color={scope.color}>
                            {scope.label}
                          </Chip>
                        </td>
                        <td>{tool.description || "—"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </Table>
            </Box>
          )}
        </Box>

        <Divider />

        {/* Client Configuration */}
        <Box>
          <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
            <Typography level="title-sm" sx={{ fontWeight: 600 }}>
              Claude Desktop / Cursor Configuration (<code>claude_desktop_config.json</code>)
            </Typography>
            <Button
              size="sm"
              variant="outlined"
              color="neutral"
              startDecorator={copied ? <IoCheckmark /> : <IoCopyOutline />}
              onClick={copyConfig}
            >
              {copied ? "Copied" : "Copy JSON"}
            </Button>
          </Stack>
          <PreformattedBlock monospace>{mcpConfigSnippet}</PreformattedBlock>
        </Box>
      </Stack>
    </Card>
  );
};

export default AgentsPage;
