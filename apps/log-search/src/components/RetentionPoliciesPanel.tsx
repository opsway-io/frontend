"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  getHubProductSessionToken,
  OPSWAY_API_URL,
  resolveLogSearchDataPlane,
  resolveOpswaySession,
} from "../lib/opswayApi";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "";

export interface LogSettingsPayload {
  tier: "FREE" | "PRO" | "SCALE" | "ENTERPRISE";
  retentionDays: number;
  maxRetentionDays: number;
  coldRetentionDays: number;
  redactPii: boolean;
  redactCustomPatterns: string[];
  dropDebug: boolean;
  dropHealthchecks: boolean;
}

interface ColdStorageArchive {
  date: string;
  bytes: number;
  events: number;
  updatedAt?: string;
}

interface LogTriggerRule {
  id: number;
  teamId: number;
  product: "log_search" | string;
  triggerType: string;
  name: string;
  description?: string;
  enabled: boolean;
  serviceFilter?: string;
  threshold: number;
  windowSeconds: number;
  pattern?: string;
  customPrompt?: string;
  cooldownMinutes: number;
  createIncident: boolean;
}

type LogTriggerType =
  | "logs.error_count_threshold"
  | "logs.error_rate_spike"
  | "logs.pattern_match"
  | "logs.saved_query_threshold"
  | "logs.volume_spike";

const LOG_TRIGGER_LABELS: Record<string, string> = {
  "logs.error_count_threshold": "Error Count Spike",
  "logs.error_rate_spike": "Error Rate Surge (%)",
  "logs.pattern_match": "Critical Regex Pattern",
  "logs.saved_query_threshold": "Saved Query Threshold",
  "logs.volume_spike": "Log Volume Surge",
};

interface RetentionPoliciesPanelProps {
  getAccessToken?: () => Promise<string>;
  onOpenBilling?: () => void;
}

const RETENTION_PRESETS = [1, 3, 7, 14, 30, 60, 90, 180, 365];

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return "0 B";
  const gb = bytes / (1024 * 1024 * 1024);
  if (gb >= 1) return `${gb.toFixed(2)} GB`;
  const mb = bytes / (1024 * 1024);
  if (mb >= 1) return `${mb.toFixed(1)} MB`;
  const kb = bytes / 1024;
  if (kb >= 1) return `${kb.toFixed(1)} KB`;
  return `${bytes} B`;
}

