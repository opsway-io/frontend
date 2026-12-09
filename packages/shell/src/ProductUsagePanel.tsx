"use client";

import React, { useEffect, useState } from "react";

export type BillingProductSlug =
  | "monitoring"
  | "log_search"
  | "pantomath"
  | "managed_agent";

export type BillingBillableSlug = BillingProductSlug | "platform";

export type BillingEntitlementTier = "FREE" | "PRO" | "SCALE" | "ENTERPRISE";

export interface ShellQuotaItem {
  key: string;
  label: string;
  used: number;
  limit: number; // -1 means unlimited
  unit: string;
  percent: number;
  projected?: number;
  status: "ok" | "warning" | "critical" | "unlimited";
}

export interface ShellEnforcementSummary {
  product: BillingProductSlug;
  quotaKey: string;
  label: string;
  state: "NORMAL" | "WARNING" | "GRACE" | "OVERAGE_BILLING" | "THROTTLED";
  used: number;
  limit: number;
  unit: string;
  percent: number;
  graceHoursRemaining?: number;
  behaviorSummary?: string;
}

export interface ShellTeamEntitlement {
  id: number;
  teamId: number;
  product: BillingBillableSlug;
  tier: BillingEntitlementTier;
  source?: "PRODUCT" | "SUITE" | "ADDON";
  enabled: boolean;
  monthlyQuota: number;
  currentUsage: number;
  usageResetAt?: string;
}

export interface ShellTeamSubscription {
  stripeSubscriptionId?: string;
  baseTier: BillingEntitlementTier;
  status: string;
  currentPeriodStart?: string;
  currentPeriodEnd?: string;
  cancelAtPeriodEnd: boolean;
}

export interface ShellCatalogAddonTier {
  tier: BillingEntitlementTier;
  name: string;
  price: number;
  currency: string;
  lookupKey: string;
  monthlyQuota: number;
  quotaUnit: string;
  summary?: string;
  overageRate?: string;
  features?: string[];
}

export interface ShellCatalogProductAddon {
  product: BillingProductSlug;
  name: string;
  description: string;
  subdomain: string;
  tiers: ShellCatalogAddonTier[];
}

export interface ShellCatalogEnterprisePlatform {
  product: "platform";
  tier: "ENTERPRISE";
  name: string;
  description: string;
  price: number;
  currency: string;
  interval: string;
  lookupKey: string;
  features: string[];
}

export interface ShellStatItem {
  label: string;
  value: string | number;
}

export interface ProductUsageCardProps {
  product: BillingProductSlug;
  title: string;
  description: string;
  accentColor?: string;
  entitlement?: ShellTeamEntitlement;
  quotas: ShellQuotaItem[];
  stats?: ShellStatItem[];
  enforcement?: ShellEnforcementSummary;
  addonCatalog?: ShellCatalogProductAddon;
  canManageBilling?: boolean;
  isBusy?: boolean;
  onToggleEnabled?: (enabled: boolean) => void;
  onSelectAddonTier?: (tier: BillingEntitlementTier) => void;
}

export interface ProductBillingShellProps {
  product: BillingProductSlug;
  title: string;
  description: string;
  accentColor?: string;
  teamPlan: string;
  subscription?: ShellTeamSubscription | null;
  entitlement?: ShellTeamEntitlement;
  quotas: ShellQuotaItem[];
  stats?: ShellStatItem[];
  enforcement?: ShellEnforcementSummary;
  addonCatalog?: ShellCatalogProductAddon;
  canManageBilling?: boolean;
  isBusy?: boolean;
  hubBillingUrl?: string;
  hubUsageUrl?: string;
  onToggleEnabled?: (enabled: boolean) => void;
  onSelectAddonTier?: (tier: BillingEntitlementTier) => void;
  onOpenCustomerPortal?: () => void;
  onResumeSubscription?: () => void;
}

const SURFACE = {
  cardBg: "#1d2128",
  nestedBg: "#161920",
  border: "rgba(255, 255, 255, 0.09)",
  textPrimary: "#e7e9ee",
  textSecondary: "#a3aab7",
  textTertiary: "#7c8494",
};

function formatQuotaUsed(used: number, unit: string): string {
  if (unit === "GB" && used > 0 && used < 0.1) {
    const mb = used * 1024;
    if (mb >= 1) return `${mb.toFixed(1)} MB`;
    return `${(mb * 1024).toFixed(0)} KB`;
  }
  return `${used.toLocaleString()} ${unit}`;
}

