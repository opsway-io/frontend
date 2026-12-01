import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { Incident } from "../../../api/endpoints/incidents";
import IncidentsPage, { isUnacknowledgedAutoResolved } from "./IncidentsPage";

const mockAckMutate = vi.fn();

const activeIncident: Incident = {
  id: 1,
  teamId: 1,
  monitorId: 10,
  title: "Active Outage",
  description: "Down",
  resolved: false,
  acknowledged: false,
  createdAt: "2026-12-01T10:00:00Z",
  updatedAt: "2026-12-01T10:00:00Z",
};

const autoResolvedUnacked: Incident = {
  id: 2,
  teamId: 1,
  monitorId: 10,
  title: "Transient Spike",
  description: "Auto-recovered",
  resolved: true,
  resolvedAt: "2026-12-01T10:05:00Z",
  acknowledged: false,
  createdAt: "2026-12-01T10:02:00Z",
  updatedAt: "2026-12-01T10:05:00Z",
};

const autoResolvedAcked: Incident = {
  id: 3,
  teamId: 1,
  monitorId: 10,
  title: "Acknowledged Past Spike",
  description: "Recovered and acked",
  resolved: true,
  resolvedAt: "2026-12-01T09:05:00Z",
  acknowledged: true,
  acknowledgedBy: { id: 1, displayName: "Teis", email: "teis@opsway.eu" },
  createdAt: "2026-12-01T09:00:00Z",
  updatedAt: "2026-12-01T09:05:00Z",
};

vi.mock("../../../hooks/incidents.query", () => ({
  useIncidents: (resolved?: boolean) => ({
    data: {
      incidents: resolved
        ? [autoResolvedUnacked, autoResolvedAcked]
        : [activeIncident],
    },
  }),
  useAcknowledgeIncident: () => ({
    mutate: mockAckMutate,
    isPending: false,
    variables: undefined,
  }),
  useIncidentAnalytics: () => ({
    data: {
      windowDays: 30,
      totalIncidents: 3,
      resolvedIncidents: 2,
      acknowledgedIncidents: 1,
      mttrSeconds: 1800,
      mttaSeconds: 600,
      mtbfSeconds: 864000,
      incidentRatePerDay: 0.1,
      doraRating: "ELITE",
    },
  }),
}));

vi.mock("../../../hooks/monitors.query", () => ({
  useMonitors: () => ({
    data: { monitors: [{ id: 10, name: "API Gateway" }] },
  }),
}));

describe("IncidentsPage auto-acknowledge workflow", () => {
  it("identifies unacknowledged auto-resolved incidents", () => {
    expect(isUnacknowledgedAutoResolved(activeIncident)).toBe(false);
    expect(isUnacknowledgedAutoResolved(autoResolvedUnacked)).toBe(true);
    expect(isUnacknowledgedAutoResolved(autoResolvedAcked)).toBe(false);
  });

  it("keeps auto-resolved unacknowledged incidents in Requires Attention until acknowledged", () => {
    render(
      <MemoryRouter>
        <IncidentsPage />
      </MemoryRouter>,
    );

    expect(screen.getByText("Active Outage")).toBeInTheDocument();
    expect(screen.getByText("Transient Spike")).toBeInTheDocument();
    expect(screen.getByText("Autoresolved · Needs Ack")).toBeInTheDocument();
    expect(
      screen.queryByText("Acknowledged Past Spike"),
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: /History/i }));
    expect(screen.getByText("Acknowledged Past Spike")).toBeInTheDocument();
    expect(screen.queryByText("Transient Spike")).not.toBeInTheDocument();
  });
});