export function RetentionPoliciesPanel({
  getAccessToken,
  onOpenBilling,
}: RetentionPoliciesPanelProps) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [upgradePrompt, setUpgradePrompt] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [teamId, setTeamId] = useState<number | null>(null);
  const [myRole, setMyRole] = useState<string>("MEMBER");
  const [settings, setSettings] = useState<LogSettingsPayload | null>(null);

  // Editable form state
  const [retentionDays, setRetentionDays] = useState<number>(7);
  const [coldRetentionDays, setColdRetentionDays] = useState<number>(14);
  const [dropDebug, setDropDebug] = useState<boolean>(false);
  const [dropHealthchecks, setDropHealthchecks] = useState<boolean>(false);
  const [redactPii, setRedactPii] = useState<boolean>(true);
  const [customPatterns, setCustomPatterns] = useState<string[]>([]);
  const [newPatternInput, setNewPatternInput] = useState<string>("");

  // Cold storage spillover archives
  const [archives, setArchives] = useState<ColdStorageArchive[]>([]);
  const [busyArchiveDate, setBusyArchiveDate] = useState<string | null>(null);

  // Log trigger rules
  const [triggers, setTriggers] = useState<LogTriggerRule[]>([]);
  const [newRuleName, setNewRuleName] = useState("");
  const [newRuleType, setNewRuleType] = useState<LogTriggerType>(
    "logs.error_count_threshold",
  );
  const [newRuleService, setNewRuleService] = useState("");
  const [newRulePattern, setNewRulePattern] = useState("");
  const [newRulePrompt, setNewRulePrompt] = useState("");
  const [newRuleThreshold, setNewRuleThreshold] = useState(25);
  const [newRuleWindowSec, setNewRuleWindowSec] = useState(300);
  const [newRuleCooldownMin, setNewRuleCooldownMin] = useState(15);
  const [newRuleCreateIncident, setNewRuleCreateIncident] = useState(false);
  const [testingRuleId, setTestingRuleId] = useState<number | null>(null);

  const canManage = myRole === "OWNER" || myRole === "ADMIN";
  const coldApiBaseRef = useRef<string>(API_BASE);
  const coldIsByocRef = useRef<boolean>(false);

  const resolveToken = useCallback(async () => {
    if (getAccessToken) {
      return getAccessToken();
    }
    if (typeof window !== "undefined") {
      const stored = window.localStorage.getItem("opsway_access_token");
      if (stored) return stored;
    }
    const hubToken = await getHubProductSessionToken();
    return hubToken || "";
  }, [getAccessToken]);

  const fetchAllData = useCallback(async () => {
    const session = await resolveOpswaySession();
    if (!session.authenticated || !session.teamId) {
      return {
        authenticated: false as const,
        error:
          session.error ||
          "Sign in to your Opsway account to manage Log Search retention and ingestion policies.",
      };
    }
    const activeTeamId = session.teamId;
    const role = (session.team?.role || "MEMBER").toUpperCase();

    const [token, dp] = await Promise.all([
      resolveToken(),
      resolveLogSearchDataPlane(activeTeamId),
    ]);
    const coldBase = dp.mode === "byoc_tunnel" && dp.apiBase ? dp.apiBase : API_BASE;
    const coldByoc = dp.mode === "byoc_tunnel" && Boolean(dp.apiBase);
    coldApiBaseRef.current = coldBase;
    coldIsByocRef.current = coldByoc;

    const [settingsRes, coldRes, triggersRes] = await Promise.all([
      fetch(`${OPSWAY_API_URL}/v1/teams/${activeTeamId}/log-settings`, {
        credentials: "include",
      }),
      fetch(`${coldBase}/v1/cold-storage`, {
        credentials: coldByoc ? "include" : undefined,
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      }).catch(() => null),
      fetch(`${OPSWAY_API_URL}/v1/teams/${activeTeamId}/agent-triggers`, {
        credentials: "include",
      }).catch(() => null),
    ]);

    const parsedSettings = settingsRes.ok
      ? ((await settingsRes.json()) as LogSettingsPayload)
      : null;

    let parsedArchives: ColdStorageArchive[] = [];
    if (coldRes && coldRes.ok) {
      const cJson = await coldRes.json();
      parsedArchives = Array.isArray(cJson?.archives) ? cJson.archives : [];
    }

    let parsedTriggers: LogTriggerRule[] = [];
    if (triggersRes && triggersRes.ok) {
      const tJson = await triggersRes.json();
      const allTriggers: LogTriggerRule[] = Array.isArray(tJson?.triggers)
        ? tJson.triggers
        : [];
      parsedTriggers = allTriggers.filter((r) => r.product === "log_search");
    }

    return {
      authenticated: true as const,
      teamId: activeTeamId,
      role,
      settings: parsedSettings,
      archives: parsedArchives,
      triggers: parsedTriggers,
    };
  }, [resolveToken]);

  const applyFetchedData = useCallback(
    (res: Awaited<ReturnType<typeof fetchAllData>>) => {
      if (!res.authenticated) {
        setTeamId(null);
        setError(res.error);
        return;
      }
      setError(null);
      setTeamId(res.teamId);
      setMyRole(res.role);
      if (res.settings) {
        setSettings(res.settings);
        setRetentionDays(res.settings.retentionDays || 7);
        setColdRetentionDays(res.settings.coldRetentionDays || 14);
        setDropDebug(Boolean(res.settings.dropDebug));
        setDropHealthchecks(Boolean(res.settings.dropHealthchecks));
        setRedactPii(res.settings.redactPii !== false);
        setCustomPatterns(
          Array.isArray(res.settings.redactCustomPatterns)
            ? res.settings.redactCustomPatterns
            : [],
        );
      }
      setArchives(res.archives);
      setTriggers(res.triggers);
    },
    [],
  );

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    setUpgradePrompt(null);
    try {
      applyFetchedData(await fetchAllData());
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to load Log Search retention & policies.",
      );
    } finally {
      setLoading(false);
    }
  }, [applyFetchedData, fetchAllData]);

  useEffect(() => {
    let cancelled = false;
    fetchAllData()
      .then((res) => {
        if (!cancelled) applyFetchedData(res);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Failed to load Log Search retention & policies.",
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    if (typeof window === "undefined") {
      return () => {
        cancelled = true;
      };
    }
    const onTeamChange = () => {
      void loadAll();
    };
    window.addEventListener("opsway-team-changed", onTeamChange);
    return () => {
      cancelled = true;
      window.removeEventListener("opsway-team-changed", onTeamChange);
    };
  }, [applyFetchedData, fetchAllData, loadAll]);

  const handleSaveSettings = async (
    override?: Partial<LogSettingsPayload>,
    successMsg = "Log Search retention & ingestion policies saved.",
  ) => {
    if (!teamId || !canManage) return;
    setSaving(true);
    setNotice(null);
    setError(null);
    setUpgradePrompt(null);
    try {
      const payload = {
        retentionDays: override?.retentionDays ?? retentionDays,
        coldRetentionDays: override?.coldRetentionDays ?? coldRetentionDays,
        dropDebug: override?.dropDebug ?? dropDebug,
        dropHealthchecks: override?.dropHealthchecks ?? dropHealthchecks,
        redactPii: override?.redactPii ?? redactPii,
        redactCustomPatterns: override?.redactCustomPatterns ?? customPatterns,
      };
      const res = await fetch(
        `${OPSWAY_API_URL}/v1/teams/${teamId}/log-settings`,
        {
          method: "PUT",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      if (res.status === 402) {
        const errBody = await res.json().catch(() => ({}));
        setUpgradePrompt(
          errBody?.message ||
            "Extended log retention requires upgrading your Log Search plan.",
        );
        return;
      }
      if (!res.ok) {
        const msg = await res.text();
        throw new Error(msg || `Failed to save log settings (${res.status})`);
      }
      const updated = (await res.json()) as LogSettingsPayload;
      setSettings(updated);
      setRetentionDays(updated.retentionDays);
      setColdRetentionDays(updated.coldRetentionDays);
      setDropDebug(updated.dropDebug);
      setDropHealthchecks(updated.dropHealthchecks);
      setRedactPii(updated.redactPii);
      setCustomPatterns(updated.redactCustomPatterns || []);
      setNotice(successMsg);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to save log settings.",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleAddCustomPattern = () => {
    const trimmed = newPatternInput.trim();
    if (!trimmed) return;
    try {
      const compiled = new RegExp(trimmed);
      void compiled;
    } catch {
      setError(`Invalid regular expression: "${trimmed}"`);
      return;
    }
    if (customPatterns.includes(trimmed)) {
      setNewPatternInput("");
      return;
    }
    setError(null);
    setCustomPatterns((prev) => [...prev, trimmed]);
    setNewPatternInput("");
  };

  const handleRemoveCustomPattern = (pat: string) => {
    setCustomPatterns((prev) => prev.filter((p) => p !== pat));
  };

  const handleDownloadArchive = async (date: string) => {
    setBusyArchiveDate(date);
    setError(null);
    try {
      const token = await resolveToken();
      const res = await fetch(
        `${coldApiBaseRef.current}/v1/cold-storage/${encodeURIComponent(date)}`,
        {
          credentials: coldIsByocRef.current ? "include" : undefined,
          headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        },
      );
      if (!res.ok) {
        throw new Error(`Failed to download archive ${date} (${res.status})`);
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `opsway-cold-logs-${date}.jsonl`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to download archive.",
      );
    } finally {
      setBusyArchiveDate(null);
    }
  };

  const handleReplayArchive = async (date: string) => {
    setBusyArchiveDate(date);
    setError(null);
    setNotice(null);
    try {
      const token = await resolveToken();
      const res = await fetch(
        `${coldApiBaseRef.current}/v1/cold-storage/${encodeURIComponent(date)}/replay`,
        {
          method: "POST",
          credentials: coldIsByocRef.current ? "include" : undefined,
          headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        },
      );
      const data = await res.json().catch(() => ({}));
      if (res.status === 429) {
        setUpgradePrompt(
          data?.error ||
            "Your workspace is currently throttled due to quota limits. Upgrade or enable pay-as-you-go overages before replaying cold spillover archives.",
        );
        return;
      }
      if (!res.ok) {
        throw new Error(
          data?.error || `Failed to replay archive ${date} (${res.status})`,
        );
      }
      setNotice(
        `Replayed ${data?.replayed ?? 0} log events from ${date} back into hot search.`,
      );
      await loadAll();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to replay cold archive.",
      );
    } finally {
      setBusyArchiveDate(null);
    }
  };

  const handleCreateTrigger = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!teamId || !canManage || !newRuleName.trim()) return;
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(
        `${OPSWAY_API_URL}/v1/teams/${teamId}/agent-triggers`,
        {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            product: "log_search",
            triggerType: newRuleType,
            name: newRuleName.trim(),
            enabled: true,
            serviceFilter: newRuleService.trim() || undefined,
            pattern: newRulePattern.trim() || undefined,
            customPrompt: newRulePrompt.trim() || undefined,
            threshold: Number(newRuleThreshold) || 10,
            windowSeconds: Number(newRuleWindowSec) || 300,
            cooldownMinutes: Number(newRuleCooldownMin) || 15,
            createIncident: newRuleCreateIncident,
          }),
        },
      );
      if (res.status === 402) {
        const errBody = await res.json().catch(() => ({}));
        setUpgradePrompt(
          errBody?.message ||
            "Active trigger rule limit reached for your plan.",
        );
        return;
      }
      if (!res.ok) {
        const txt = await res.text();
        throw new Error(txt || `Failed to create log trigger (${res.status})`);
      }
      setNewRuleName("");
      setNewRulePattern("");
      setNewRulePrompt("");
      setNewRuleService("");
      setNotice("Log alert & investigation trigger rule created.");
      await loadAll();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to create trigger rule.",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleToggleTrigger = async (rule: LogTriggerRule) => {
    if (!teamId || !canManage) return;
    setSaving(true);
    try {
      const res = await fetch(
        `${OPSWAY_API_URL}/v1/teams/${teamId}/agent-triggers/${rule.id}`,
        {
          method: "PUT",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...rule, enabled: !rule.enabled }),
        },
      );
      if (res.ok) {
        await loadAll();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleTestTrigger = async (rule: LogTriggerRule) => {
    if (!teamId) return;
    setTestingRuleId(rule.id);
    setError(null);
    setNotice(null);
    try {
      const targetSvc = rule.serviceFilter?.trim() || "all-services";
      const res = await fetch(
        `${OPSWAY_API_URL}/v1/teams/${teamId}/agent-events`,
        {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            product: "log_search",
            triggerType: rule.triggerType,
            triggerRuleId: rule.id,
            triggerSource: "MANUAL_UI",
            serviceName: targetSvc,
            title: `Test Log Trigger: ${rule.name}`,
            summary: `Manual test fired for Log Search rule "${rule.name}" (${rule.triggerType}) on service "${targetSvc}".`,
            createIncident: rule.createIncident,
            force: true,
          }),
        },
      );
      if (!res.ok) {
        const txt = await res.text();
        throw new Error(txt || `Failed to test trigger (${res.status})`);
      }
      const inv = await res.json().catch(() => ({}));
      setNotice(
        `Launched Autonomous Agent investigation ${inv?.uuid || ""} for "${targetSvc}". View live progress on Opsway Hub → Autonomous Agents.`,
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to fire test trigger.",
      );
    } finally {
      setTestingRuleId(null);
    }
  };

  const handleDeleteTrigger = async (ruleId: number) => {
    if (!teamId || !canManage) return;
    setSaving(true);
    try {
      const res = await fetch(
        `${OPSWAY_API_URL}/v1/teams/${teamId}/agent-triggers/${ruleId}`,
        {
          method: "DELETE",
          credentials: "include",
        },
      );
      if (res.ok) {
        setNotice("Log trigger rule deleted.");
        await loadAll();
      }
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="p-6 text-sm text-[#a3aab7]">
        Loading Log Search retention &amp; ingestion policies…
      </div>
    );
  }

  if (error && !teamId) {
    return (
      <div className="p-6 rounded-xl bg-[#1d2128] border border-white/[0.08] flex flex-col gap-3">
        <div className="text-sm text-[#fca5a5]">{error}</div>
        <a
          href="https://my.opsway.eu/login"
          className="self-start px-3 py-1.5 rounded-lg bg-[#5185a5] text-white text-xs font-semibold no-underline"
        >
          Sign in on Opsway Hub
        </a>
      </div>
    );
  }

  const maxRetention = settings?.maxRetentionDays || 7;
  const tierLabel = settings?.tier || "FREE";

  return (
    <div className="flex flex-col gap-5">
      <div>
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="m-0 text-2xl font-semibold text-[#e7e9ee]">
            Retention &amp; Ingestion Policies
          </h1>
          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#5185a5]/20 text-[#adc9dc] border border-[#5185a5]/35">
            {tierLabel} Plan · Up to {maxRetention}d Hot Retention
          </span>
        </div>
        <p className="mt-1 mb-0 text-sm text-[#a3aab7]">
          Configure custom hot &amp; cold log retention windows, ingestion drop
          filters, PII redaction, cold spillover replay, and log-based alert
          triggers.
        </p>
      </div>

      {!canManage && (
        <div className="px-4 py-2.5 rounded-lg bg-white/[0.05] border border-white/10 text-[#a3aab7] text-xs">
          Only workspace admins and owners can modify retention and ingestion
          policies.
        </div>
      )}

      {notice && (
        <div className="px-4 py-2.5 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs">
          {notice}
        </div>
      )}

      {error && (
        <div className="px-4 py-2.5 rounded-lg bg-red-500/15 border border-red-500/30 text-red-300 text-xs">
          {error}
        </div>
      )}

      {upgradePrompt && (
        <div className="px-4 py-3 rounded-xl bg-amber-500/15 border border-amber-500/35 text-amber-200 text-xs flex flex-wrap items-center justify-between gap-3">
          <span>{upgradePrompt}</span>
          {onOpenBilling ? (
            <button
              type="button"
              onClick={onOpenBilling}
              className="px-3 py-1.5 rounded-lg bg-[#f4ac45] text-[#14171c] text-xs font-semibold cursor-pointer"
            >
              Upgrade Plan in Usage &amp; Billing
            </button>
          ) : (
            <a
              href="/billing"
              className="px-3 py-1.5 rounded-lg bg-[#f4ac45] text-[#14171c] text-xs font-semibold no-underline"
            >
              Upgrade Plan in Usage &amp; Billing
            </a>
          )}
        </div>
      )}

      {/* Card 1: Custom Hot & Cold Log Retention */}
      <div className="rounded-xl bg-[#1d2128] border border-white/[0.09] p-5 flex flex-col gap-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="text-sm font-semibold text-[#e7e9ee]">
              Custom Log Retention Window
            </div>
            <div className="text-xs text-[#7c8494] mt-0.5">
              Logs older than your hot retention window are automatically reaped
              hourly from Milvus and excluded from search, Loki, and MCP queries.
              Plan ceilings: Free up to 7d · Pro up to 30d · Enterprise up to
              365d.
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {RETENTION_PRESETS.map((days) => {
            const locked = days > maxRetention;
            const selected = retentionDays === days;
            return (
              <button
                key={days}
                type="button"
                disabled={!canManage}
                onClick={() => {
                  if (locked) {
                    setUpgradePrompt(
                      `${days}-day hot retention exceeds your ${tierLabel} plan ceiling (${maxRetention} days). Upgrade to Pro (up to 30d) or Enterprise (up to 365d).`,
                    );
                    return;
                  }
                  setUpgradePrompt(null);
                  setRetentionDays(days);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer disabled:opacity-50 ${
                  selected
                    ? "bg-[#5185a5] border-[#5185a5] text-white"
                    : locked
                      ? "bg-[#14171c] border-white/[0.06] text-[#7c8494] hover:border-amber-500/40"
                      : "bg-[#161920] border-white/10 text-[#e7e9ee] hover:bg-white/[0.06]"
                }`}
              >
                {days}d {locked ? "🔒" : ""}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1 max-w-2xl">
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="custom-hot-retention-days"
              className="text-xs font-medium text-[#e7e9ee]"
            >
              Custom Hot Retention (days, max {maxRetention}d)
            </label>
            <input
              id="custom-hot-retention-days"
              type="number"
              min={1}
              max={maxRetention}
              disabled={!canManage}
              value={retentionDays}
              onChange={(e) =>
                setRetentionDays(Math.max(1, Number(e.target.value) || 1))
              }
              className="bg-[#161920] border border-white/10 rounded-lg px-3 py-2 text-xs text-[#e7e9ee] outline-none disabled:opacity-60"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="custom-cold-retention-days"
              className="text-xs font-medium text-[#e7e9ee]"
            >
              Cold Spillover Archive Retention (days)
            </label>
            <input
              id="custom-cold-retention-days"
              type="number"
              min={1}
              max={365}
              disabled={!canManage}
              value={coldRetentionDays}
              onChange={(e) =>
                setColdRetentionDays(
                  Math.max(1, Math.min(365, Number(e.target.value) || 14)),
                )
              }
              className="bg-[#161920] border border-white/10 rounded-lg px-3 py-2 text-xs text-[#e7e9ee] outline-none disabled:opacity-60"
            />
          </div>
        </div>

        {canManage && (
          <div className="flex justify-end">
            <button
              type="button"
              disabled={saving}
              onClick={() =>
                handleSaveSettings(
                  undefined,
                  `Log retention updated to ${retentionDays}d hot / ${coldRetentionDays}d cold.`,
                )
              }
              className="px-4 py-1.5 rounded-lg bg-[#5185a5] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
            >
              {saving ? "Saving…" : "Save Retention Window"}
            </button>
          </div>
        )}
      </div>

      {/* Grid: Card 2 (Ingestion Drop Filters) & Card 3 (PII & Secret Redaction) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-xl bg-[#1d2128] border border-white/[0.09] p-5 flex flex-col justify-between gap-4">
          <div className="flex flex-col gap-3">
            <div>
              <div className="text-sm font-semibold text-[#e7e9ee]">
                Ingestion Drop Filters (Quota Savers)
              </div>
              <div className="text-xs text-[#7c8494] mt-0.5">
                Discard noisy low-value logs at the edge before they count
                against your monthly ingestion quota.
              </div>
            </div>

            <div className="flex items-start gap-2.5 text-xs text-[#e7e9ee] pt-1">
              <input
                id="policy-drop-debug"
                type="checkbox"
                checked={dropDebug}
                disabled={!canManage}
                onChange={(e) => setDropDebug(e.target.checked)}
                className="mt-0.5 accent-[#5185a5] cursor-pointer"
              />
              <div className="flex flex-col">
                <label
                  htmlFor="policy-drop-debug"
                  className="font-medium cursor-pointer"
                >
                  Drop DEBUG &amp; TRACE logs
                </label>
                <span className="text-[#7c8494] text-[11px]">
                  Drops events with severity DEBUG or TRACE across HTTP JSON and
                  OTLP ingestion.
                </span>
              </div>
            </div>

            <div className="flex items-start gap-2.5 text-xs text-[#e7e9ee]">
              <input
                id="policy-drop-healthchecks"
                type="checkbox"
                checked={dropHealthchecks}
                disabled={!canManage}
                onChange={(e) => setDropHealthchecks(e.target.checked)}
                className="mt-0.5 accent-[#5185a5] cursor-pointer"
              />
              <div className="flex flex-col">
                <label
                  htmlFor="policy-drop-healthchecks"
                  className="font-medium cursor-pointer"
                >
                  Drop healthcheck &amp; readiness probe noise
                </label>
                <span className="text-[#7c8494] text-[11px]">
                  Drops /health, /healthz, /readyz, /livez, and kube-probe
                  successful access logs while preserving ERRORs.
                </span>
              </div>
            </div>
          </div>

          {canManage && (
            <div className="flex justify-end pt-2">
              <button
                type="button"
                disabled={saving}
                onClick={() =>
                  handleSaveSettings(undefined, "Ingestion drop filters saved.")
                }
                className="px-3.5 py-1.5 rounded-lg bg-[#5185a5] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                {saving ? "Saving…" : "Save Drop Filters"}
              </button>
            </div>
          )}
        </div>

        <div className="rounded-xl bg-[#1d2128] border border-white/[0.09] p-5 flex flex-col justify-between gap-4">
          <div className="flex flex-col gap-3">
            <div>
              <div className="text-sm font-semibold text-[#e7e9ee]">
                PII &amp; Secret Redaction
              </div>
              <div className="text-xs text-[#7c8494] mt-0.5">
                Scrub sensitive credentials and personal data before log
                messages are embedded and stored in Milvus.
              </div>
            </div>

            <div className="flex items-start gap-2.5 text-xs text-[#e7e9ee] pt-1">
              <input
                id="policy-redact-pii"
                type="checkbox"
                checked={redactPii}
                disabled={!canManage}
                onChange={(e) => setRedactPii(e.target.checked)}
                className="mt-0.5 accent-[#5185a5] cursor-pointer"
              />
              <div className="flex flex-col">
                <label
                  htmlFor="policy-redact-pii"
                  className="font-medium cursor-pointer"
                >
                  Enable built-in PII &amp; credential scrubbing
                </label>
                <span className="text-[#7c8494] text-[11px]">
                  Automatically masks emails, credit cards, SSNs, Bearer JWTs,
                  and opsway_ API keys while preserving 16-digit trace/order
                  IDs.
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-1.5 pt-1">
              <span className="text-xs font-medium text-[#e7e9ee]">
                Custom Redaction Regex Patterns
              </span>
              {canManage && (
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="e.g. sk_live_[0-9a-zA-Z]+"
                    value={newPatternInput}
                    onChange={(e) => setNewPatternInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddCustomPattern();
                      }
                    }}
                    className="flex-1 bg-[#161920] border border-white/10 rounded-lg px-3 py-1.5 text-xs font-mono text-[#e7e9ee] outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleAddCustomPattern}
                    className="px-3 py-1.5 rounded-lg border border-white/15 bg-[#161920] text-xs text-[#e7e9ee] hover:bg-white/[0.06] cursor-pointer"
                  >
                    Add
                  </button>
                </div>
              )}

              {customPatterns.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {customPatterns.map((pat) => (
                    <span
                      key={pat}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#14171c] border border-white/10 text-[11px] font-mono text-[#cbd5e1]"
                    >
                      {pat}
                      {canManage && (
                        <button
                          type="button"
                          onClick={() => handleRemoveCustomPattern(pat)}
                          className="text-[#fca5a5] hover:text-red-300 bg-transparent border-none cursor-pointer p-0 text-xs leading-none"
                          aria-label={`Remove pattern ${pat}`}
                        >
                          ×
                        </button>
                      )}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {canManage && (
            <div className="flex justify-end pt-2">
              <button
                type="button"
                disabled={saving}
                onClick={() =>
                  handleSaveSettings(
                    undefined,
                    "PII & custom redaction patterns saved.",
                  )
                }
                className="px-3.5 py-1.5 rounded-lg bg-[#5185a5] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                {saving ? "Saving…" : "Save Redaction Policy"}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Card 4: Cold Storage Spillover Archives */}
      <div className="rounded-xl bg-[#1d2128] border border-white/[0.09] p-5 flex flex-col gap-3">
        <div>
          <div className="text-sm font-semibold text-[#e7e9ee]">
            Cold Storage Spillover Archives
          </div>
          <div className="text-xs text-[#7c8494] mt-0.5">
            When your workspace enters quota throttling without overage billing,
            non-critical logs are safely written to NDJSON cold archives for{" "}
            {coldRetentionDays} days so you can download or replay them after
            upgrading.
          </div>
        </div>

        {archives.length === 0 ? (
          <div className="text-xs text-[#7c8494] py-3">
            No cold spillover archives present — all ingested logs are indexed
            live in hot storage.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-white/[0.08] text-[#7c8494]">
                  <th className="py-2.5 px-3 font-medium">Archive Date</th>
                  <th className="py-2.5 px-3 font-medium">Events</th>
                  <th className="py-2.5 px-3 font-medium">Size</th>
                  <th className="py-2.5 px-3 font-medium text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {archives.map((arc) => (
                  <tr
                    key={arc.date}
                    className="border-b border-white/[0.05] text-[#e7e9ee]"
                  >
                    <td className="py-2.5 px-3 font-mono">{arc.date}</td>
                    <td className="py-2.5 px-3 text-[#a3aab7]">
                      {(arc.events || 0).toLocaleString()}
                    </td>
                    <td className="py-2.5 px-3 text-[#a3aab7]">
                      {formatBytes(arc.bytes)}
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          disabled={busyArchiveDate === arc.date}
                          onClick={() => handleDownloadArchive(arc.date)}
                          className="px-2.5 py-1 rounded-md border border-white/15 bg-transparent text-xs text-[#e7e9ee] hover:bg-white/[0.06] cursor-pointer"
                        >
                          Download NDJSON
                        </button>
                        {canManage && (
                          <button
                            type="button"
                            disabled={busyArchiveDate === arc.date}
                            onClick={() => handleReplayArchive(arc.date)}
                            className="px-2.5 py-1 rounded-md bg-[#5185a5] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                          >
                            {busyArchiveDate === arc.date
                              ? "Replaying…"
                              : "Replay to Hot Search"}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Card 5: In-App Log Alert & AI Trigger Rules */}
      <div className="rounded-xl bg-[#1d2128] border border-white/[0.09] p-5 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-sm font-semibold text-[#e7e9ee]">
              Log Alert &amp; Autonomous Investigation Triggers
            </div>
            <div className="text-xs text-[#7c8494] mt-0.5">
              Open Opsway incidents and trigger root-cause investigations
              automatically when error spikes or fatal log patterns occur.
            </div>
          </div>
          <a
            href="https://agents.opsway.eu/?tab=triggers"
            className="text-xs text-[#6ba0c2] hover:underline no-underline"
          >
            All Cross-Product Triggers ↗
          </a>
        </div>

        {canManage && (
          <form
            onSubmit={handleCreateTrigger}
            className="grid grid-cols-1 md:grid-cols-6 gap-2.5 p-3.5 rounded-lg bg-[#161920] border border-white/[0.07]"
          >
            <input
              type="text"
              required
              placeholder="Rule name (e.g. Checkout 5xx Spike)"
              value={newRuleName}
              onChange={(e) => setNewRuleName(e.target.value)}
              className="md:col-span-2 bg-[#14171c] border border-white/10 rounded-lg px-3 py-1.5 text-xs text-[#e7e9ee] outline-none"
            />
            <select
              value={newRuleType}
              onChange={(e) => {
                const nextType = e.target.value as LogTriggerType;
                setNewRuleType(nextType);
                if (nextType === "logs.error_rate_spike") setNewRuleThreshold(5);
                else if (nextType === "logs.pattern_match") setNewRuleThreshold(1);
                else if (nextType === "logs.saved_query_threshold") setNewRuleThreshold(10);
                else if (nextType === "logs.volume_spike") setNewRuleThreshold(5000);
                else setNewRuleThreshold(25);
              }}
              className="bg-[#14171c] border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-[#e7e9ee] outline-none"
            >
              <option value="logs.error_count_threshold">Error Count Spike</option>
              <option value="logs.error_rate_spike">Error Rate Surge (%)</option>
              <option value="logs.pattern_match">Critical Regex Pattern</option>
              <option value="logs.saved_query_threshold">Saved Query Threshold</option>
              <option value="logs.volume_spike">Log Volume Surge</option>
            </select>
            <input
              type="text"
              placeholder="Service filter (optional, e.g. checkout-*)"
              value={newRuleService}
              onChange={(e) => setNewRuleService(e.target.value)}
              className="bg-[#14171c] border border-white/10 rounded-lg px-3 py-1.5 text-xs text-[#e7e9ee] outline-none"
            />
            <input
              type="text"
              placeholder={
                newRuleType === "logs.saved_query_threshold"
                  ? 'Log Search query (e.g. level=ERROR "timeout")'
                  : "Regex pattern (e.g. OOMKilled|panic:)"
              }
              value={newRulePattern}
              onChange={(e) => setNewRulePattern(e.target.value)}
              className="bg-[#14171c] border border-white/10 rounded-lg px-3 py-1.5 text-xs text-[#e7e9ee] outline-none"
            />
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={1}
                title="Threshold events"
                value={newRuleThreshold}
                onChange={(e) =>
                  setNewRuleThreshold(Math.max(1, Number(e.target.value) || 1))
                }
                className="w-20 bg-[#14171c] border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-[#e7e9ee] outline-none"
              />
              <button
                type="submit"
                disabled={saving}
                className="flex-1 px-3 py-1.5 rounded-lg bg-[#5185a5] text-white text-xs font-semibold cursor-pointer whitespace-nowrap disabled:opacity-50"
              >
                Add Rule
              </button>
            </div>
            <div className="md:col-span-6 flex flex-wrap items-center gap-4 text-[11px] text-[#a3aab7]">
              <label className="inline-flex items-center gap-1.5">
                Window (s):
                <input
                  type="number"
                  min={30}
                  value={newRuleWindowSec}
                  onChange={(e) =>
                    setNewRuleWindowSec(
                      Math.max(30, Number(e.target.value) || 300),
                    )
                  }
                  className="w-20 bg-[#14171c] border border-white/10 rounded px-2 py-0.5 text-xs text-[#e7e9ee]"
                />
              </label>
              <label className="inline-flex items-center gap-1.5">
                Cooldown (m):
                <input
                  type="number"
                  min={1}
                  value={newRuleCooldownMin}
                  onChange={(e) =>
                    setNewRuleCooldownMin(
                      Math.max(1, Number(e.target.value) || 30),
                    )
                  }
                  className="w-16 bg-[#14171c] border border-white/10 rounded px-2 py-0.5 text-xs text-[#e7e9ee]"
                />
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={newRuleCreateIncident}
                  onChange={(e) => setNewRuleCreateIncident(e.target.checked)}
                  className="accent-[#5185a5]"
                />
                Open incident &amp; notify workspace integrations
              </label>
              <input
                type="text"
                placeholder="Custom AI agent instructions (optional)"
                value={newRulePrompt}
                onChange={(e) => setNewRulePrompt(e.target.value)}
                className="flex-1 min-w-[220px] bg-[#14171c] border border-white/10 rounded px-2.5 py-1 text-xs text-[#e7e9ee] outline-none"
              />
            </div>
          </form>
        )}

        {triggers.length === 0 ? (
          <div className="text-xs text-[#7c8494] py-2">
            No log alert trigger rules configured yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-white/[0.08] text-[#7c8494]">
                  <th className="py-2.5 px-3 font-medium">Name</th>
                  <th className="py-2.5 px-3 font-medium">Type</th>
                  <th className="py-2.5 px-3 font-medium">Filter</th>
                  <th className="py-2.5 px-3 font-medium">Threshold</th>
                  <th className="py-2.5 px-3 font-medium">Status</th>
                  {canManage && (
                    <th className="py-2.5 px-3 font-medium text-right">
                      Action
                    </th>
                  )}
                </tr>
              </thead>
              <tbody>
                {triggers.map((r) => (
                  <tr
                    key={r.id}
                    className="border-b border-white/[0.05] text-[#e7e9ee]"
                  >
                    <td className="py-2.5 px-3 font-medium">{r.name}</td>
                    <td className="py-2.5 px-3 text-[#a3aab7]">
                      {LOG_TRIGGER_LABELS[r.triggerType] || r.triggerType}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[11px] text-[#a3aab7]">
                      {r.serviceFilter || "*"}
                      {r.pattern ? ` · "${r.pattern}"` : ""}
                    </td>
                    <td className="py-2.5 px-3 text-[#a3aab7]">
                      ≥ {r.threshold} in {r.windowSeconds}s
                    </td>
                    <td className="py-2.5 px-3">
                      <button
                        type="button"
                        disabled={!canManage || saving}
                        onClick={() => handleToggleTrigger(r)}
                        className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border cursor-pointer ${
                          r.enabled
                            ? "bg-emerald-500/15 border-emerald-500/30 text-emerald-300"
                            : "bg-white/[0.05] border-white/10 text-[#7c8494]"
                        }`}
                      >
                        {r.enabled ? "Enabled" : "Paused"}
                      </button>
                    </td>
                    {canManage && (
                      <td className="py-2.5 px-3 text-right" aria-label="Trigger rule actions">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={testingRuleId === r.id}
                            onClick={() => handleTestTrigger(r)}
                            className="px-2.5 py-1 rounded-md border border-[#a871b7]/40 text-[#d8b4e2] text-[11px] bg-transparent cursor-pointer hover:bg-[#a871b7]/15 disabled:opacity-50"
                          >
                            {testingRuleId === r.id ? "Running…" : "Test AI"}
                          </button>
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() => handleDeleteTrigger(r.id)}
                            className="px-2.5 py-1 rounded-md border border-red-500/30 text-red-300 text-[11px] bg-transparent cursor-pointer hover:bg-red-500/10"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
