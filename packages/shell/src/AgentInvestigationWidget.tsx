"use client";

import React from "react";

export interface AgentInvestigationWidgetProps {
  sourceProduct: "monitoring" | "log_search" | "pantomath";
  resourceLabel: string;
  incidentId?: number | string;
  serviceName?: string;
  agentsBaseUrl?: string;
}

/**
 * Lightweight cross-product bridge linking any product resource (Monitoring Incident,
 * Log Search spike, or Agent Context product) directly to Autonomous Agents (agents.opsway.eu).
 */
export const AgentInvestigationWidget: React.FC<
  AgentInvestigationWidgetProps
> = ({
  sourceProduct,
  resourceLabel,
  incidentId,
  serviceName,
  agentsBaseUrl = "https://agents.opsway.eu",
}) => {
  const params = new URLSearchParams({ source: sourceProduct });
  if (incidentId !== undefined) params.set("incidentId", String(incidentId));
  if (serviceName) params.set("service", serviceName);
  const href = `${agentsBaseUrl.replace(/\/+$/, "")}/?${params.toString()}`;

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: "12px",
        padding: "12px 16px",
        borderRadius: "8px",
        border: "1px solid rgba(168, 113, 183, 0.35)",
        background: "rgba(168, 113, 183, 0.08)",
        color: "#e2e8f0",
        fontSize: "13px",
      }}
    >
      <div>
        <div style={{ fontWeight: 600, color: "#d8b4fe", marginBottom: "2px" }}>
          Autonomous Agents RCA
        </div>
        <div style={{ color: "#94a3b8" }}>
          Investigate <strong>{resourceLabel}</strong> across logs, probes, and
          code context in Opsway Autonomous Agents.
        </div>
      </div>
      <a
        href={href}
        style={{
          padding: "7px 12px",
          borderRadius: "6px",
          background: "#a871b7",
          color: "#0f172a",
          fontWeight: 600,
          textDecoration: "none",
          whiteSpace: "nowrap",
        }}
      >
        Open in Agents ↗
      </a>
    </div>
  );
};