function formatDateShort(iso?: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function statusPalette(status: ShellQuotaItem["status"]): {
  bar: string;
  chipBg: string;
  chipFg: string;
} {
  switch (status) {
    case "critical":
      return {
        bar: "#ef4444",
        chipBg: "rgba(239, 68, 68, 0.16)",
        chipFg: "#fca5a5",
      };
    case "warning":
      return {
        bar: "#f59e0b",
        chipBg: "rgba(245, 158, 11, 0.16)",
        chipFg: "#fcd34d",
      };
    case "unlimited":
      return {
        bar: "#64748b",
        chipBg: "rgba(148, 163, 184, 0.14)",
        chipFg: "#cbd5e1",
      };
    default:
      return {
        bar: "#3b82f6",
        chipBg: "rgba(59, 130, 246, 0.16)",
        chipFg: "#93c5fd",
      };
  }
}

function enforcementBadge(e?: ShellEnforcementSummary): {
  label: string;
  bg: string;
  fg: string;
} | null {
  if (!e) return null;
  switch (e.state) {
    case "THROTTLED":
      return {
        label: "Protection Mode",
        bg: "rgba(239, 68, 68, 0.18)",
        fg: "#fca5a5",
      };
    case "GRACE":
      return {
        label:
          e.graceHoursRemaining !== undefined
            ? `Grace (${e.graceHoursRemaining}h left)`
            : "Grace Period",
        bg: "rgba(245, 158, 11, 0.18)",
        fg: "#fcd34d",
      };
    case "OVERAGE_BILLING":
      return {
        label: "Pay-As-You-Go",
        bg: "rgba(59, 130, 246, 0.18)",
        fg: "#93c5fd",
      };
    case "WARNING":
      return {
        label: "Warning (80%+)",
        bg: "rgba(245, 158, 11, 0.16)",
        fg: "#fcd34d",
      };
    default:
      return {
        label: "Healthy",
        bg: "rgba(34, 197, 94, 0.16)",
        fg: "#86efac",
      };
  }
}

function normalizeProductTier(t?: BillingEntitlementTier): "FREE" | "PRO" | "SCALE" {
  if (t === "SCALE" || t === "ENTERPRISE") return "SCALE";
  if (t === "PRO") return "PRO";
  return "FREE";
}

function tierLabel(t: BillingEntitlementTier): string {
  const norm = normalizeProductTier(t);
  if (norm === "SCALE") return "Scale";
  if (norm === "PRO") return "Pro";
  return "Free";
}

function tierRank(t: BillingEntitlementTier): number {
  const norm = normalizeProductTier(t);
  return norm === "SCALE" ? 2 : norm === "PRO" ? 1 : 0;
}

interface ProductPlanCardDef {
  tier: "FREE" | "PRO" | "SCALE";
  name: string;
  price: number;
  summary: string;
  overageRate?: string;
}

const DEFAULT_PRODUCT_PLANS: Record<BillingProductSlug, ProductPlanCardDef[]> = {
  monitoring: [
    { tier: "FREE", name: "Free", price: 0, summary: "5 monitors · 1 status page · 60s checks · 7d retention" },
    { tier: "PRO", name: "Monitoring Pro", price: 9, summary: "50 monitors · 5 status pages · 30s checks · 30d retention", overageRate: "€1.00 / extra monitor" },
    { tier: "SCALE", name: "Monitoring Scale", price: 39, summary: "250 monitors · 25 status pages · 10s checks · 90d–365d retention", overageRate: "€1.00 / extra monitor" },
  ],
  log_search: [
    { tier: "FREE", name: "Free", price: 0, summary: "1 GB / month · 7d hot / 14d cold retention" },
    { tier: "PRO", name: "Log Search Pro", price: 12, summary: "50 GB / month · 30d retention · PAYG overage", overageRate: "€0.50 / extra GB" },
    { tier: "SCALE", name: "Log Search Scale", price: 49, summary: "500 GB / month · 90d–365d retention · unlimited on BYOC", overageRate: "€0.50 / extra GB" },
  ],
  pantomath: [
    { tier: "FREE", name: "Free", price: 0, summary: "1 project · 3 repos · 25k vector chunks" },
    { tier: "PRO", name: "Agent Context Pro", price: 12, summary: "5 projects · 25 repos · 250k vector chunks", overageRate: "€10/project · €2/repo" },
    { tier: "SCALE", name: "Agent Context Scale", price: 49, summary: "25 projects · 150 repos · 2M chunks · unlimited on BYOC", overageRate: "€10/project · €2/repo" },
  ],
  managed_agent: [
    { tier: "FREE", name: "Free", price: 0, summary: "3 AI runs / mo · 100k tokens · Unlimited BYOA & MCP" },
    { tier: "PRO", name: "Autonomous Agents Pro", price: 15, summary: "30 AI runs / mo · 2M tokens · 1-click remediation", overageRate: "€0.25/run · €5/1M tokens" },
    { tier: "SCALE", name: "Autonomous Agents Scale", price: 59, summary: "250 AI runs / mo · 20M tokens · Auto-remediation", overageRate: "€0.25/run · €5/1M tokens" },
  ],
};

function buildProductPlans(
  product: BillingProductSlug,
  addonCatalog?: ShellCatalogProductAddon,
): ProductPlanCardDef[] {
  const defaults = DEFAULT_PRODUCT_PLANS[product];
  if (!addonCatalog?.tiers?.length) return defaults;
  return defaults.map((def) => {
    const match = addonCatalog.tiers.find(
      (t) => normalizeProductTier(t.tier) === def.tier,
    );
    if (!match) return def;
    return {
      ...def,
      name: match.name || def.name,
      price: match.price,
      summary: match.summary || def.summary,
      overageRate: match.overageRate || def.overageRate,
    };
  });
}

/**
 * Framework-agnostic product usage, quota & plan card shared across all
 * Opsway product sites and Opsway Hub.
 */
export function ProductUsageCard({
  product,
  title,
  description,
  accentColor = "#6ba0c2",
  entitlement,
  quotas,
  stats,
  enforcement,
  addonCatalog,
  canManageBilling = false,
  isBusy = false,
  onToggleEnabled,
  onSelectAddonTier,
}: ProductUsageCardProps) {
  const tier = normalizeProductTier(entitlement?.tier);
  const enabled = entitlement?.enabled ?? true;
  const resetDate = formatDateShort(entitlement?.usageResetAt);
  const badge = enforcementBadge(enforcement);
  const [confirmDisableOpen, setConfirmDisableOpen] = useState(false);

  useEffect(() => {
    if (!confirmDisableOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setConfirmDisableOpen(false);
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [confirmDisableOpen]);

  const plans = buildProductPlans(product, addonCatalog);
  const otherPlans = plans.filter((p) => p.tier !== tier);

  return (
    <div
      style={{
        background: SURFACE.cardBg,
        border: `1px solid ${SURFACE.border}`,
        borderRadius: 12,
        padding: 20,
        display: "flex",
        flexDirection: "column",
        gap: 16,
        color: SURFACE.textPrimary,
        fontFamily: "Inter, system-ui, -apple-system, sans-serif",
      }}
    >
      {/* Header */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          gap: 12,
          flexWrap: "wrap",
        }}
      >
        <div style={{ minWidth: 0, flex: 1 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <span
              style={{
                width: 10,
                height: 10,
                borderRadius: "50%",
                background: accentColor,
                display: "inline-block",
                flexShrink: 0,
              }}
            />
            <span style={{ fontSize: 16, fontWeight: 600 }}>{title}</span>
            <span
              style={{
                fontSize: 11,
                fontWeight: 600,
                padding: "2px 8px",
                borderRadius: 999,
                background:
                  tier === "SCALE"
                    ? "rgba(168, 113, 183, 0.2)"
                    : tier === "PRO"
                      ? "rgba(107, 160, 194, 0.2)"
                      : "rgba(148, 163, 184, 0.16)",
                color:
                  tier === "SCALE"
                    ? "#d8b4fe"
                    : tier === "PRO"
                      ? "#93c5fd"
                      : "#cbd5e1",
              }}
            >
              {tierLabel(tier)}
            </span>
            {badge && (
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 600,
                  padding: "2px 8px",
                  borderRadius: 999,
                  background: badge.bg,
                  color: badge.fg,
                }}
              >
                {badge.label}
              </span>
            )}
            {!enabled && (
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 600,
                  padding: "2px 8px",
                  borderRadius: 999,
                  background: "rgba(148, 163, 184, 0.16)",
                  color: "#cbd5e1",
                }}
              >
                Disabled
              </span>
            )}
          </div>
          <p
            style={{
              margin: "6px 0 0",
              fontSize: 13,
              color: SURFACE.textSecondary,
              lineHeight: 1.45,
            }}
          >
            {description}
          </p>
        </div>

        {onToggleEnabled && (
          <label
            title={
              canManageBilling
                ? enabled
                  ? `Disable ${title}`
                  : `Enable ${title}`
                : "Only team owners can enable or disable products"
            }
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              fontSize: 12,
              color: SURFACE.textSecondary,
              cursor: !canManageBilling || isBusy ? "not-allowed" : "pointer",
              opacity: !canManageBilling || isBusy ? 0.55 : 1,
              userSelect: "none",
            }}
          >
            <input
              type="checkbox"
              checked={enabled}
              disabled={!canManageBilling || isBusy}
              onChange={(e) => {
                const nextEnabled = e.target.checked;
                if (!nextEnabled) {
                  setConfirmDisableOpen(true);
                } else {
                  onToggleEnabled(true);
                }
              }}
              style={{ accentColor }}
            />
            <span>{enabled ? "Enabled" : "Disabled"}</span>
          </label>
        )}
      </div>

      {/* Quotas & Progress Bars */}
      {quotas.length > 0 && (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {quotas.map((q) => {
            const isUnlimited = q.status === "unlimited" || q.limit < 0;
            const pct = Math.min(100, Math.max(0, q.percent));
            const colors = statusPalette(q.status);
            return (
              <div key={q.key} style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: 8,
                    fontSize: 13,
                  }}
                >
                  <span style={{ color: SURFACE.textSecondary }}>{q.label}</span>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <span style={{ fontWeight: 600 }}>
                      {formatQuotaUsed(q.used, q.unit)}
                      {!isUnlimited && ` / ${q.limit.toLocaleString()} ${q.unit}`}
                    </span>
                    <span
                      style={{
                        fontSize: 11,
                        fontWeight: 600,
                        padding: "1px 7px",
                        borderRadius: 999,
                        background: colors.chipBg,
                        color: colors.chipFg,
                      }}
                    >
                      {isUnlimited ? "Unlimited" : `${Math.round(q.percent)}%`}
                    </span>
                  </div>
                </div>
                {!isUnlimited && (
                  <div
                    style={{
                      height: 6,
                      width: "100%",
                      borderRadius: 999,
                      background: "rgba(255, 255, 255, 0.08)",
                      overflow: "hidden",
                    }}
                  >
                    <div
                      style={{
                        height: "100%",
                        width: `${pct}%`,
                        borderRadius: 999,
                        background: colors.bar,
                        transition: "width 200ms ease",
                      }}
                    />
                  </div>
                )}
                {q.projected !== undefined && !isUnlimited && (
                  <span style={{ fontSize: 11, color: SURFACE.textTertiary }}>
                    Projected end-of-cycle: {q.projected.toLocaleString()} {q.unit}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Secondary Stats Grid */}
      {stats && stats.length > 0 && (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))",
            gap: 8,
          }}
        >
          {stats.map((st) => (
            <div
              key={st.label}
              style={{
                background: SURFACE.nestedBg,
                border: `1px solid ${SURFACE.border}`,
                borderRadius: 8,
                padding: "8px 10px",
              }}
            >
              <div style={{ fontSize: 11, color: SURFACE.textTertiary }}>{st.label}</div>
              <div style={{ fontSize: 15, fontWeight: 600, marginTop: 2 }}>
                {typeof st.value === "number" ? st.value.toLocaleString() : st.value}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Footer: Reset Date & Modular Add-on Controls */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 10,
          flexWrap: "wrap",
          paddingTop: 8,
          borderTop: `1px solid ${SURFACE.border}`,
        }}
      >
        <span style={{ fontSize: 12, color: SURFACE.textTertiary }}>
          {resetDate ? `Monthly quota resets ${resetDate}` : "Monthly billing cycle"}
        </span>

        {onSelectAddonTier && (
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {otherPlans.map((target) => {
              const isUpgrade = tierRank(target.tier) > tierRank(tier);
              return (
                <button
                  key={target.tier}
                  type="button"
                  disabled={!canManageBilling || isBusy}
                  title={
                    canManageBilling
                      ? `${isUpgrade ? "Upgrade" : "Switch"} to ${target.name} (€${target.price}/mo)`
                      : "Only team owners can change billing plans"
                  }
                  onClick={() => onSelectAddonTier(target.tier)}
                  style={{
                    padding: "6px 12px",
                    borderRadius: 8,
                    border: `1px solid ${isUpgrade ? accentColor : SURFACE.border}`,
                    background: isUpgrade ? "rgba(255, 255, 255, 0.04)" : "transparent",
                    color: isUpgrade ? SURFACE.textPrimary : SURFACE.textSecondary,
                    fontSize: 12,
                    fontWeight: isUpgrade ? 600 : 500,
                    cursor: !canManageBilling || isBusy ? "not-allowed" : "pointer",
                    opacity: !canManageBilling || isBusy ? 0.55 : 1,
                  }}
                >
                  {target.tier === "FREE"
                    ? "Downgrade to Free"
                    : `${isUpgrade ? "Upgrade" : "Switch"} to ${tierLabel(target.tier)} (€${target.price}/mo)`}
                </button>
              );
            })}
          </div>
        )}
      </div>
      {confirmDisableOpen && onToggleEnabled && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1400,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 16,
          }}
        >
          <button
            type="button"
            aria-label="Cancel disabling product"
            onClick={() => setConfirmDisableOpen(false)}
            style={{
              position: "fixed",
              inset: 0,
              border: "none",
              padding: 0,
              margin: 0,
              backgroundColor: "rgba(0, 0, 0, 0.65)",
              cursor: "default",
            }}
          />
          <dialog
            open
            aria-modal="true"
            aria-labelledby={`disable-product-title-${product}`}
            style={{
              position: "relative",
              zIndex: 1,
              width: "100%",
              maxWidth: 420,
              margin: 0,
              backgroundColor: SURFACE.cardBg,
              color: SURFACE.textPrimary,
              border: `1px solid ${SURFACE.border}`,
              borderRadius: 12,
              padding: 20,
              boxShadow: "0 16px 40px rgba(0, 0, 0, 0.55)",
              display: "flex",
              flexDirection: "column",
              gap: 14,
            }}
          >
            <div
              id={`disable-product-title-${product}`}
              style={{
                fontSize: 16,
                fontWeight: 600,
                color: SURFACE.textPrimary,
              }}
            >
              Disable {title}?
            </div>
            <div
              style={{
                fontSize: 13,
                color: SURFACE.textSecondary,
                lineHeight: 1.5,
              }}
            >
              Disabling {title} will suspend product access and ingestion for this
              workspace until re-enabled.
            </div>
            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                gap: 8,
                marginTop: 4,
              }}
            >
              <button
                type="button"
                onClick={() => setConfirmDisableOpen(false)}
                style={{
                  padding: "7px 14px",
                  borderRadius: 8,
                  border: `1px solid ${SURFACE.border}`,
                  background: "transparent",
                  color: SURFACE.textPrimary,
                  fontSize: 13,
                  fontWeight: 500,
                  cursor: "pointer",
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isBusy}
                onClick={() => {
                  setConfirmDisableOpen(false);
                  onToggleEnabled(false);
                }}
                style={{
                  padding: "7px 14px",
                  borderRadius: 8,
                  border: "none",
                  background: "#dc2626",
                  color: "#ffffff",
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: isBusy ? "not-allowed" : "pointer",
                  opacity: isBusy ? 0.6 : 1,
                }}
              >
                Disable product
              </button>
            </div>
          </dialog>
        </div>
      )}
    </div>
  );
}

