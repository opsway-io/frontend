import { CssVarsProvider } from "@mui/joy";
import { JoyTheme } from "@opsway/ui";
import { fireEvent, render, screen } from "@testing-library/react";
import { BrowserRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useIncidentAnalytics } from "../../../hooks/incidents.query";
import AnalyticsPage from "./AnalyticsPage";

vi.mock("../../../hooks/incidents.query", () => ({
  useIncidentAnalytics: vi.fn(),
}));

if (!window.matchMedia) {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }));
}

const renderPage = () =>
  render(
    <CssVarsProvider theme={JoyTheme} defaultMode="dark">
      <BrowserRouter>
        <AnalyticsPage />
      </BrowserRouter>
    </CssVarsProvider>,
  );

describe("AnalyticsPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders DORA metrics and switches time windows", () => {
    vi.mocked(useIncidentAnalytics).mockImplementation((days = 30) => ({
      data: {
        windowDays: days,
        totalIncidents: 6,
        resolvedIncidents: 5,
        acknowledgedIncidents: 6,
        mttrSeconds: 900,
        mttaSeconds: 120,
        mtbfSeconds: 432000,
        incidentRatePerDay: 0.2,
        doraRating: "ELITE",
      },
      isPending: false,
      error: null,
    }) as any);

    renderPage();

    expect(screen.getByText("DORA Analytics")).toBeInTheDocument();
    expect(screen.getByText("DORA ELITE")).toBeInTheDocument();
    expect(screen.getByText("Last 30 days")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "90d" }));
    expect(useIncidentAnalytics).toHaveBeenLastCalledWith(90);
    expect(screen.getByText("Last 90 days")).toBeInTheDocument();
  });
});
