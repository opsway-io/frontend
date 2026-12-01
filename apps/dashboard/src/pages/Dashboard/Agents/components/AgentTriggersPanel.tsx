import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  DialogContent,
  DialogTitle,
  Divider,
  FormControl,
  FormHelperText,
  FormLabel,
  Grid,
  IconButton,
  Input,
  Modal,
  ModalDialog,
  Option,
  Select,
  Stack,
  Switch,
  Textarea,
  Typography,
} from "@mui/joy";
import { FunctionComponent, ReactNode, useMemo, useState } from "react";
import {
  IoAddOutline,
  IoCopyOutline,
  IoFlashOutline,
  IoGitNetworkOutline,
  IoPlayOutline,
  IoPulseOutline,
  IoSaveOutline,
  IoShieldCheckmarkOutline,
  IoTerminalOutline,
  IoTimeOutline,
  IoTrashOutline,
} from "react-icons/io5";
import { Link } from "react-router-dom";
import { enqueueSnackbar } from "notistack";
import {
  AgentTriggerProduct,
  AgentTriggerRule,
  TriggerTypeMeta,
} from "../../../../api/endpoints/suite";
import useAuthenticationStore from "../../../../hooks/authentication.store";
import {
  useAgentTriggers,
  useCreateAgentTrigger,
  useDeleteAgentTrigger,
  useEntitlements,
  useTriggerAgentEvent,
  useUpdateAgentTrigger,
} from "../../../../hooks/suite.query";
import { getSubdomainMode } from "../../../../routes/subdomain";

const PRODUCT_META: Record<
  AgentTriggerProduct,
  {
    label: string;
    subtitle: string;
    color: "primary" | "success" | "warning" | "neutral" | "danger";
    icon: ReactNode;
  }
> = {
  monitoring: {
    label: "Opsway Monitoring",
    subtitle:
      "Trigger autonomous investigations on uptime outages, multi-step/browser assertions, Forecaster latency anomalies, missed heartbeats, SSL expiry, escalations, maintenance completion, or release changelogs.",
    color: "success",
    icon: <IoPulseOutline size={18} />,
  },
  log_search: {
    label: "Opsway Log Search",
    subtitle:
      "Trigger standalone or incident-backed investigations on error spikes, error rate surges, critical crash regex patterns, custom saved queries, or runaway log volume surges.",
    color: "primary",
    icon: <IoTerminalOutline size={18} />,
  },
  pantomath: {
    label: "Agent Context",
    subtitle:
      "Trigger post-deploy regression checks, CI workflow failure triage, Kubernetes/GitOps manifest drift verification, and repository sync failure alerts.",
    color: "warning",
    icon: <IoGitNetworkOutline size={18} />,
  },
  schedule: {
    label: "Scheduled & Recurring Routines",
    subtitle:
      "Run proactive Autonomous Agent audits on a UTC cron schedule (daily morning SRE health audit, weekly reliability & hygiene review, or custom prompts).",
    color: "primary",
    icon: <IoTimeOutline size={18} />,
  },
  platform: {
    label: "Suite Quota & Cost Guardrails",
    subtitle:
      "Automatically diagnose runaway services or monitors when workspace quotas transition into Warning (80%+), Grace, or Throttled enforcement.",
    color: "danger",
    icon: <IoShieldCheckmarkOutline size={18} />,
  },
  webhook: {
    label: "External Webhooks, CI/CD & ChatOps",
    subtitle:
      "Trigger investigations from GitHub Actions/Deployments, Sentry, Flux CD / ArgoCD, Grafana, Alertmanager, CloudWatch, or any script using a scoped Team API Key.",
    color: "neutral",
    icon: <IoFlashOutline size={18} />,
  },
};

const CRON_PRESETS = [
  { label: "Hourly", value: "0 * * * *" },
  { label: "Every 6h", value: "0 */6 * * *" },
  { label: "Daily 08:00 UTC", value: "0 8 * * *" },
  { label: "Weekly Mon 09:00 UTC", value: "0 9 * * 1" },
];

