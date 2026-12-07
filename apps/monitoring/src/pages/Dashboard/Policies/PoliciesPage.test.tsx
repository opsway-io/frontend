import { CssVarsProvider } from "@mui/joy";
import { JoyTheme } from "@opsway/ui";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { AxiosError } from "axios";
import { BrowserRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  useMonitoringSettings,
  useUpdateMonitoringSettings,
} from "../../../hooks/monitoringSettings.query";
import { useCurrentUserRole } from "../../../hooks/user.query";
import PoliciesPage from "./PoliciesPage";

vi.mock("../../../hooks/monitoringSettings.query", () => ({
  useMonitoringSettings: vi.fn(),
  useUpdateMonitoringSettings: vi.fn(),
}));

vi.mock("../../../hooks/user.query", () => ({
  useCurrentUserRole: vi.fn(),
}));

vi.mock("notistack", () => ({
  enqueueSnackbar: vi.fn(),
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
        <PoliciesPage />
      </BrowserRouter>
    </CssVarsProvider>,
  );

describe("PoliciesPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useCurrentUserRole).mockReturnValue("ADMIN");
  });

  it("renders retention presets and weekly digest toggle", () => {
    vi.mocked(useMonitoringSettings).mockReturnValue({
      data: { teamId: 1, retentionDays: 30, weeklyReportEnabled: true },
      isPending: false,
      error: null,
    } as any);
    vi.mocked(useUpdateMonitoringSettings).mockReturnValue({
      mutateAsync: vi.fn(),
      isPending: false,
    } as any);

    renderPage();

    expect(screen.getByText("Retention & Policies")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "90 days" })).toBeInTheDocument();
    expect(
      screen.getByText("Enable weekly SLA summary email digest"),
    ).toBeInTheDocument();
  });

  it("shows an upgrade prompt linking to Hub Billing on 402 UPGRADE_REQUIRED", async () => {
    const axiosErr = new AxiosError("Payment Required");
    (axiosErr as any).response = {
      status: 402,
      data: {
        code: "UPGRADE_REQUIRED",
        message: "Retention exceeds your plan limit (30 days).",
        upgradeUrl: "https://my.opsway.eu/billing?product=monitoring",
      },
    };

    const mutateAsync = vi.fn().mockRejectedValue(axiosErr);
    vi.mocked(useMonitoringSettings).mockReturnValue({
      data: { teamId: 1, retentionDays: 30, weeklyReportEnabled: true },
      isPending: false,
      error: null,
    } as any);
    vi.mocked(useUpdateMonitoringSettings).mockReturnValue({
      mutateAsync,
      isPending: false,
    } as any);

    renderPage();

    fireEvent.click(screen.getByRole("button", { name: "365 days" }));
    fireEvent.click(screen.getByRole("button", { name: "Save Policies" }));

    await waitFor(() => {
      expect(screen.getByText("Plan limit reached")).toBeInTheDocument();
    });
    expect(
      screen.getByRole("link", { name: /Upgrade Plan/i }),
    ).toHaveAttribute("href", "https://my.opsway.eu/billing?product=monitoring");
  });
});
