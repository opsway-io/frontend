"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { OPSWAY_API_URL, resolveOpswaySession } from "../lib/opswayApi";

export type SettingsTabId = "general" | "integrations" | "api-keys";

interface SettingsPanelProps {
  activeTab: SettingsTabId;
  onSelectTab: (tab: SettingsTabId) => void;
}

interface TeamDetails {
  id: number;
  name: string;
  displayName?: string;
  avatarUrl?: string | null;
  weeklyReportEnabled?: boolean;
  slackWebhookUrl?: string | null;
  discordWebhookUrl?: string | null;
  telegramChatId?: string | null;
  datadogWebhookUrl?: string | null;
  newRelicWebhookUrl?: string | null;
  microsoftTeamsWebhookUrl?: string | null;
  webhookUrl?: string | null;
}

type IntegrationKey = Exclude<
  keyof TeamDetails,
  "id" | "name" | "displayName" | "avatarUrl" | "weeklyReportEnabled"
>;

interface IntegrationField {
  key: IntegrationKey;
  label: string;
  type: "url" | "text";
  placeholder: string;
  description: string;
}

const INTEGRATION_FIELDS: IntegrationField[] = [
  {
    key: "slackWebhookUrl",
    label: "Slack Webhook URL",
    type: "url",
    placeholder: "https://hooks.slack.com/services/…",
    description:
      "Incoming Slack Webhook URL to receive alerts across Monitoring, Log Search, and Autonomous Agents.",
  },
  {
    key: "discordWebhookUrl",
    label: "Discord Webhook URL",
    type: "url",
    placeholder: "https://discord.com/api/webhooks/…",
    description:
      "Incoming Discord Webhook URL to receive alerts across Monitoring, Log Search, and Autonomous Agents.",
  },
  {
    key: "telegramChatId",
    label: "Telegram Chat ID",
    type: "text",
    placeholder: "-1001234567890",
    description:
      "Telegram Chat ID to receive alerts across Monitoring, Log Search, and Autonomous Agents.",
  },
  {
    key: "datadogWebhookUrl",
    label: "Datadog Webhook URL",
    type: "url",
    placeholder: "https://…",
    description:
      "Incoming Datadog Webhook URL to receive alerts across Monitoring, Log Search, and Autonomous Agents.",
  },
  {
    key: "newRelicWebhookUrl",
    label: "New Relic Webhook URL",
    type: "url",
    placeholder: "https://…",
    description:
      "Incoming New Relic Webhook URL to receive alerts across Monitoring, Log Search, and Autonomous Agents.",
  },
  {
    key: "microsoftTeamsWebhookUrl",
    label: "Microsoft Teams Webhook URL",
    type: "url",
    placeholder: "https://…webhook.office.com/…",
    description:
      "Incoming Microsoft Teams Webhook URL to receive alerts across Monitoring, Log Search, and Autonomous Agents.",
  },
  {
    key: "webhookUrl",
    label: "Generic Webhook URL",
    type: "url",
    placeholder: "https://example.com/webhook",
    description:
      "Receive JSON webhook payloads for incidents, log triggers, and agent notifications.",
  },
];

interface ApiKeyItem {
  id: number;
  name: string;
  prefix?: string;
  scopes?: string[];
  expiresAt?: string | null;
  lastUsedAt?: string | null;
  createdAt?: string;
}

const AVAILABLE_SCOPES: { id: string; label: string }[] = [
  { id: "all", label: "All Access" },
  { id: "ingest", label: "Log Ingest" },
  { id: "read", label: "Log Query / Read" },
  { id: "mcp", label: "MCP Tools" },
  { id: "admin", label: "Admin" },
];

const SETTINGS_TABS: { id: SettingsTabId; label: string }[] = [
  { id: "general", label: "General" },
  { id: "integrations", label: "Integrations" },
  { id: "api-keys", label: "API Keys" },
];