const FALLBACK_CATALOG: TriggerTypeMeta[] = [
  {
    product: "monitoring",
    triggerType: "monitoring.target_down",
    name: "Target Down & Probe Outage",
    description: "Investigate confirmed multi-location uptime probe outages.",
    defaultThreshold: 1,
    defaultWindowSeconds: 180,
    defaultCooldownMinutes: 15,
    supportsThreshold: true,
    supportsWindow: true,
    supportsPattern: false,
    supportsSchedule: false,
    defaultCreateIncident: true,
  },
  {
    product: "monitoring",
    triggerType: "monitoring.assertion_failed",
    name: "Multi-Step & Browser Assertion Breach",
    description: "Investigate status, JSON body, header, latency, or Playwright step failures.",
    defaultThreshold: 1,
    defaultWindowSeconds: 180,
    defaultCooldownMinutes: 15,
    supportsThreshold: true,
    supportsWindow: true,
    supportsPattern: false,
    supportsSchedule: false,
    defaultCreateIncident: true,
  },
  {
    product: "monitoring",
    triggerType: "monitoring.latency_anomaly",
    name: "Forecaster Latency Anomaly Streak",
    description: "Trigger triage when Forecaster detects sustained response latency anomalies.",
    defaultThreshold: 1,
    defaultWindowSeconds: 300,
    defaultCooldownMinutes: 15,
    supportsThreshold: true,
    supportsWindow: true,
    supportsPattern: false,
    supportsSchedule: false,
    defaultCreateIncident: true,
  },
  {
    product: "monitoring",
    triggerType: "monitoring.heartbeat_missed",
    name: "Cron / Worker Heartbeat Missed",
    description: "Investigate missed scheduled jobs, backups, or worker heartbeats.",
    defaultThreshold: 1,
    defaultWindowSeconds: 300,
    defaultCooldownMinutes: 30,
    supportsThreshold: false,
    supportsWindow: false,
    supportsPattern: false,
    supportsSchedule: false,
    defaultCreateIncident: true,
  },
  {
    product: "monitoring",
    triggerType: "monitoring.ssl_expiry",
    name: "SSL/TLS Expiry & Handshake Diagnostics",
    description: "Diagnose expiring/invalid certificates, cert-manager failures, or deprecated TLS.",
    defaultThreshold: 7,
    defaultWindowSeconds: 3600,
    defaultCooldownMinutes: 360,
    supportsThreshold: true,
    supportsWindow: false,
    supportsPattern: false,
    supportsSchedule: false,
    defaultCreateIncident: false,
  },
  {
    product: "monitoring",
    triggerType: "monitoring.incident_escalated",
    name: "Unacknowledged Incident Escalation",
    description: "Pre-populate root cause analysis when an unacknowledged incident escalates.",
    defaultThreshold: 2,
    defaultWindowSeconds: 300,
    defaultCooldownMinutes: 30,
    supportsThreshold: true,
    supportsWindow: false,
    supportsPattern: false,
    supportsSchedule: false,
    defaultCreateIncident: false,
  },
  {
    product: "monitoring",
    triggerType: "monitoring.maintenance_completed",
    name: "Post-Maintenance Health Verification",
    description: "Verify probe timings and error logs after a maintenance window concludes.",
    defaultThreshold: 1,
    defaultWindowSeconds: 300,
    defaultCooldownMinutes: 30,
    supportsThreshold: false,
    supportsWindow: false,
    supportsPattern: false,
    supportsSchedule: false,
    defaultCreateIncident: false,
  },
  {
    product: "monitoring",
    triggerType: "monitoring.changelog_published",
    name: "Release Changelog Post-Deploy Check",
    description: "Run automated health checks when a release changelog entry is published.",
    defaultThreshold: 1,
    defaultWindowSeconds: 300,
    defaultCooldownMinutes: 30,
    supportsThreshold: false,
    supportsWindow: false,
    supportsPattern: false,
    supportsSchedule: false,
    defaultCreateIncident: false,
  },
  {
    product: "log_search",
    triggerType: "logs.error_count_threshold",
    name: "Error Log Spike",
    description: "Trigger when a service emits N+ ERROR/FATAL logs in window.",
    defaultThreshold: 25,
    defaultWindowSeconds: 300,
    defaultCooldownMinutes: 15,
    supportsThreshold: true,
    supportsWindow: true,
    supportsPattern: false,
    supportsSchedule: false,
    defaultCreateIncident: false,
  },
  {
    product: "log_search",
    triggerType: "logs.error_rate_spike",
    name: "High Error Rate Surge (%)",
    description: "Trigger when error percentage exceeds threshold.",
    defaultThreshold: 5,
    defaultWindowSeconds: 300,
    defaultCooldownMinutes: 15,
    supportsThreshold: true,
    supportsWindow: true,
    supportsPattern: false,
    supportsSchedule: false,
    defaultCreateIncident: false,
  },
  {
    product: "log_search",
    triggerType: "logs.pattern_match",
    name: "Critical Log Pattern",
    description: "Trigger when regex crash signatures match logs.",
    defaultThreshold: 1,
    defaultWindowSeconds: 300,
    defaultCooldownMinutes: 15,
    supportsThreshold: true,
    supportsWindow: true,
    supportsPattern: true,
    patternLabel: "Regex / Keyword Pattern",
    patternPlaceholder: "OOMKilled|panic:|SQLSTATE 53300|deadlock",
    supportsSchedule: false,
    defaultCreateIncident: true,
  },
  {
    product: "log_search",
    triggerType: "logs.saved_query_threshold",
    name: "Custom Saved Query Threshold",
    description: "Evaluate a Log Search query filter every minute.",
    defaultThreshold: 10,
    defaultWindowSeconds: 300,
    defaultCooldownMinutes: 15,
    supportsThreshold: true,
    supportsWindow: true,
    supportsPattern: true,
    patternLabel: "Log Search Query Filter",
    patternPlaceholder: 'level=ERROR "connection refused"',
    supportsSchedule: false,
    defaultCreateIncident: false,
  },
  {
    product: "log_search",
    triggerType: "logs.volume_spike",
    name: "Runaway Log Volume Surge",
    description: "Catch noisy services before burning monthly log ingestion quota.",
    defaultThreshold: 5000,
    defaultWindowSeconds: 300,
    defaultCooldownMinutes: 60,
    supportsThreshold: true,
    supportsWindow: true,
    supportsPattern: false,
    supportsSchedule: false,
    defaultCreateIncident: false,
  },
  {
    product: "pantomath",
    triggerType: "pantomath.post_deploy_check",
    name: "Post-Deploy / Git Push Regression Check",
    description: "Correlate new errors and latency shifts after repo push or deployment.",
    defaultThreshold: 1,
    defaultWindowSeconds: 300,
    defaultCooldownMinutes: 30,
    supportsThreshold: false,
    supportsWindow: false,
    supportsPattern: false,
    supportsSchedule: false,
    defaultCreateIncident: false,
  },
  {
    product: "pantomath",
    triggerType: "pantomath.ci_workflow_failed",
    name: "CI/CD Workflow Failure Diagnosis",
    description: "Diagnose failed GitHub Actions workflows or deployment rollouts.",
    defaultThreshold: 1,
    defaultWindowSeconds: 300,
    defaultCooldownMinutes: 15,
    supportsThreshold: false,
    supportsWindow: false,
    supportsPattern: false,
    supportsSchedule: false,
    defaultCreateIncident: false,
  },
  {
    product: "pantomath",
    triggerType: "pantomath.infra_drift_detected",
    name: "K8s / GitOps Manifest Change Check",
    description: "Verify workload health when Kubernetes or Flux manifests change.",
    defaultThreshold: 1,
    defaultWindowSeconds: 300,
    defaultCooldownMinutes: 30,
    supportsThreshold: true,
    supportsWindow: false,
    supportsPattern: false,
    supportsSchedule: false,
    defaultCreateIncident: false,
  },
  {
    product: "pantomath",
    triggerType: "pantomath.sync_failure",
    name: "Repository Sync Failure Alert",
    description: "Investigate when Agent Context fails to sync a repository.",
    defaultThreshold: 1,
    defaultWindowSeconds: 300,
    defaultCooldownMinutes: 60,
    supportsThreshold: false,
    supportsWindow: false,
    supportsPattern: false,
    supportsSchedule: false,
    defaultCreateIncident: false,
  },
  {
    product: "schedule",
    triggerType: "schedule.health_audit",
    name: "Daily Morning SRE Health Audit",
    description: "Proactively audit monitors, incidents, and error logs on a UTC cron schedule.",
    defaultThreshold: 1,
    defaultWindowSeconds: 300,
    defaultCooldownMinutes: 60,
    supportsThreshold: false,
    supportsWindow: false,
    supportsPattern: false,
    supportsSchedule: true,
    defaultScheduleCron: "0 8 * * *",
    defaultCustomPrompt: "Audit active incidents, probe latencies, and top error summaries.",
    defaultCreateIncident: false,
  },
  {
    product: "schedule",
    triggerType: "schedule.slo_review",
    name: "Weekly Reliability & Hygiene Review",
    description: "Weekly synthesis of recurring incidents, flaky monitors, and noisy logs.",
    defaultThreshold: 1,
    defaultWindowSeconds: 300,
    defaultCooldownMinutes: 120,
    supportsThreshold: false,
    supportsWindow: false,
    supportsPattern: false,
    supportsSchedule: true,
    defaultScheduleCron: "0 9 * * 1",
    defaultCustomPrompt: "Review weekly reliability trends and propose concrete improvements.",
    defaultCreateIncident: false,
  },
  {
    product: "schedule",
    triggerType: "schedule.cron",
    name: "Custom Scheduled Routine",
    description: "Run any custom agent prompt on a 5-field UTC cron expression.",
    defaultThreshold: 1,
    defaultWindowSeconds: 300,
    defaultCooldownMinutes: 30,
    supportsThreshold: false,
    supportsWindow: false,
    supportsPattern: false,
    supportsSchedule: true,
    defaultScheduleCron: "0 */6 * * *",
    defaultCreateIncident: false,
  },
  {
    product: "platform",
    triggerType: "platform.quota_spike",
    name: "Suite Quota & Overage Burn Diagnosis",
    description: "Identify runaway services/monitors on Warning (80%+), Grace, or Throttled quota state.",
    defaultThreshold: 80,
    defaultWindowSeconds: 3600,
    defaultCooldownMinutes: 360,
    supportsThreshold: true,
    supportsWindow: false,
    supportsPattern: false,
    supportsSchedule: false,
    defaultCreateIncident: false,
  },
  {
    product: "webhook",
    triggerType: "webhook.custom_alert",
    name: "Inbound Agent Event API (/agent-events)",
    description: "Trigger via POST /v1/teams/:teamId/agent-events using a Team API Key.",
    defaultThreshold: 1,
    defaultWindowSeconds: 300,
    defaultCooldownMinutes: 5,
    supportsThreshold: false,
    supportsWindow: false,
    supportsPattern: false,
    supportsSchedule: false,
    defaultCreateIncident: false,
  },
  {
    product: "webhook",
    triggerType: "webhook.github_deployment",
    name: "GitHub Deployments, Actions & Releases",
    description: "Trigger from native GitHub webhooks (/v1/webhooks/github/:teamId).",
    defaultThreshold: 1,
    defaultWindowSeconds: 300,
    defaultCooldownMinutes: 10,
    supportsThreshold: false,
    supportsWindow: false,
    supportsPattern: false,
    supportsSchedule: false,
    defaultCreateIncident: false,
  },
  {
    product: "webhook",
    triggerType: "webhook.sentry_issue",
    name: "Sentry Issue & Error Spike Webhook",
    description: "Correlate unhandled Sentry alerts with logs & codebase (/v1/webhooks/sentry/:teamId).",
    defaultThreshold: 1,
    defaultWindowSeconds: 300,
    defaultCooldownMinutes: 15,
    supportsThreshold: false,
    supportsWindow: false,
    supportsPattern: false,
    supportsSchedule: false,
    defaultCreateIncident: true,
  },
  {
    product: "webhook",
    triggerType: "webhook.gitops_sync",
    name: "Flux CD / ArgoCD / Grafana GitOps Webhook",
    description: "Investigate Flux/ArgoCD sync failures or Grafana alerts (/v1/webhooks/gitops/:teamId).",
    defaultThreshold: 1,
    defaultWindowSeconds: 300,
    defaultCooldownMinutes: 15,
    supportsThreshold: false,
    supportsWindow: false,
    supportsPattern: false,
    supportsSchedule: false,
    defaultCreateIncident: true,
  },
  {
    product: "webhook",
    triggerType: "webhook.alertmanager",
    name: "Prometheus Alertmanager / CloudWatch / APM",
    description: "Control triage on Prometheus, CloudWatch, Datadog, and New Relic webhooks.",
    defaultThreshold: 1,
    defaultWindowSeconds: 300,
    defaultCooldownMinutes: 15,
    supportsThreshold: false,
    supportsWindow: false,
    supportsPattern: false,
    supportsSchedule: false,
    defaultCreateIncident: true,
  },
];

