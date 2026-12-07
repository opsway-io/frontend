"use client";

import React, { useState } from "react";

interface McpIngestionPanelProps {
  onOpenApiKeys?: () => void;
}

interface SnippetCard {
  id: string;
  title: string;
  subtitle: string;
  code: string;
}

const SNIPPETS: SnippetCard[] = [
  {
    id: "helm-shipper",
    title: "Model 1 (Managed SaaS): Kubernetes Log Shipper Helm Chart",
    subtitle:
      "Recommended for Free & Pro teams. Deploys only a lightweight Vector (or OTel Collector) DaemonSet in your cluster with gzip compression & edge PII redaction — no databases to manage.",
    code: `# Install lightweight Vector shipper (gzip + edge PII redaction enabled by default):
helm install opsway-log-shipper ./deploy/helm/opsway-log-shipper \\
  --namespace opsway-system --create-namespace \\
  --set auth.apiKey="opsway_<YOUR_API_KEY>"

# Or switch to OpenTelemetry Collector:
# --set collector=otel`,
  },
  {
    id: "helm-byoc",
    title: "Model 2 (Enterprise BYOC): Self-Hosted Data Plane + Outbound Reverse Tunnel",
    subtitle:
      "Zero data egress, zero inbound firewall ports. Runs Log Search + Milvus + Vector inside your own cluster and connects outbound via opsway-relay to Opsway Hub (UI + Unified MCP).",
    code: `# 1. Enable BYOC Reverse Tunnel in Opsway Hub -> Settings -> Data Planes
#    (https://my.opsway.eu/settings/data-planes) and copy your opsway_dp_... token.
# 2. Deploy the BYOC data plane chart in your cluster:
helm install opsway-log-search ./deploy/helm/log-search \\
  --namespace opsway-log-search --create-namespace \\
  --set relay.enabled=true \\
  --set relay.token="opsway_dp_<YOUR_RELAY_TOKEN>" \\
  --set relay.region="eu-central-1" \\
  --set localCollector.tenantId="team_<YOUR_TEAM_ID>"`,
  },
  {
    id: "mcp",
    title: "Claude Desktop / Cursor / Windsurf MCP Server",
    subtitle:
      "Connect AI assistants directly to Log Search (search_logs, semantic_search, get_error_summary, get_log_context, tail_recent_logs) or the Unified Opsway Suite MCP (auto-routes to BYOC if enabled).",
    code: `{
  "mcpServers": {
    "opsway-logs": {
      "url": "https://logs.opsway.eu/mcp",
      "headers": {
        "Authorization": "Bearer opsway_<YOUR_API_KEY>"
      }
    },
    "opsway-suite": {
      "url": "https://api.opsway.eu/v1/mcp",
      "headers": {
        "Authorization": "Bearer opsway_<YOUR_API_KEY>"
      }
    }
  }
}`,
  },
  {
    id: "http",
    title: "Direct HTTP JSON / NDJSON Ingestion (/v1/logs)",
    subtitle:
      "Ship single events, JSON arrays, or newline-delimited JSON (optional Content-Encoding: gzip) from any application, serverless worker, or CI pipeline.",
    code: `curl -X POST "https://logs.opsway.eu/v1/logs" \\
  -H "Content-Type: application/json" \\
  -H "Authorization: Bearer opsway_<YOUR_API_KEY>" \\
  -d '[
    {
      "timestamp": "2026-11-30T12:00:00Z",
      "level": "ERROR",
      "service_name": "checkout-service",
      "message": "Database connection pool exhausted on primary replica",
      "trace_id": "4bf92f3577b34da6a3ce929d0e0e4736",
      "env": "production"
    }
  ]'`,
  },
  {
    id: "otlp",
    title: "OpenTelemetry Collector & SDKs (OTLP/HTTP)",
    subtitle:
      "Native OpenTelemetry Logs endpoint accepting standard ExportLogsServiceRequest JSON payloads (with gzip compression).",
    code: `# Environment variables for OpenTelemetry SDKs / Collector:
export OTEL_EXPORTER_OTLP_LOGS_ENDPOINT="https://logs.opsway.eu/v1/otlp/v1/logs"
export OTEL_EXPORTER_OTLP_LOGS_HEADERS="Authorization=Bearer opsway_<YOUR_API_KEY>"
export OTEL_EXPORTER_OTLP_LOGS_PROTOCOL="http/json"
export OTEL_EXPORTER_OTLP_LOGS_COMPRESSION="gzip"`,
  },
  {
    id: "vector",
    title: "Vector Shipper (vector.toml)",
    subtitle:
      "Stream Kubernetes pod logs, systemd journals, or Docker stdout into Opsway Log Search with NDJSON batching and gzip compression.",
    code: `[sinks.opsway_logs]
type = "http"
inputs = ["kubernetes_logs"]
uri = "https://logs.opsway.eu/v1/logs"
encoding.codec = "json"
framing.method = "newline_delimited"
compression = "gzip"
auth.strategy = "bearer"
auth.token = "opsway_<YOUR_API_KEY>"`,
  },
  {
    id: "grafana",
    title: "Grafana Loki-Compatible Data Source",
    subtitle:
      "Query Opsway Log Search from Grafana dashboards using LogQL selectors (e.g. {service=\"checkout-service\"} |= \"timeout\").",
    code: `# Grafana -> Connections -> Data Sources -> Add Loki:
URL: https://logs.opsway.eu
Custom HTTP Header:
  Header: Authorization
  Value:  Bearer opsway_<YOUR_API_KEY>
# Supported endpoints: /loki/api/v1/query, /loki/api/v1/query_range`,
  },
];

export function McpIngestionPanel({ onOpenApiKeys }: McpIngestionPanelProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Ignore clipboard restrictions
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="m-0 text-2xl font-semibold text-[#e7e9ee]">
            MCP &amp; Log Ingestion Setup
          </h1>
          <p className="mt-1 mb-0 text-sm text-[#a3aab7]">
            Connect OpenTelemetry, Vector, Grafana Loki, and MCP-compatible AI
            assistants using scoped workspace API keys.
          </p>
        </div>
        {onOpenApiKeys && (
          <button
            type="button"
            onClick={onOpenApiKeys}
            className="px-3.5 py-2 rounded-lg bg-[#5185a5] text-white text-xs font-semibold cursor-pointer"
          >
            Manage API Keys →
          </button>
        )}
      </div>

      <div className="flex flex-col gap-4">
        {SNIPPETS.map((item) => (
          <div
            key={item.id}
            className="rounded-xl bg-[#1d2128] border border-white/[0.09] p-5 flex flex-col gap-3"
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="max-w-3xl">
                <div className="text-sm font-semibold text-[#e7e9ee]">
                  {item.title}
                </div>
                <div className="text-xs text-[#7c8494] mt-0.5">
                  {item.subtitle}
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleCopy(item.id, item.code)}
                className="px-3 py-1.5 rounded-lg border border-white/15 bg-[#161920] text-xs font-medium text-[#e7e9ee] hover:bg-white/[0.06] cursor-pointer"
              >
                {copiedId === item.id ? "Copied ✓" : "Copy Snippet"}
              </button>
            </div>
            <pre className="m-0 p-3.5 rounded-lg bg-[#14171c] border border-white/[0.08] text-[#d5d9e0] text-xs font-mono overflow-x-auto leading-relaxed">
              {item.code}
            </pre>
          </div>
        ))}
      </div>
    </div>
  );
}