function formatShortDate(iso?: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function SettingsPanel({ activeTab, onSelectTab }: SettingsPanelProps) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testingChannel, setTestingChannel] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [teamId, setTeamId] = useState<number | null>(null);
  const [myRole, setMyRole] = useState<string>("MEMBER");
  const [team, setTeam] = useState<TeamDetails | null>(null);
  const [displayName, setDisplayName] = useState("");
  const [weeklyReportEnabled, setWeeklyReportEnabled] = useState(true);
  const [integrations, setIntegrations] = useState<Record<IntegrationKey, string>>({
    slackWebhookUrl: "",
    discordWebhookUrl: "",
    telegramChatId: "",
    datadogWebhookUrl: "",
    newRelicWebhookUrl: "",
    microsoftTeamsWebhookUrl: "",
    webhookUrl: "",
  });

  // Avatar & delete workspace
  const avatarInputRef = useRef<HTMLInputElement | null>(null);
  const [deleteConfirmSlug, setDeleteConfirmSlug] = useState("");

  // API Keys
  const [apiKeys, setApiKeys] = useState<ApiKeyItem[]>([]);
  const [newKeyName, setNewKeyName] = useState("");
  const [newKeyScopes, setNewKeyScopes] = useState<string[]>(["all"]);
  const [newKeyExpiresInDays, setNewKeyExpiresInDays] = useState<number>(0);
  const [createdKeySecret, setCreatedKeySecret] = useState<string | null>(null);

  const canManageSettings = myRole === "OWNER" || myRole === "ADMIN";
  const isOwner = myRole === "OWNER";

  const fetchSettings = useCallback(async () => {
    const session = await resolveOpswaySession();
    if (!session.authenticated || !session.teamId) {
      return {
        error: session.error,
        teamId: null as number | null,
        myRole: "MEMBER",
        team: null as TeamDetails | null,
        apiKeys: [] as ApiKeyItem[],
      };
    }

    const role = (session.team?.role ?? "MEMBER").toUpperCase();
    const isAdminOrOwner = role === "OWNER" || role === "ADMIN";

    const [teamRes, keysRes] = await Promise.all([
      fetch(`${OPSWAY_API_URL}/v1/teams/${session.teamId}`, {
        credentials: "include",
      }),
      isAdminOrOwner
        ? fetch(`${OPSWAY_API_URL}/v1/teams/${session.teamId}/api-keys`, {
            credentials: "include",
          })
        : Promise.resolve(null),
    ]);

    const teamJson = teamRes.ok ? ((await teamRes.json()) as TeamDetails) : null;
    const keysJson = keysRes && keysRes.ok ? await keysRes.json() : {};

    return {
      error: null as string | null,
      teamId: session.teamId,
      myRole: role,
      team: teamJson,
      apiKeys: (keysJson?.apiKeys ?? keysJson ?? []) as ApiKeyItem[],
    };
  }, []);

  const applyResult = useCallback(
    (res: Awaited<ReturnType<typeof fetchSettings>>) => {
      setError(res.error);
      setTeamId(res.teamId);
      setMyRole(res.myRole);
      setTeam(res.team);
      setDisplayName(res.team?.displayName || res.team?.name || "");
      setWeeklyReportEnabled(res.team?.weeklyReportEnabled !== false);
      setIntegrations({
        slackWebhookUrl: res.team?.slackWebhookUrl || "",
        discordWebhookUrl: res.team?.discordWebhookUrl || "",
        telegramChatId: res.team?.telegramChatId || "",
        datadogWebhookUrl: res.team?.datadogWebhookUrl || "",
        newRelicWebhookUrl: res.team?.newRelicWebhookUrl || "",
        microsoftTeamsWebhookUrl: res.team?.microsoftTeamsWebhookUrl || "",
        webhookUrl: res.team?.webhookUrl || "",
      });
      setApiKeys(Array.isArray(res.apiKeys) ? res.apiKeys : []);
    },
    [],
  );

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      applyResult(await fetchSettings());
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load team settings.",
      );
    } finally {
      setLoading(false);
    }
  }, [applyResult, fetchSettings]);

  useEffect(() => {
    let cancelled = false;
    fetchSettings()
      .then((res) => {
        if (!cancelled) applyResult(res);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Failed to load team settings.",
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [applyResult, fetchSettings]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const onTeamChange = () => {
      void reload();
    };
    window.addEventListener("opsway-team-changed", onTeamChange);
    return () => window.removeEventListener("opsway-team-changed", onTeamChange);
  }, [reload]);

  const handleSaveTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!teamId || !canManageSettings) return;
    setSaving(true);
    setNotice(null);
    setError(null);
    try {
      // Send empty string "" when cleared so backend normalizeOptionalField clears the DB pointer!
      const res = await fetch(`${OPSWAY_API_URL}/v1/teams/${teamId}`, {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          displayName: displayName.trim(),
          weeklyReportEnabled,
          slackWebhookUrl: integrations.slackWebhookUrl.trim(),
          discordWebhookUrl: integrations.discordWebhookUrl.trim(),
          telegramChatId: integrations.telegramChatId.trim(),
          datadogWebhookUrl: integrations.datadogWebhookUrl.trim(),
          newRelicWebhookUrl: integrations.newRelicWebhookUrl.trim(),
          microsoftTeamsWebhookUrl: integrations.microsoftTeamsWebhookUrl.trim(),
          webhookUrl: integrations.webhookUrl.trim(),
        }),
      });
      if (!res.ok) {
        throw new Error(`Failed to update settings (${res.status})`);
      }
      setNotice("Workspace settings saved.");
      await reload();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to update settings.",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleTestIntegration = async (field: IntegrationField) => {
    if (!teamId || !canManageSettings) return;
    const target = integrations[field.key].trim();
    if (!target) {
      setError(`Enter a ${field.label} before sending a test payload.`);
      return;
    }
    setTestingChannel(field.key);
    setNotice(null);
    setError(null);
    try {
      const res = await fetch(
        `${OPSWAY_API_URL}/v1/teams/${teamId}/integrations/test`,
        {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            channel: field.key,
            target,
          }),
        },
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(
          data?.message || `Failed to test ${field.label} (${res.status})`,
        );
      }
      setNotice(
        data?.message || `Test notification delivered to ${field.label}.`,
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : `Failed to test ${field.label}.`,
      );
    } finally {
      setTestingChannel(null);
    }
  };

  const handleUploadAvatar = async (file: File) => {
    if (!teamId || !canManageSettings) return;
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch(`${OPSWAY_API_URL}/v1/teams/${teamId}/avatar`, {
        method: "PUT",
        credentials: "include",
        body: formData,
      });
      if (!res.ok) {
        throw new Error(`Failed to upload team avatar (${res.status})`);
      }
      setNotice("Workspace avatar updated.");
      await reload();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to upload team avatar.",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAvatar = async () => {
    if (!teamId || !canManageSettings) return;
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`${OPSWAY_API_URL}/v1/teams/${teamId}/avatar`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!res.ok) {
        throw new Error(`Failed to remove team avatar (${res.status})`);
      }
      setNotice("Workspace avatar removed.");
      await reload();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to remove team avatar.",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteWorkspace = async () => {
    if (!teamId || !isOwner || !team) return;
    if (deleteConfirmSlug.trim() !== team.name) {
      setError(`Type "${team.name}" to confirm workspace deletion.`);
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`${OPSWAY_API_URL}/v1/teams/${teamId}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!res.ok) {
        throw new Error(`Failed to delete workspace (${res.status})`);
      }
      if (typeof window !== "undefined") {
        window.localStorage.removeItem("opsway_selected_team_id");
        window.location.assign("https://my.opsway.eu");
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to delete workspace.",
      );
      setSaving(false);
    }
  };

  const toggleScope = (scopeId: string) => {
    setNewKeyScopes((prev) => {
      if (scopeId === "all") {
        return ["all"];
      }
      const withoutAll = prev.filter((s) => s !== "all");
      if (withoutAll.includes(scopeId)) {
        const next = withoutAll.filter((s) => s !== scopeId);
        return next.length > 0 ? next : ["all"];
      }
      return [...withoutAll, scopeId];
    });
  };

  const handleCreateApiKey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!teamId || !newKeyName.trim() || !canManageSettings) return;
    setSaving(true);
    setNotice(null);
    setError(null);
    setCreatedKeySecret(null);
    try {
      const res = await fetch(
        `${OPSWAY_API_URL}/v1/teams/${teamId}/api-keys`,
        {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: newKeyName.trim(),
            scopes: newKeyScopes,
            expiresInDays:
              newKeyExpiresInDays > 0 ? newKeyExpiresInDays : undefined,
          }),
        },
      );
      if (!res.ok) {
        throw new Error(`Failed to create API key (${res.status})`);
      }
      const data = await res.json();
      setCreatedKeySecret(
        data?.plaintextKey || data?.key || data?.token || null,
      );
      setNewKeyName("");
      setNewKeyScopes(["all"]);
      setNewKeyExpiresInDays(0);
      setNotice("API key created.");
      await reload();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to create API key.",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteApiKey = async (keyId: number) => {
    if (!teamId || !canManageSettings) return;
    setSaving(true);
    setNotice(null);
    setError(null);
    try {
      const res = await fetch(
        `${OPSWAY_API_URL}/v1/teams/${teamId}/api-keys/${keyId}`,
        {
          method: "DELETE",
          credentials: "include",
        },
      );
      if (!res.ok) {
        throw new Error(`Failed to delete API key (${res.status})`);
      }
      setNotice("API key revoked.");
      await reload();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to delete API key.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Canonical Settings Header & Top Selection Bar (strictly 3 tabs across all product sub-sites) */}
      <div>
        <h1 className="m-0 text-2xl font-semibold text-[#e7e9ee]">Settings</h1>
        <p className="mt-1 mb-0 text-sm text-[#a3aab7]">
          Manage your workspace profile, webhook integrations, and API keys.
        </p>
      </div>

      <div className="flex items-center gap-1 border-b border-white/[0.08] overflow-x-auto">
        {SETTINGS_TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectTab(tab.id)}
              className={`px-3.5 py-2 text-sm font-medium whitespace-nowrap border-b-2 transition-colors cursor-pointer bg-transparent ${
                isActive
                  ? "border-[#5185a5] text-[#e7e9ee]"
                  : "border-transparent text-[#a3aab7] hover:text-[#e7e9ee]"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="p-6 text-sm text-[#a3aab7]">Loading settings…</div>
      ) : error && !teamId ? (
        <div className="p-6 rounded-xl bg-[#1d2128] border border-white/[0.08] flex flex-col gap-3">
          <div className="text-sm text-[#fca5a5]">{error}</div>
          <a
            href="https://my.opsway.eu/login"
            className="self-start px-3 py-1.5 rounded-lg bg-[#5185a5] text-white text-xs font-semibold no-underline"
          >
            Sign in on Opsway Hub
          </a>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {!canManageSettings && (
            <div className="px-4 py-2.5 rounded-lg bg-white/[0.05] border border-white/10 text-[#a3aab7] text-xs">
              Only workspace admins and owners can modify settings or manage API
              keys.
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

          {activeTab === "general" && (
            <div className="flex flex-col gap-4 max-w-2xl">
              {/* Workspace Avatar Card */}
              <div className="rounded-xl bg-[#1d2128] border border-white/[0.09] p-5 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  {team?.avatarUrl ? (
                    <img
                      src={team.avatarUrl}
                      alt={team.displayName || team.name}
                      className="w-12 h-12 rounded-xl object-cover border border-white/10"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-xl bg-[#161920] border border-white/10 flex items-center justify-center text-sm font-semibold text-[#adc9dc]">
                      {(team?.displayName || team?.name || "OP")
                        .slice(0, 2)
                        .toUpperCase()}
                    </div>
                  )}
                  <div>
                    <div className="text-sm font-semibold text-[#e7e9ee]">
                      Workspace avatar
                    </div>
                    <div className="text-xs text-[#7c8494] mt-0.5">
                      PNG or JPEG logo displayed across status pages and the
                      workspace switcher.
                    </div>
                  </div>
                </div>
                {canManageSettings && (
                  <div className="flex items-center gap-2">
                    <input
                      ref={avatarInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          void handleUploadAvatar(file);
                          e.target.value = "";
                        }
                      }}
                    />
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => avatarInputRef.current?.click()}
                      className="px-3 py-1.5 rounded-lg border border-white/15 bg-[#161920] text-xs font-medium text-[#e7e9ee] hover:bg-white/[0.06] cursor-pointer"
                    >
                      Upload Avatar
                    </button>
                    {team?.avatarUrl && (
                      <button
                        type="button"
                        disabled={saving}
                        onClick={handleDeleteAvatar}
                        className="px-3 py-1.5 rounded-lg border border-red-500/30 text-xs text-red-300 bg-transparent hover:bg-red-500/10 cursor-pointer"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Workspace Profile & Weekly Report Card */}
              <form
                onSubmit={handleSaveTeam}
                className="rounded-xl bg-[#1d2128] border border-white/[0.09] p-5 flex flex-col gap-4"
              >
                <div>
                  <div className="text-sm font-semibold text-[#e7e9ee]">
                    Workspace profile &amp; reports
                  </div>
                  <div className="text-xs text-[#7c8494] mt-0.5">
                    The team slug cannot be changed and is used in URLs. The
                    display name is visible across Opsway.
                  </div>
                </div>
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="settings-team-slug"
                    className="text-xs text-[#a3aab7]"
                  >
                    Team slug
                  </label>
                  <input
                    id="settings-team-slug"
                    type="text"
                    value={team?.name || ""}
                    disabled
                    readOnly
                    className="bg-[#14171c] border border-white/[0.06] rounded-lg px-3 py-2 text-xs text-[#7c8494] outline-none"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="settings-display-name"
                    className="text-xs text-[#a3aab7]"
                  >
                    Display name
                  </label>
                  <input
                    id="settings-display-name"
                    type="text"
                    disabled={!canManageSettings}
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="bg-[#161920] border border-white/10 rounded-lg px-3 py-2 text-xs text-[#e7e9ee] outline-none disabled:opacity-60"
                  />
                </div>

                <div className="flex items-start gap-2.5 text-xs text-[#e7e9ee] pt-1">
                  <input
                    id="settings-weekly-report"
                    type="checkbox"
                    disabled={!canManageSettings}
                    checked={weeklyReportEnabled}
                    onChange={(e) => setWeeklyReportEnabled(e.target.checked)}
                    className="mt-0.5 accent-[#5185a5] cursor-pointer"
                  />
                  <div className="flex flex-col">
                    <label
                      htmlFor="settings-weekly-report"
                      className="font-medium cursor-pointer"
                    >
                      Weekly reliability &amp; usage summary email
                    </label>
                    <span className="text-[11px] text-[#7c8494]">
                      Send a weekly digest of uptime, incidents, and log volume
                      to workspace members.
                    </span>
                  </div>
                </div>

                {canManageSettings && (
                  <div className="flex justify-end pt-1">
                    <button
                      type="submit"
                      disabled={saving}
                      className="px-4 py-1.5 rounded-lg bg-[#5185a5] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                    >
                      {saving ? "Saving…" : "Save"}
                    </button>
                  </div>
                )}
              </form>

              {/* Danger Zone: Delete Workspace (Owner Only) */}
              {isOwner && team && (
                <div className="rounded-xl bg-[#1d2128] border border-red-500/25 p-5 flex flex-col gap-3">
                  <div>
                    <div className="text-sm font-semibold text-red-300">
                      Danger Zone — Delete Workspace
                    </div>
                    <div className="text-xs text-[#a3aab7] mt-0.5">
                      Permanently delete workspace{" "}
                      <code className="text-[#e7e9ee]">{team.name}</code> and
                      all associated monitors, incidents, and team settings.
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <input
                      type="text"
                      placeholder={`Type "${team.name}" to confirm`}
                      value={deleteConfirmSlug}
                      onChange={(e) => setDeleteConfirmSlug(e.target.value)}
                      className="flex-1 min-w-[200px] bg-[#161920] border border-red-500/30 rounded-lg px-3 py-1.5 text-xs text-[#e7e9ee] outline-none"
                    />
                    <button
                      type="button"
                      disabled={
                        saving || deleteConfirmSlug.trim() !== team.name
                      }
                      onClick={handleDeleteWorkspace}
                      className="px-3.5 py-1.5 rounded-lg bg-red-600/80 hover:bg-red-600 text-white text-xs font-semibold cursor-pointer disabled:opacity-40"
                    >
                      Delete Workspace
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === "integrations" && (
            <div className="flex flex-col gap-4 max-w-2xl">
              <form
                onSubmit={handleSaveTeam}
                className="rounded-xl bg-[#1d2128] border border-white/[0.09] p-5 flex flex-col gap-4"
              >
                <div>
                  <div className="text-sm font-semibold text-[#e7e9ee]">
                    Notification integrations
                  </div>
                  <div className="text-xs text-[#7c8494] mt-0.5">
                    Connect your workspace to chat tools and webhooks shared
                    across Monitoring, Log Search, and Autonomous Agents. Clear
                    any field and click Save to disconnect it.
                  </div>
                </div>
                {INTEGRATION_FIELDS.map((field) => (
                  <div key={field.key} className="flex flex-col gap-1.5">
                    <label
                      htmlFor={`settings-${field.key}`}
                      className="text-xs font-medium text-[#e7e9ee]"
                    >
                      {field.label}
                    </label>
                    <div className="flex gap-2">
                      <input
                        id={`settings-${field.key}`}
                        type={field.type}
                        disabled={!canManageSettings}
                        placeholder={field.placeholder}
                        value={integrations[field.key]}
                        onChange={(e) =>
                          setIntegrations((prev) => ({
                            ...prev,
                            [field.key]: e.target.value,
                          }))
                        }
                        className="flex-1 bg-[#161920] border border-white/10 rounded-lg px-3 py-2 text-xs text-[#e7e9ee] outline-none disabled:opacity-60"
                      />
                      {canManageSettings && (
                        <button
                          type="button"
                          disabled={
                            !integrations[field.key].trim() ||
                            testingChannel === field.key
                          }
                          onClick={() => handleTestIntegration(field)}
                          className="px-3 py-2 rounded-lg border border-white/15 bg-[#161920] text-xs font-medium text-[#e7e9ee] hover:bg-white/[0.06] cursor-pointer disabled:opacity-40 shrink-0"
                        >
                          {testingChannel === field.key ? "Testing…" : "Test"}
                        </button>
                      )}
                    </div>
                    <span className="text-[11px] text-[#7c8494]">
                      {field.description}
                    </span>
                  </div>
                ))}
                {canManageSettings && (
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={saving}
                      className="px-4 py-1.5 rounded-lg bg-[#5185a5] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                    >
                      {saving ? "Saving…" : "Save"}
                    </button>
                  </div>
                )}
              </form>

              <div className="rounded-xl bg-[#1d2128]/70 border border-white/[0.08] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-[#a3aab7]">
                  Looking for AI SRE execution mode, log-spike auto-triggers, or
                  autonomy policies? Manage them in{" "}
                  <strong className="text-[#e7e9ee]">Autonomous Agents</strong>.
                </span>
                <a
                  href="https://my.opsway.eu/agents?tab=policies"
                  className="px-3 py-1.5 rounded-lg border border-white/15 text-xs font-medium text-[#e7e9ee] hover:bg-white/[0.06] no-underline shrink-0"
                >
                  Agent Policies ↗
                </a>
              </div>
            </div>
          )}

          {activeTab === "api-keys" && (
            <div className="flex flex-col gap-4 max-w-4xl">
              {canManageSettings && (
                <form
                  onSubmit={handleCreateApiKey}
                  className="rounded-xl bg-[#1d2128] border border-white/[0.09] p-4 flex flex-col gap-3"
                >
                  <div className="flex flex-wrap items-end gap-3">
                    <div className="flex flex-col gap-1 flex-1 min-w-[220px]">
                      <label
                        htmlFor="settings-new-apikey"
                        className="text-xs text-[#a3aab7]"
                      >
                        Key Name (OTLP log ingestion, Unified MCP &amp;
                        programmatic access)
                      </label>
                      <input
                        id="settings-new-apikey"
                        type="text"
                        required
                        placeholder="e.g. prod-log-shipper"
                        value={newKeyName}
                        onChange={(e) => setNewKeyName(e.target.value)}
                        className="bg-[#161920] border border-white/10 rounded-lg px-3 py-1.5 text-xs text-[#e7e9ee] outline-none"
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <label
                        htmlFor="settings-apikey-expiry"
                        className="text-xs text-[#a3aab7]"
                      >
                        Expiration
                      </label>
                      <select
                        id="settings-apikey-expiry"
                        value={newKeyExpiresInDays}
                        onChange={(e) =>
                          setNewKeyExpiresInDays(Number(e.target.value) || 0)
                        }
                        className="bg-[#161920] border border-white/10 rounded-lg px-3 py-1.5 text-xs text-[#e7e9ee] outline-none"
                      >
                        <option value={0}>Never expires</option>
                        <option value={30}>30 days</option>
                        <option value={90}>90 days</option>
                        <option value={180}>180 days</option>
                        <option value={365}>365 days</option>
                      </select>
                    </div>
                    <button
                      type="submit"
                      disabled={saving}
                      className="px-4 py-1.5 rounded-lg bg-[#5185a5] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                    >
                      {saving ? "Creating…" : "Create new key"}
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs text-[#a3aab7] mr-1">Scopes:</span>
                    {AVAILABLE_SCOPES.map((sc) => {
                      const active = newKeyScopes.includes(sc.id);
                      return (
                        <button
                          key={sc.id}
                          type="button"
                          onClick={() => toggleScope(sc.id)}
                          className={`px-2.5 py-1 rounded-full text-[11px] font-medium border cursor-pointer ${
                            active
                              ? "bg-[#5185a5]/25 border-[#5185a5] text-[#e7e9ee]"
                              : "bg-[#161920] border-white/10 text-[#a3aab7] hover:text-[#e7e9ee]"
                          }`}
                        >
                          {sc.label}
                        </button>
                      );
                    })}
                  </div>
                </form>
              )}

              {createdKeySecret && (
                <div className="p-4 rounded-xl bg-amber-500/15 border border-amber-500/35 text-xs text-amber-200">
                  <div className="font-semibold">
                    Copy your new API key now — it will not be shown again:
                  </div>
                  <code className="block mt-2 p-2 rounded bg-[#14171c] text-[#e7e9ee] break-all select-all">
                    {createdKeySecret}
                  </code>
                </div>
              )}

              <div className="rounded-xl bg-[#1d2128] border border-white/[0.09] overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-white/[0.08] text-[#7c8494]">
                      <th className="py-3 px-4 font-medium">Name</th>
                      <th className="py-3 px-4 font-medium">Prefix</th>
                      <th className="py-3 px-4 font-medium">Scopes</th>
                      <th className="py-3 px-4 font-medium">Last Used</th>
                      <th className="py-3 px-4 font-medium">Expires</th>
                      <th className="py-3 px-4 font-medium">Created</th>
                      {canManageSettings && (
                        <th className="py-3 px-4 font-medium text-right">
                          Action
                        </th>
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {apiKeys.length === 0 ? (
                      <tr>
                        <td
                          colSpan={canManageSettings ? 7 : 6}
                          className="py-6 px-4 text-center text-[#7c8494]"
                        >
                          {canManageSettings
                            ? "No API keys created yet."
                            : "API keys are only visible to workspace admins and owners."}
                        </td>
                      </tr>
                    ) : (
                      apiKeys.map((k) => (
                        <tr
                          key={k.id}
                          className="border-b border-white/[0.05] text-[#e7e9ee]"
                        >
                          <td className="py-3 px-4 font-medium">{k.name}</td>
                          <td className="py-3 px-4 text-[#a3aab7]">
                            <code>{k.prefix || "opsway_…"}</code>
                          </td>
                          <td className="py-3 px-4">
                            <div className="flex flex-wrap gap-1">
                              {(k.scopes && k.scopes.length > 0
                                ? k.scopes
                                : ["all"]
                              ).map((s) => (
                                <span
                                  key={s}
                                  className="px-2 py-0.5 rounded bg-white/[0.07] text-[10px] font-mono text-[#cbd5e1]"
                                >
                                  {s}
                                </span>
                              ))}
                            </div>
                          </td>
                          <td className="py-3 px-4 text-[#a3aab7]">
                            {k.lastUsedAt
                              ? formatShortDate(k.lastUsedAt)
                              : "Never"}
                          </td>
                          <td className="py-3 px-4 text-[#a3aab7]">
                            {k.expiresAt
                              ? formatShortDate(k.expiresAt)
                              : "Never"}
                          </td>
                          <td className="py-3 px-4 text-[#a3aab7]">
                            {formatShortDate(k.createdAt)}
                          </td>
                          {canManageSettings && (
                            <td className="py-3 px-4 text-right">
                              <button
                                type="button"
                                disabled={saving}
                                onClick={() => handleDeleteApiKey(k.id)}
                                className="px-2.5 py-1 rounded-md border border-red-500/30 text-red-300 text-[11px] bg-transparent cursor-pointer hover:bg-red-500/10"
                              >
                                Revoke
                              </button>
                            </td>
                          )}
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