/**
 * Product-scoped billing & usage shell rendered on standalone product subdomains
 * (monitoring.opsway.eu, logs.opsway.eu, agent-context.opsway.eu).
 * Shows ONLY this product's usage, quotas, and add-on controls plus a link to
 * my.opsway.eu for the full cross-product Opsway Suite overview.
 */
export function ProductBillingShell({
  product,
  title,
  description,
  accentColor,
  teamPlan,
  subscription,
  entitlement,
  quotas,
  stats,
  enforcement,
  addonCatalog,
  canManageBilling = false,
  isBusy = false,
  hubBillingUrl = "https://my.opsway.eu/billing",
  hubUsageUrl = "https://my.opsway.eu/billing",
  onToggleEnabled,
  onSelectAddonTier,
  onOpenCustomerPortal,
  onResumeSubscription,
}: ProductBillingShellProps) {
  const isCanceling = Boolean(subscription?.cancelAtPeriodEnd);
  const isPastDue = subscription?.status === "past_due";
  const periodEnd = formatDateShort(subscription?.currentPeriodEnd);
  const activeTier = normalizeProductTier(entitlement?.tier);
  const productPlans = buildProductPlans(product, addonCatalog);

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 16,
        color: SURFACE.textPrimary,
        fontFamily: "Inter, system-ui, -apple-system, sans-serif",
      }}
    >
      {/* Header */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-end",
          gap: 12,
          flexWrap: "wrap",
        }}
      >
        <div>
          <h2 style={{ margin: 0, fontSize: 18, fontWeight: 600 }}>
            {title} Plan &amp; Quotas
          </h2>
          <p style={{ margin: "4px 0 0", fontSize: 13, color: SURFACE.textSecondary }}>
            Current plan: <strong>{tierLabel(activeTier)}</strong> · Unlimited team members.{" "}
            {description}
          </p>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {onOpenCustomerPortal && (teamPlan !== "FREE" || activeTier !== "FREE") && (
            <button
              type="button"
              disabled={!canManageBilling || isBusy}
              onClick={onOpenCustomerPortal}
              style={{
                padding: "7px 14px",
                borderRadius: 8,
                border: `1px solid ${SURFACE.border}`,
                background: SURFACE.cardBg,
                color: SURFACE.textPrimary,
                fontSize: 13,
                fontWeight: 500,
                cursor: !canManageBilling || isBusy ? "not-allowed" : "pointer",
                opacity: !canManageBilling || isBusy ? 0.55 : 1,
              }}
            >
              Billing Portal ↗
            </button>
          )}
          <a
            href={hubBillingUrl}
            style={{
              padding: "7px 14px",
              borderRadius: 8,
              border: `1px solid ${SURFACE.border}`,
              background: "rgba(107, 160, 194, 0.14)",
              color: "#93c5fd",
              fontSize: 13,
              fontWeight: 600,
              textDecoration: "none",
              display: "inline-flex",
              alignItems: "center",
            }}
          >
            All Product Billings in Hub ↗
          </a>
        </div>
      </div>

      {/* Subscription Lifecycle Banners */}
      {isPastDue && (
        <div
          style={{
            padding: "12px 16px",
            borderRadius: 10,
            background: "rgba(239, 68, 68, 0.14)",
            border: "1px solid rgba(239, 68, 68, 0.35)",
            color: "#fca5a5",
            fontSize: 13,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 12,
            flexWrap: "wrap",
          }}
        >
          <span>
            Payment past due. Update your payment method in the billing portal to avoid
            service downgrade.
          </span>
          {onOpenCustomerPortal && canManageBilling && (
            <button
              type="button"
              onClick={onOpenCustomerPortal}
              style={{
                padding: "5px 12px",
                borderRadius: 6,
                border: "none",
                background: "#ef4444",
                color: "#fff",
                fontSize: 12,
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Update Payment Method
            </button>
          )}
        </div>
      )}

      {isCanceling && (
        <div
          style={{
            padding: "12px 16px",
            borderRadius: 10,
            background: "rgba(245, 158, 11, 0.14)",
            border: "1px solid rgba(245, 158, 11, 0.35)",
            color: "#fcd34d",
            fontSize: 13,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 12,
            flexWrap: "wrap",
          }}
        >
          <span>
            Your subscription is scheduled to cancel
            {periodEnd ? ` on ${periodEnd}` : " at the end of the current period"}.
          </span>
          {onResumeSubscription && canManageBilling && (
            <button
              type="button"
              disabled={isBusy}
              onClick={onResumeSubscription}
              style={{
                padding: "5px 12px",
                borderRadius: 6,
                border: "none",
                background: "#f59e0b",
                color: "#111827",
                fontSize: 12,
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Resume Subscription
            </button>
          )}
        </div>
      )}

      {/* Product-Specific Plans Grid */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
          gap: 12,
        }}
      >
        {productPlans.map((plan) => {
          const isCurrent = activeTier === plan.tier;
          const isUpgrade = tierRank(plan.tier) > tierRank(activeTier);
          const canSelect =
            Boolean(onSelectAddonTier) &&
            canManageBilling &&
            !isBusy &&
            !isCurrent;
          return (
            <div
              key={plan.tier}
              style={{
                background: SURFACE.cardBg,
                border: `1px solid ${isCurrent ? accentColor || "#6ba0c2" : SURFACE.border}`,
                borderRadius: 12,
                padding: 16,
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                gap: 12,
              }}
            >
              <div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 8,
                  }}
                >
                  <span style={{ fontSize: 15, fontWeight: 600 }}>{plan.name}</span>
                  {isCurrent && (
                    <span
                      style={{
                        fontSize: 11,
                        fontWeight: 600,
                        padding: "2px 8px",
                        borderRadius: 999,
                        background: "rgba(34, 197, 94, 0.16)",
                        color: "#86efac",
                      }}
                    >
                      Current
                    </span>
                  )}
                </div>
                <div style={{ marginTop: 8, display: "flex", alignItems: "baseline", gap: 4 }}>
                  <span style={{ fontSize: 24, fontWeight: 700 }}>€{plan.price}</span>
                  <span style={{ fontSize: 12, color: SURFACE.textTertiary }}>/ month</span>
                </div>
                <p
                  style={{
                    margin: "8px 0 0",
                    fontSize: 12,
                    color: SURFACE.textSecondary,
                    lineHeight: 1.45,
                  }}
                >
                  {plan.summary}
                </p>
                {plan.overageRate && (
                  <p
                    style={{
                      margin: "6px 0 0",
                      fontSize: 11,
                      color: SURFACE.textTertiary,
                    }}
                  >
                    PAYG overage: {plan.overageRate}
                  </p>
                )}
              </div>
              {onSelectAddonTier && (
                <button
                  type="button"
                  disabled={!canSelect}
                  title={
                    isCurrent
                      ? "Current plan"
                      : !canManageBilling
                        ? "Only team owners can change billing plans"
                        : `Select ${plan.name}`
                  }
                  onClick={() => onSelectAddonTier(plan.tier)}
                  style={{
                    width: "100%",
                    padding: "7px 12px",
                    borderRadius: 8,
                    border: `1px solid ${isCurrent ? SURFACE.border : accentColor || "#6ba0c2"}`,
                    background: isCurrent
                      ? "rgba(255, 255, 255, 0.04)"
                      : accentColor || "#5185a5",
                    color: isCurrent ? SURFACE.textSecondary : "#0f1419",
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: canSelect ? "pointer" : "not-allowed",
                    opacity: canSelect || isCurrent ? 1 : 0.5,
                  }}
                >
                  {isCurrent
                    ? "Current plan"
                    : plan.tier === "FREE"
                      ? "Downgrade to Free"
                      : `${isUpgrade ? "Upgrade" : "Switch"} to ${tierLabel(plan.tier)}`}
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* Single Product Usage & Quota Card */}
      <ProductUsageCard
        product={product}
        title={title}
        description={description}
        accentColor={accentColor}
        entitlement={entitlement}
        quotas={quotas}
        stats={stats}
        enforcement={enforcement}
        addonCatalog={addonCatalog}
        canManageBilling={canManageBilling}
        isBusy={isBusy}
        onToggleEnabled={onToggleEnabled}
        onSelectAddonTier={onSelectAddonTier}
      />

      {/* Cross-Product Hub Pointer */}
      <div
        style={{
          padding: "12px 16px",
          borderRadius: 10,
          background: SURFACE.nestedBg,
          border: `1px solid ${SURFACE.border}`,
          fontSize: 13,
          color: SURFACE.textSecondary,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 12,
          flexWrap: "wrap",
        }}
      >
        <span>
          This view is scoped to <strong>{title}</strong>. For all product subscriptions,
          Enterprise Platform (BYOC Data Plane), and workspace-wide usage, visit Opsway Hub.
        </span>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
          <a
            href={hubUsageUrl}
            style={{ color: "#93c5fd", textDecoration: "none", fontWeight: 500 }}
          >
            Platform Usage Overview ↗
          </a>
          <a
            href={hubBillingUrl}
            style={{ color: "#93c5fd", textDecoration: "none", fontWeight: 500 }}
          >
            Hub Billing ↗
          </a>
        </div>
      </div>
    </div>
  );
}
