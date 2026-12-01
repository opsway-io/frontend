"use client";

import React, { useEffect, useState } from "react";
import type {
  BillingProductSlug,
  ShellEnforcementSummary,
} from "./ProductUsagePanel";
import { getHubBillingUrl, HUB_BASE_URL } from "./hubLinks";

export interface OpswayQuotaBannerProps {
  product: BillingProductSlug;
  teamId?: number | null;
  hubApiUrl?: string;
  hubAppUrl?: string;
  enforcement?: ShellEnforcementSummary | null;
}

/**
 * Framework-agnostic quota banner rendered across all standalone product apps.
 * Surfaces WARNING, GRACE, or THROTTLED states for the active product and deep-links
 * directly to Opsway Hub's centralized Usage & Billing page.
 */
export const OpswayQuotaBanner: React.FC<OpswayQuotaBannerProps> = ({
  product,
  teamId,
  hubApiUrl = "https://api.opsway.eu",
  hubAppUrl = HUB_BASE_URL,
  enforcement: providedEnforcement,
}) => {
  const [fetched, setFetched] = useState<ShellEnforcementSummary | null>(null);

  useEffect(() => {
    if (providedEnforcement !== undefined || !teamId) return;
    let active = true;
    const base = hubApiUrl.replace(/\/+$/, "");
    fetch(`${base}/v1/teams/${teamId}/usage?range=30d`, {
      credentials: "include",
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { enforcement?: ShellEnforcementSummary[] } | null) => {
        if (!active || !data?.enforcement) return;
        const match =
          data.enforcement.find(
            (e) =>
              e.product === product &&
              (e.state === "THROTTLED" ||
                e.state === "GRACE" ||
                e.state === "WARNING"),
          ) ?? null;
        setFetched(match);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [providedEnforcement, teamId, hubApiUrl, product]);

  const activeItem =
    providedEnforcement !== undefined ? providedEnforcement : fetched;
  if (
    !activeItem ||
    activeItem.state === "NORMAL" ||
    activeItem.state === "OVERAGE_BILLING"
  ) {
    return null;
  }

  const isThrottled = activeItem.state === "THROTTLED";
  const isGrace = activeItem.state === "GRACE";
  const bg = isThrottled
    ? "rgba(239, 68, 68, 0.14)"
    : isGrace
      ? "rgba(245, 158, 11, 0.14)"
      : "rgba(59, 130, 246, 0.12)";
  const border = isThrottled
    ? "rgba(239, 68, 68, 0.4)"
    : isGrace
      ? "rgba(245, 158, 11, 0.4)"
      : "rgba(59, 130, 246, 0.35)";
  const accent = isThrottled ? "#f87171" : isGrace ? "#fbbf24" : "#60a5fa";

  return (
    <div
      role="status"
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: "12px",
        padding: "8px 16px",
        background: bg,
        borderBottom: `1px solid ${border}`,
        fontSize: "13px",
        color: "#e2e8f0",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
        <span
          style={{
            display: "inline-block",
            padding: "2px 7px",
            borderRadius: "4px",
            fontSize: "11px",
            fontWeight: 700,
            letterSpacing: "0.04em",
            color: accent,
            border: `1px solid ${border}`,
          }}
        >
          {activeItem.state}
        </span>
        <span>
          <strong>{activeItem.label}</strong>:{" "}
          {activeItem.behaviorSummary ||
            `${Math.round(activeItem.percent)}% of monthly quota used.`}
        </span>
      </div>
      <a
        href={getHubBillingUrl(product, undefined, hubAppUrl)}
        style={{
          color: accent,
          fontWeight: 600,
          textDecoration: "none",
          whiteSpace: "nowrap",
        }}
      >
        Manage Plan in Hub ↗
      </a>
    </div>
  );
};