interface AgentTriggersPanelProps {
  productFilter?: AgentTriggerProduct[];
  onNavigateInvestigations?: () => void;
}

function copySnippet(text: string, label: string) {
  navigator.clipboard.writeText(text);
  enqueueSnackbar(`Copied ${label} to clipboard`, { variant: "success" });
}

function extractQuotaMessage(err: unknown): string | null {
  const anyErr = err as { response?: { status?: number; data?: { message?: string; code?: string } } };
  if (anyErr?.response?.status === 402 || anyErr?.response?.data?.code === "QUOTA_EXCEEDED") {
    return (
      anyErr?.response?.data?.message ||
      "Active trigger rule limit reached for your plan. Pause another rule or upgrade in Usage & Billing."
    );
  }
  return null;
}

const AgentTriggersPanel: FunctionComponent<AgentTriggersPanelProps> = ({
  productFilter,
  onNavigateInvestigations,
}) => {
  const currentTeamId = useAuthenticationStore((s) => s.currentTeamId) || 1;
  const { data, isPending } = useAgentTriggers();
  const { data: entData } = useEntitlements();
  const createTrigger = useCreateAgentTrigger();
  const updateTrigger = useUpdateAgentTrigger();
  const deleteTrigger = useDeleteAgentTrigger();
  const fireEvent = useTriggerAgentEvent();

  const [drafts, setDrafts] = useState<Record<number, Partial<AgentTriggerRule>>>({});
  const [testSuccess, setTestSuccess] = useState<string | null>(null);
  const [quotaError, setQuotaError] = useState<string | null>(null);

  // Create Rule Modal state
  const [createOpen, setCreateOpen] = useState(false);
  const [newProduct, setNewProduct] = useState<AgentTriggerProduct>(
    productFilter?.[0] || "monitoring"
  );
  const [newTriggerType, setNewTriggerType] = useState<string>("monitoring.heartbeat_missed");
  const [newName, setNewName] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [newServiceFilter, setNewServiceFilter] = useState("");
  const [newThreshold, setNewThreshold] = useState<number>(1);
  const [newWindowSeconds, setNewWindowSeconds] = useState<number>(300);
  const [newCooldownMinutes, setNewCooldownMinutes] = useState<number>(15);
  const [newPattern, setNewPattern] = useState("");
  const [newScheduleCron, setNewScheduleCron] = useState("0 8 * * *");
  const [newCustomPrompt, setNewCustomPrompt] = useState("");
  const [newCreateIncident, setNewCreateIncident] = useState(false);
  const [newEnabled, setNewEnabled] = useState(true);
  const [newAutonomy, setNewAutonomy] = useState<"" | "ADVISORY" | "APPROVAL_REQUIRED" | "AUTONOMOUS">("");

  const triggers = data?.triggers || [];
  const catalog = useMemo<TriggerTypeMeta[]>(
    () => (data?.catalog && data.catalog.length > 0 ? data.catalog : FALLBACK_CATALOG),
    [data?.catalog]
  );
  const entitlements = entData?.entitlements || [];
  const isDedicatedProductHost =
    getSubdomainMode() !== "hub" && getSubdomainMode() !== "local";

  const productOrder: AgentTriggerProduct[] =
    productFilter && productFilter.length > 0
      ? productFilter
      : ["monitoring", "log_search", "pantomath", "schedule", "platform", "webhook"];

  const catalogByType = useMemo(() => {
    const map: Record<string, TriggerTypeMeta> = {};
    for (const item of catalog) {
      map[item.triggerType] = item;
    }
    return map;
  }, [catalog]);

  const isProductEnabled = (product: AgentTriggerProduct) => {
    if (product === "webhook" || product === "schedule" || product === "platform") return true;
    if (entitlements.length === 0) return true;
    const ent = entitlements.find((e) => e.product === product);
    return !ent || ent.enabled;
  };

  const applyCatalogDefaults = (meta: TriggerTypeMeta) => {
    setNewProduct(meta.product);
    setNewTriggerType(meta.triggerType);
    setNewName(meta.name);
    setNewDescription(meta.description);
    setNewThreshold(meta.defaultThreshold || 1);
    setNewWindowSeconds(meta.defaultWindowSeconds || 300);
    setNewCooldownMinutes(meta.defaultCooldownMinutes ?? 15);
    setNewPattern(meta.patternPlaceholder || "");
    setNewScheduleCron(meta.defaultScheduleCron || "0 8 * * *");
    setNewCustomPrompt(meta.defaultCustomPrompt || "");
    setNewCreateIncident(meta.defaultCreateIncident);
    setNewServiceFilter("");
    setNewAutonomy("");
    setNewEnabled(true);
  };

  const openCreateModalFor = (product: AgentTriggerProduct, presetType?: string) => {
    setQuotaError(null);
    const candidates = catalog.filter((c) => c.product === product);
    const chosen =
      (presetType && candidates.find((c) => c.triggerType === presetType)) ||
      candidates[0] ||
      catalog[0];
    if (chosen) {
      applyCatalogDefaults(chosen);
    }
    setCreateOpen(true);
  };

  const handleCreateSubmit = () => {
    if (!newName.trim()) {
      enqueueSnackbar("Rule name is required", { variant: "warning" });
      return;
    }
    setQuotaError(null);
    createTrigger.mutate(
      {
        product: newProduct,
        triggerType: newTriggerType,
        name: newName.trim(),
        description: newDescription.trim(),
        enabled: newEnabled,
        serviceFilter: newServiceFilter.trim(),
        threshold: newThreshold,
        windowSeconds: newWindowSeconds,
        cooldownMinutes: newCooldownMinutes,
        pattern: newPattern.trim(),
        scheduleCron: newProduct === "schedule" ? newScheduleCron.trim() : "",
        customPrompt: newCustomPrompt.trim(),
        createIncident: newCreateIncident,
        remediationLevelOverride: newAutonomy,
      },
      {
        onSuccess: () => {
          enqueueSnackbar(`Trigger rule "${newName.trim()}" created`, { variant: "success" });
          setCreateOpen(false);
        },
        onError: (err) => {
          const qMsg = extractQuotaMessage(err);
          if (qMsg) {
            setQuotaError(qMsg);
          } else {
            enqueueSnackbar("Failed to create trigger rule (check cron expression or inputs)", {
              variant: "error",
            });
          }
        },
      }
    );
  };

  const getDraft = (rule: AgentTriggerRule): AgentTriggerRule => ({
    ...rule,
    ...drafts[rule.id],
  });

  const patchDraft = (ruleId: number, patch: Partial<AgentTriggerRule>) => {
    setDrafts((prev) => ({
      ...prev,
      [ruleId]: { ...prev[ruleId], ...patch },
    }));
  };

  const handleSave = (rule: AgentTriggerRule) => {
    setQuotaError(null);
    const merged = getDraft(rule);
    updateTrigger.mutate(
      { ruleId: rule.id, rule: merged },
      {
        onSuccess: () => {
          enqueueSnackbar(`Saved "${merged.name}"`, { variant: "success" });
          setDrafts((prev) => {
            const copy = { ...prev };
            delete copy[rule.id];
            return copy;
          });
        },
        onError: (err) => {
          const qMsg = extractQuotaMessage(err);
          if (qMsg) {
            setQuotaError(qMsg);
          } else {
            enqueueSnackbar("Failed to save trigger rule", { variant: "error" });
          }
        },
      }
    );
  };

  const handleToggleEnabled = (rule: AgentTriggerRule, enabled: boolean) => {
    setQuotaError(null);
    updateTrigger.mutate(
      {
        ruleId: rule.id,
        rule: { ...getDraft(rule), enabled },
      },
      {
        onError: (err) => {
          const qMsg = extractQuotaMessage(err);
          if (qMsg) {
            setQuotaError(qMsg);
          } else {
            enqueueSnackbar("Failed to update trigger rule status", { variant: "error" });
          }
        },
      }
    );
  };

  const handleDelete = (rule: AgentTriggerRule) => {
    deleteTrigger.mutate(rule.id, {
      onSuccess: () => {
        enqueueSnackbar(`Deleted trigger rule "${rule.name}"`, { variant: "info" });
      },
      onError: () => {
        enqueueSnackbar("Failed to delete trigger rule", { variant: "error" });
      },
    });
  };

  const handleTestTrigger = (rule: AgentTriggerRule) => {
    setTestSuccess(null);
    setQuotaError(null);
    const merged = getDraft(rule);
    const targetSvc = merged.serviceFilter?.trim() || "api";
    fireEvent.mutate(
      {
        product: rule.product,
        triggerType: rule.triggerType,
        triggerRuleId: rule.id,
        triggerSource: "MANUAL_UI",
        serviceName: targetSvc,
        title: `Test Trigger: ${merged.name}`,
        summary:
          merged.customPrompt?.trim() ||
          `Manual test event fired for rule "${merged.name}" (${rule.triggerType}) on service "${targetSvc}".`,
        createIncident: merged.createIncident,
        force: true,
      },
      {
        onSuccess: (inv) => {
          setTestSuccess(
            `Launched investigation ${inv.uuid} (${rule.product} / ${rule.triggerType}) for "${targetSvc}".`
          );
        },
        onError: () => {
          enqueueSnackbar("Failed to fire test trigger (check quota or agent status)", {
            variant: "error",
          });
        },
      }
    );
  };

  if (isPending) {
    return (
      <Stack direction="row" alignItems="center" spacing={1.5} py={4}>
        <CircularProgress size="sm" />
        <Typography level="body-sm" textColor="text.secondary">
          Loading cross-product trigger hooks...
        </Typography>
      </Stack>
    );
  }

  const activeCount = triggers.filter((t) => t.enabled).length;
  const selectedCreateMeta = catalogByType[newTriggerType];
  const modalProductTypes = catalog.filter((c) => c.product === newProduct);
  const apiEventCurl = `curl -X POST "https://api.opsway.eu/v1/teams/${currentTeamId}/agent-events" \\\n  -H "Authorization: Bearer opsway_YOUR_TEAM_API_KEY" \\\n  -H "Content-Type: application/json" \\\n  -d '{"product":"webhook","triggerType":"webhook.custom_alert","serviceName":"checkout-api","title":"High 5xx rate","summary":"Upstream gateway returned 502s after deploy"}'`;

  return (
    <Stack spacing={3}>
      {/* Studio Header Bar */}
      <Stack
        direction={{ xs: "column", sm: "row" }}
        justifyContent="space-between"
        alignItems={{ xs: "flex-start", sm: "center" }}
        gap={1.5}
      >
        <Box>
          <Stack direction="row" spacing={1} alignItems="center">
            <Typography level="title-md">
              {productFilter?.length === 1
                ? `${PRODUCT_META[productFilter[0]].label} AI Agent Triggers`
                : "Cross-Product Autonomous Trigger Studio"}
            </Typography>
            <Chip size="sm" variant="soft" color="primary">
              {activeCount} Active
            </Chip>
          </Stack>
          <Typography level="body-xs" textColor="text.secondary" sx={{ mt: 0.25 }}>
            Configure event hooks, thresholds, cron schedules, and webhooks that automatically launch Autonomous Agent
            investigations.
          </Typography>
        </Box>
        <Stack direction="row" spacing={1}>
          {isDedicatedProductHost && (
            <Button
              component="a"
              href="https://my.opsway.eu/agents?tab=triggers"
              target="_blank"
              rel="noopener noreferrer"
              size="sm"
              variant="outlined"
              color="neutral"
            >
              All Suite Triggers ↗
            </Button>
          )}
          <Button
            size="sm"
            variant="solid"
            color="primary"
            startDecorator={<IoAddOutline />}
            onClick={() => openCreateModalFor(productOrder[0])}
            sx={{ bgcolor: "#A871B7", "&:hover": { bgcolor: "#8f579d" } }}
          >
            New Trigger Rule
          </Button>
        </Stack>
      </Stack>

      {quotaError && (
        <Alert
          color="warning"
          variant="soft"
          endDecorator={
            <Button component={Link} to="/billing" size="sm" variant="solid" color="warning">
              Upgrade Plan
            </Button>
          }
        >
          {quotaError}
        </Alert>
      )}

      {testSuccess && (
        <Alert
          color="success"
          variant="soft"
          endDecorator={
            onNavigateInvestigations ? (
              <Button size="sm" variant="soft" color="success" onClick={onNavigateInvestigations}>
                View Live Run
              </Button>
            ) : (
              <Button
                component="a"
                href={isDedicatedProductHost ? "https://my.opsway.eu/agents" : "/agents"}
                size="sm"
                variant="soft"
                color="success"
              >
                View Live Run ↗
              </Button>
            )
          }
        >
          {testSuccess}
        </Alert>
      )}

      {productOrder.map((product) => {
        const meta = PRODUCT_META[product];
        const productRules = triggers.filter((t) => t.product === product);
        const enabledInSuite = isProductEnabled(product);
        const configuredTypes = new Set(productRules.map((r) => r.triggerType));
        const unconfiguredPresets = catalog.filter(
          (c) => c.product === product && !configuredTypes.has(c.triggerType)
        );

        return (
          <Card key={product} variant="outlined" sx={{ bgcolor: "background.surface" }}>
            <CardContent>
              <Stack spacing={2}>
                <Stack
                  direction="row"
                  justifyContent="space-between"
                  alignItems="flex-start"
                  flexWrap="wrap"
                  gap={1}
                >
                  <Box sx={{ maxWidth: 740 }}>
                    <Stack direction="row" alignItems="center" spacing={1}>
                      <Box sx={{ display: "flex", color: `${meta.color}.plainColor` }}>
                        {meta.icon}
                      </Box>
                      <Typography level="title-md">{meta.label}</Typography>
                      <Chip
                        size="sm"
                        variant="soft"
                        color={enabledInSuite ? "success" : "neutral"}
                      >
                        {enabledInSuite ? "Connected" : "Add-on Disabled"}
                      </Chip>
                    </Stack>
                    <Typography level="body-xs" textColor="text.secondary" sx={{ mt: 0.5 }}>
                      {meta.subtitle}
                    </Typography>
                  </Box>
                  <Stack direction="row" spacing={1}>
                    {!enabledInSuite ? (
                      <Button
                        component={Link}
                        to="/billing"
                        size="sm"
                        variant="solid"
                        color="primary"
                      >
                        Enable in Billing
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant="outlined"
                        color="neutral"
                        startDecorator={<IoAddOutline />}
                        onClick={() => openCreateModalFor(product)}
                      >
                        Add {meta.label.split(" ")[0]} Rule
                      </Button>
                    )}
                  </Stack>
                </Stack>

                {/* Quick-add preset pills for unconfigured trigger types */}
                {enabledInSuite && unconfiguredPresets.length > 0 && (
                  <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap alignItems="center">
                    <Typography level="body-xs" textColor="text.tertiary" sx={{ mr: 0.5 }}>
                      Quick add:
                    </Typography>
                    {unconfiguredPresets.map((preset) => (
                      <Chip
                        key={preset.triggerType}
                        size="sm"
                        variant="outlined"
                        color="neutral"
                        startDecorator={<IoAddOutline size={12} />}
                        onClick={() => openCreateModalFor(product, preset.triggerType)}
                        sx={{
                          cursor: "pointer",
                          "&:hover": { borderColor: "#A871B7", color: "#e4b4f0" },
                        }}
                      >
                        {preset.name}
                      </Chip>
                    ))}
                  </Stack>
                )}

                <Divider />

                {productRules.length === 0 ? (
                  <Typography level="body-xs" textColor="text.tertiary">
                    No trigger rules configured for {meta.label} yet. Click a quick-add preset above or{" "}
                    <strong>Add Rule</strong> to set one up.
                  </Typography>
                ) : (
                  <Stack spacing={2}>
                    {productRules.map((rule) => {
                      const current = getDraft(rule);
                      const hasChanges = Boolean(drafts[rule.id]);
                      const typeMeta = catalogByType[current.triggerType];
                      const showPattern =
                        typeMeta?.supportsPattern ||
                        current.triggerType === "logs.pattern_match" ||
                        current.triggerType === "logs.saved_query_threshold";
                      const showSchedule =
                        typeMeta?.supportsSchedule || current.product === "schedule";

                      return (
                        <Box
                          key={rule.id}
                          sx={{
                            p: 2,
                            borderRadius: "md",
                            border: "1px solid",
                            borderColor: current.enabled ? "divider" : "rgba(255,255,255,0.06)",
                            bgcolor: "background.level1",
                            opacity: enabledInSuite ? 1 : 0.6,
                          }}
                        >
                          <Stack spacing={1.5}>
                            <Stack
                              direction="row"
                              justifyContent="space-between"
                              alignItems="center"
                              flexWrap="wrap"
                              gap={1}
                            >
                              <Box>
                                <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
                                  <Typography level="title-sm">{current.name}</Typography>
                                  <Chip size="sm" variant="outlined" color="neutral">
                                    <code>{current.triggerType}</code>
                                  </Chip>
                                  {current.scheduleCron && (
                                    <Chip size="sm" variant="soft" color="primary">
                                      cron: <code>{current.scheduleCron}</code>
                                    </Chip>
                                  )}
                                  {rule.lastTriggeredAt && (
                                    <Typography level="body-xs" textColor="text.tertiary">
                                      Last fired: {new Date(rule.lastTriggeredAt).toLocaleString()}
                                    </Typography>
                                  )}
                                </Stack>
                                {current.description && (
                                  <Typography level="body-xs" textColor="text.tertiary" sx={{ mt: 0.25 }}>
                                    {current.description}
                                  </Typography>
                                )}
                              </Box>
                              <Stack direction="row" spacing={1} alignItems="center">
                                <Button
                                  size="sm"
                                  variant="outlined"
                                  color="neutral"
                                  startDecorator={<IoPlayOutline />}
                                  loading={fireEvent.isPending}
                                  disabled={!enabledInSuite}
                                  onClick={() => handleTestTrigger(rule)}
                                >
                                  Test Trigger
                                </Button>
                                <Switch
                                  checked={current.enabled}
                                  disabled={!enabledInSuite || updateTrigger.isPending}
                                  onChange={(e) => handleToggleEnabled(rule, e.target.checked)}
                                />
                                <IconButton
                                  size="sm"
                                  variant="plain"
                                  color="danger"
                                  aria-label={`Delete ${current.name}`}
                                  disabled={deleteTrigger.isPending}
                                  onClick={() => handleDelete(rule)}
                                >
                                  <IoTrashOutline />
                                </IconButton>
                              </Stack>
                            </Stack>

                            <Grid container spacing={1.5}>
                              {showSchedule && (
                                <Grid xs={12} sm={4}>
                                  <FormControl size="sm">
                                    <FormLabel>UTC Cron Schedule</FormLabel>
                                    <Input
                                      placeholder="0 8 * * *"
                                      value={current.scheduleCron || ""}
                                      disabled={!enabledInSuite}
                                      onChange={(e) =>
                                        patchDraft(rule.id, { scheduleCron: e.target.value })
                                      }
                                    />
                                  </FormControl>
                                </Grid>
                              )}
                              {!showSchedule && (typeMeta?.supportsThreshold ?? true) && (
                                <Grid xs={12} sm={3}>
                                  <FormControl size="sm">
                                    <FormLabel>Threshold</FormLabel>
                                    <Input
                                      type="number"
                                      value={current.threshold}
                                      disabled={!enabledInSuite}
                                      onChange={(e) =>
                                        patchDraft(rule.id, { threshold: Number(e.target.value) })
                                      }
                                    />
                                  </FormControl>
                                </Grid>
                              )}
                              {!showSchedule && (typeMeta?.supportsWindow ?? true) && (
                                <Grid xs={12} sm={3}>
                                  <FormControl size="sm">
                                    <FormLabel>Window (sec)</FormLabel>
                                    <Input
                                      type="number"
                                      value={current.windowSeconds}
                                      disabled={!enabledInSuite}
                                      onChange={(e) =>
                                        patchDraft(rule.id, { windowSeconds: Number(e.target.value) })
                                      }
                                    />
                                  </FormControl>
                                </Grid>
                              )}
                              <Grid xs={12} sm={3}>
                                <FormControl size="sm">
                                  <FormLabel>Cooldown (min)</FormLabel>
                                  <Input
                                    type="number"
                                    value={current.cooldownMinutes}
                                    disabled={!enabledInSuite}
                                    onChange={(e) =>
                                      patchDraft(rule.id, { cooldownMinutes: Number(e.target.value) })
                                    }
                                  />
                                </FormControl>
                              </Grid>
                              <Grid xs={12} sm={3}>
                                <FormControl size="sm">
                                  <FormLabel>Service Filter (glob / CSV)</FormLabel>
                                  <Input
                                    placeholder="all services (*)"
                                    value={current.serviceFilter || ""}
                                    disabled={!enabledInSuite}
                                    onChange={(e) =>
                                      patchDraft(rule.id, { serviceFilter: e.target.value })
                                    }
                                  />
                                </FormControl>
                              </Grid>
                              <Grid xs={12} sm={3}>
                                <FormControl size="sm">
                                  <FormLabel>Autonomy Override</FormLabel>
                                  <Select
                                    value={current.remediationLevelOverride || ""}
                                    disabled={!enabledInSuite}
                                    onChange={(_, val) =>
                                      patchDraft(rule.id, {
                                        remediationLevelOverride: (val as AgentTriggerRule["remediationLevelOverride"]) || "",
                                      })
                                    }
                                  >
                                    <Option value="">Inherit Workspace Policy</Option>
                                    <Option value="ADVISORY">Advisory Only</Option>
                                    <Option value="APPROVAL_REQUIRED">Approval Required</Option>
                                    <Option value="AUTONOMOUS">Full Autonomy</Option>
                                  </Select>
                                </FormControl>
                              </Grid>
                              {showPattern && (
                                <Grid xs={12}>
                                  <FormControl size="sm">
                                    <FormLabel>
                                      {typeMeta?.patternLabel || "Regex / Query Pattern"}
                                    </FormLabel>
                                    <Input
                                      placeholder={typeMeta?.patternPlaceholder || ""}
                                      value={current.pattern || ""}
                                      disabled={!enabledInSuite}
                                      onChange={(e) =>
                                        patchDraft(rule.id, { pattern: e.target.value })
                                      }
                                    />
                                  </FormControl>
                                </Grid>
                              )}
                              <Grid xs={12}>
                                <FormControl size="sm">
                                  <FormLabel>Custom Agent Prompt Instructions (optional)</FormLabel>
                                  <Input
                                    placeholder="e.g. Focus on Postgres pool exhaustion and recent Flux rollouts..."
                                    value={current.customPrompt || ""}
                                    disabled={!enabledInSuite}
                                    onChange={(e) =>
                                      patchDraft(rule.id, { customPrompt: e.target.value })
                                    }
                                  />
                                </FormControl>
                              </Grid>
                            </Grid>

                            <Stack
                              direction="row"
                              justifyContent="space-between"
                              alignItems="center"
                              flexWrap="wrap"
                              gap={1}
                            >
                              <Stack direction="row" spacing={1} alignItems="center">
                                <Switch
                                  size="sm"
                                  checked={current.createIncident}
                                  disabled={!enabledInSuite}
                                  onChange={(e) =>
                                    patchDraft(rule.id, { createIncident: e.target.checked })
                                  }
                                />
                                <Typography level="body-xs" textColor="text.secondary">
                                  Also create a Monitoring Incident (routes through Email / Slack / Escalations)
                                </Typography>
                              </Stack>
                              {hasChanges && (
                                <Button
                                  size="sm"
                                  variant="solid"
                                  color="primary"
                                  startDecorator={<IoSaveOutline />}
                                  loading={updateTrigger.isPending}
                                  onClick={() => handleSave(rule)}
                                >
                                  Save Rule
                                </Button>
                              )}
                            </Stack>
                          </Stack>
                        </Box>
                      );
                    })}
                  </Stack>
                )}

                {/* Copyable Inbound Webhook Endpoints Guide */}
                {product === "webhook" && (
                  <Box
                    sx={{
                      p: 2,
                      borderRadius: "md",
                      bgcolor: "rgba(255, 255, 255, 0.02)",
                      border: "1px solid rgba(255, 255, 255, 0.08)",
                    }}
                  >
                    <Stack spacing={1.25}>
                      <Typography level="title-sm">
                        Inbound Webhook Endpoints (Team #{currentTeamId})
                      </Typography>
                      <Grid container spacing={1}>
                        {[
                          {
                            label: "GitHub (Push / Actions / Deployments)",
                            url: `https://api.opsway.eu/v1/webhooks/github/${currentTeamId}`,
                          },
                          {
                            label: "Sentry Issues & Metric Alerts",
                            url: `https://api.opsway.eu/v1/webhooks/sentry/${currentTeamId}`,
                          },
                          {
                            label: "Flux CD / ArgoCD / Grafana GitOps",
                            url: `https://api.opsway.eu/v1/webhooks/gitops/${currentTeamId}`,
                          },
                          {
                            label: "Prometheus Alertmanager",
                            url: `https://api.opsway.eu/v1/webhooks/prometheus/${currentTeamId}`,
                          },
                        ].map((ep) => (
                          <Grid key={ep.label} xs={12} md={6}>
                            <Stack
                              direction="row"
                              justifyContent="space-between"
                              alignItems="center"
                              sx={{
                                px: 1.5,
                                py: 1,
                                borderRadius: "sm",
                                bgcolor: "background.level1",
                                border: "1px solid rgba(255,255,255,0.06)",
                              }}
                            >
                              <Box sx={{ overflow: "hidden", mr: 1 }}>
                                <Typography level="body-xs" fontWeight={600}>
                                  {ep.label}
                                </Typography>
                                <Typography
                                  level="body-xs"
                                  textColor="text.tertiary"
                                  sx={{ fontFamily: "monospace", overflow: "hidden", textOverflow: "ellipsis" }}
                                >
                                  {ep.url}
                                </Typography>
                              </Box>
                              <IconButton
                                size="sm"
                                variant="plain"
                                onClick={() => copySnippet(ep.url, ep.label)}
                              >
                                <IoCopyOutline size={14} />
                              </IconButton>
                            </Stack>
                          </Grid>
                        ))}
                      </Grid>
                      <Box>
                        <Stack direction="row" justifyContent="space-between" alignItems="center" mb={0.5}>
                          <Typography level="body-xs" textColor="text.secondary">
                            Custom Event API (accepts Scoped Team API Keys from Settings → API Keys):
                          </Typography>
                          <Button
                            size="sm"
                            variant="plain"
                            startDecorator={<IoCopyOutline size={14} />}
                            onClick={() => copySnippet(apiEventCurl, "cURL command")}
                          >
                            Copy cURL
                          </Button>
                        </Stack>
                        <Box
                          component="pre"
                          sx={{
                            m: 0,
                            p: 1.5,
                            borderRadius: "sm",
                            bgcolor: "background.body",
                            fontSize: "11px",
                            fontFamily: "monospace",
                            overflowX: "auto",
                            border: "1px solid rgba(255,255,255,0.06)",
                          }}
                        >
                          {apiEventCurl}
                        </Box>
                      </Box>
                    </Stack>
                  </Box>
                )}
              </Stack>
            </CardContent>
          </Card>
        );
      })}

      {/* Create Trigger Rule Modal */}
      <Modal open={createOpen} onClose={() => setCreateOpen(false)}>
        <ModalDialog sx={{ width: 620, maxWidth: "95vw", maxHeight: "90vh", overflowY: "auto" }}>
          <DialogTitle>Create Autonomous Agent Trigger Rule</DialogTitle>
          <DialogContent>
            <Stack spacing={2} sx={{ mt: 1 }}>
              <Grid container spacing={1.5}>
                <Grid xs={12} sm={5}>
                  <FormControl size="sm">
                    <FormLabel>Source Product / Domain</FormLabel>
                    <Select
                      value={newProduct}
                      disabled={productFilter?.length === 1}
                      onChange={(_, val) => {
                        if (!val) return;
                        const p = val as AgentTriggerProduct;
                        const first = catalog.find((c) => c.product === p);
                        if (first) applyCatalogDefaults(first);
                        else setNewProduct(p);
                      }}
                    >
                      {productOrder.map((p) => (
                        <Option key={p} value={p}>
                          {PRODUCT_META[p].label}
                        </Option>
                      ))}
                    </Select>
                  </FormControl>
                </Grid>
                <Grid xs={12} sm={7}>
                  <FormControl size="sm">
                    <FormLabel>Trigger Event Type</FormLabel>
                    <Select
                      value={newTriggerType}
                      onChange={(_, val) => {
                        if (!val) return;
                        const found = catalogByType[val as string];
                        if (found) applyCatalogDefaults(found);
                        else setNewTriggerType(val as string);
                      }}
                    >
                      {modalProductTypes.map((t) => (
                        <Option key={t.triggerType} value={t.triggerType}>
                          {t.name} ({t.triggerType})
                        </Option>
                      ))}
                    </Select>
                  </FormControl>
                </Grid>
              </Grid>

              <FormControl size="sm" required>
                <FormLabel>Rule Name</FormLabel>
                <Input
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. Nightly Backup Heartbeat Triage"
                />
              </FormControl>

              <FormControl size="sm">
                <FormLabel>Description</FormLabel>
                <Input
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                />
              </FormControl>

              {newProduct === "schedule" && (
                <FormControl size="sm" required>
                  <FormLabel>UTC Cron Expression</FormLabel>
                  <Input
                    value={newScheduleCron}
                    onChange={(e) => setNewScheduleCron(e.target.value)}
                    placeholder="0 8 * * *"
                  />
                  <Stack direction="row" spacing={0.75} sx={{ mt: 0.75 }} flexWrap="wrap" useFlexGap>
                    {CRON_PRESETS.map((preset) => (
                      <Chip
                        key={preset.value}
                        size="sm"
                        variant={newScheduleCron === preset.value ? "solid" : "outlined"}
                        color="primary"
                        onClick={() => setNewScheduleCron(preset.value)}
                        sx={{ cursor: "pointer" }}
                      >
                        {preset.label} (<code>{preset.value}</code>)
                      </Chip>
                    ))}
                  </Stack>
                </FormControl>
              )}

              {(selectedCreateMeta?.supportsPattern ||
                newTriggerType === "logs.pattern_match" ||
                newTriggerType === "logs.saved_query_threshold") && (
                <FormControl size="sm">
                  <FormLabel>
                    {selectedCreateMeta?.patternLabel || "Regex / Search Query Pattern"}
                  </FormLabel>
                  <Input
                    value={newPattern}
                    onChange={(e) => setNewPattern(e.target.value)}
                    placeholder={selectedCreateMeta?.patternPlaceholder || ""}
                  />
                </FormControl>
              )}

              <Grid container spacing={1.5}>
                {newProduct !== "schedule" && (selectedCreateMeta?.supportsThreshold ?? true) && (
                  <Grid xs={6} sm={4}>
                    <FormControl size="sm">
                      <FormLabel>Threshold</FormLabel>
                      <Input
                        type="number"
                        value={newThreshold}
                        onChange={(e) => setNewThreshold(Number(e.target.value))}
                      />
                    </FormControl>
                  </Grid>
                )}
                {newProduct !== "schedule" && (selectedCreateMeta?.supportsWindow ?? true) && (
                  <Grid xs={6} sm={4}>
                    <FormControl size="sm">
                      <FormLabel>Window (sec)</FormLabel>
                      <Input
                        type="number"
                        value={newWindowSeconds}
                        onChange={(e) => setNewWindowSeconds(Number(e.target.value))}
                      />
                    </FormControl>
                  </Grid>
                )}
                <Grid xs={6} sm={4}>
                  <FormControl size="sm">
                    <FormLabel>Cooldown (min)</FormLabel>
                    <Input
                      type="number"
                      value={newCooldownMinutes}
                      onChange={(e) => setNewCooldownMinutes(Number(e.target.value))}
                    />
                  </FormControl>
                </Grid>
                <Grid xs={12} sm={6}>
                  <FormControl size="sm">
                    <FormLabel>Service / Repo Filter (optional)</FormLabel>
                    <Input
                      value={newServiceFilter}
                      onChange={(e) => setNewServiceFilter(e.target.value)}
                      placeholder="e.g. checkout-*, payments-api"
                    />
                  </FormControl>
                </Grid>
                <Grid xs={12} sm={6}>
                  <FormControl size="sm">
                    <FormLabel>Remediation Autonomy Override</FormLabel>
                    <Select
                      value={newAutonomy}
                      onChange={(_, val) => setNewAutonomy((val as typeof newAutonomy) || "")}
                    >
                      <Option value="">Inherit Workspace Policy</Option>
                      <Option value="ADVISORY">Advisory Only</Option>
                      <Option value="APPROVAL_REQUIRED">Approval Required</Option>
                      <Option value="AUTONOMOUS">Full Autonomy</Option>
                    </Select>
                  </FormControl>
                </Grid>
              </Grid>

              <FormControl size="sm">
                <FormLabel>Custom Agent Prompt Instructions (Optional)</FormLabel>
                <Textarea
                  minRows={2}
                  value={newCustomPrompt}
                  onChange={(e) => setNewCustomPrompt(e.target.value)}
                  placeholder="Provide specific focus instructions, runbook steps, or dependencies to check when this trigger fires..."
                />
                <FormHelperText>
                  Injected as operator guidance into the Autonomous Agent&apos;s ReAct loop.
                </FormHelperText>
              </FormControl>

              <Stack direction="row" spacing={3} flexWrap="wrap">
                <Stack direction="row" spacing={1} alignItems="center">
                  <Switch
                    size="sm"
                    checked={newEnabled}
                    onChange={(e) => setNewEnabled(e.target.checked)}
                  />
                  <Typography level="body-xs">Enable immediately</Typography>
                </Stack>
                <Stack direction="row" spacing={1} alignItems="center">
                  <Switch
                    size="sm"
                    checked={newCreateIncident}
                    onChange={(e) => setNewCreateIncident(e.target.checked)}
                  />
                  <Typography level="body-xs">Also open a Monitoring Incident</Typography>
                </Stack>
              </Stack>

              <Stack direction="row" spacing={1.5} justifyContent="flex-end" sx={{ pt: 1 }}>
                <Button variant="outlined" color="neutral" onClick={() => setCreateOpen(false)}>
                  Cancel
                </Button>
                <Button
                  variant="solid"
                  loading={createTrigger.isPending}
                  onClick={handleCreateSubmit}
                  sx={{ bgcolor: "#A871B7", "&:hover": { bgcolor: "#8f579d" } }}
                >
                  Create Trigger Rule
                </Button>
              </Stack>
            </Stack>
          </DialogContent>
        </ModalDialog>
      </Modal>
    </Stack>
  );
};

export default AgentTriggersPanel;
