import {
  Alert,
  Box,
  Button,
  FormControl,
  FormHelperText,
  FormLabel,
  Input,
  Stack,
  Switch,
  Typography,
} from "@mui/joy";
import { getHubBillingUrl } from "@opsway/shell";
import { isAxiosError } from "axios";
import { enqueueSnackbar } from "notistack";
import { FunctionComponent, useState } from "react";
import { Helmet } from "react-helmet";
import {
  IoArrowUpCircleOutline,
  IoInformationCircleOutline,
  IoSaveOutline,
  IoWarningOutline,
} from "react-icons/io5";
import Container from "../../../components/Container/Container";
import Placeholder from "../../../components/Placeholder/Placeholder";
import { Restrict, Role } from "../../../components/Restrict";
import SettingsCard from "../../../components/SettingsCard/SettingsCard";
import {
  useMonitoringSettings,
  useUpdateMonitoringSettings,
} from "../../../hooks/monitoringSettings.query";
import { useCurrentUserRole } from "../../../hooks/user.query";
import { getErrorMessage } from "../../../utilities/errors";

const RETENTION_PRESETS = [7, 30, 90, 180, 365] as const;

interface UpgradeRequiredState {
  message: string;
  upgradeUrl: string;
}

const PoliciesPage: FunctionComponent = () => {
  const currentRole = useCurrentUserRole();
  const isAdmin = Role.ADMIN.equalOrHigher(currentRole);

  const { data: settings, isPending, error } = useMonitoringSettings();
  const { mutateAsync: updateSettings, isPending: isSaving } =
    useUpdateMonitoringSettings();

  const [retentionDraft, setRetentionDraft] = useState<number | null>(null);
  const [weeklyReportDraft, setWeeklyReportDraft] = useState<boolean | null>(
    null,
  );
  const [upgradePrompt, setUpgradePrompt] =
    useState<UpgradeRequiredState | null>(null);

  const retentionDays = retentionDraft ?? settings?.retentionDays ?? 30;
  const weeklyReportEnabled =
    weeklyReportDraft ?? settings?.weeklyReportEnabled ?? true;

  const billingUrl = getHubBillingUrl("monitoring");

  const hasChanges =
    settings != null &&
    (retentionDays !== settings.retentionDays ||
      weeklyReportEnabled !== settings.weeklyReportEnabled);

  const isRetentionValid =
    Number.isInteger(retentionDays) &&
    retentionDays >= 1 &&
    retentionDays <= 365;

  const handleSave = async () => {
    if (!isRetentionValid) {
      enqueueSnackbar("Retention days must be a whole number between 1 and 365.", {
        variant: "warning",
      });
      return;
    }

    setUpgradePrompt(null);

    try {
      await updateSettings({
        retentionDays,
        weeklyReportEnabled,
      });
      setRetentionDraft(null);
      setWeeklyReportDraft(null);
      enqueueSnackbar("Monitoring policies updated", { variant: "success" });
    } catch (err) {
      if (isAxiosError(err)) {
        const status = err.response?.status;
        const data = err.response?.data as
          | { code?: string; message?: string; upgradeUrl?: string }
          | undefined;
        if (status === 402 || data?.code === "UPGRADE_REQUIRED") {
          const message =
            data?.message ||
            "The selected telemetry retention period exceeds your current plan limit. Upgrade in Opsway Hub to unlock longer retention.";
          const upgradeUrl = data?.upgradeUrl || billingUrl;
          setUpgradePrompt({ message, upgradeUrl });
          enqueueSnackbar(message, { variant: "warning" });
          return;
        }
      }

      enqueueSnackbar(
        getErrorMessage(err, "Failed to update monitoring policies"),
        { variant: "error" },
      );
    }
  };

  if (isPending) {
    return (
      <Container
        header="Retention & Policies"
        description="Configure telemetry data retention and automated SLA reporting for your workspace."
      >
        <Placeholder />
      </Container>
    );
  }

  return (
    <>
      <Helmet>
        <title>Retention & Policies</title>
      </Helmet>

      <Container
        header="Retention & Policies"
        description="Configure telemetry data retention and automated SLA reporting for your workspace."
        error={
          error
            ? getErrorMessage(error, "Failed to load monitoring policies.")
            : undefined
        }
      >
        {upgradePrompt && (
          <Alert
            color="warning"
            variant="soft"
            startDecorator={<IoWarningOutline size={20} />}
            endDecorator={
              <Button
                size="sm"
                color="warning"
                variant="solid"
                component="a"
                href={upgradePrompt.upgradeUrl}
                target="_blank"
                rel="noopener noreferrer"
                startDecorator={<IoArrowUpCircleOutline />}
              >
                Upgrade Plan
              </Button>
            }
          >
            <Box>
              <Typography level="title-sm" color="warning">
                Plan limit reached
              </Typography>
              <Typography level="body-sm">{upgradePrompt.message}</Typography>
            </Box>
          </Alert>
        )}

        <SettingsCard
          title="Telemetry Retention"
          description="Control how long probe checks, latency metrics, and telemetry events are retained in ClickHouse."
        >
          <FormControl>
            <FormLabel>Quick Presets</FormLabel>
            <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
              {RETENTION_PRESETS.map((days) => (
                <Button
                  key={days}
                  size="sm"
                  variant={retentionDays === days ? "solid" : "outlined"}
                  color={retentionDays === days ? "primary" : "neutral"}
                  disabled={!isAdmin}
                  onClick={() => {
                    setRetentionDraft(days);
                    setUpgradePrompt(null);
                  }}
                >
                  {days} days
                </Button>
              ))}
            </Stack>
          </FormControl>

          <FormControl sx={{ maxWidth: 280 }} error={!isRetentionValid}>
            <FormLabel>Retention Period (days)</FormLabel>
            <Input
              type="number"
              value={retentionDays}
              disabled={!isAdmin}
              slotProps={{
                input: {
                  min: 1,
                  max: 365,
                  step: 1,
                },
              }}
              onChange={(e) => {
                const parsed = Number.parseInt(e.target.value, 10);
                setRetentionDraft(Number.isNaN(parsed) ? 0 : parsed);
                setUpgradePrompt(null);
              }}
              endDecorator={
                <Typography level="body-xs" textColor="text.tertiary">
                  days
                </Typography>
              }
            />
            <FormHelperText>
              Choose between 1 and 365 days depending on your Monitoring plan.
            </FormHelperText>
          </FormControl>

          <Alert
            color="neutral"
            variant="soft"
            startDecorator={<IoInformationCircleOutline size={18} />}
            endDecorator={
              <Button
                size="sm"
                variant="outlined"
                color="neutral"
                component="a"
                href={billingUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                Manage Plan ↗
              </Button>
            }
          >
            <Typography level="body-sm" textColor="text.secondary">
              Maximum retention windows are governed by your Opsway Monitoring
              plan in Opsway Hub.
            </Typography>
          </Alert>
        </SettingsCard>

        <SettingsCard
          title="Weekly SLA Digest"
          description="Send a recurring weekly email digest summarizing monitor uptime, latency, and incidents."
          actions={
            <Restrict min={Role.ADMIN}>
              <Button
                startDecorator={<IoSaveOutline />}
                loading={isSaving}
                disabled={!hasChanges || !isRetentionValid}
                onClick={handleSave}
              >
                Save Policies
              </Button>
            </Restrict>
          }
        >
          <Stack
            direction="row"
            justifyContent="space-between"
            alignItems="center"
            spacing={2}
          >
            <Box>
              <Typography level="title-sm">
                Enable weekly SLA summary email digest
              </Typography>
              <Typography level="body-sm" textColor="text.secondary">
                Automatically delivers a weekly executive uptime and incident
                summary to workspace administrators.
              </Typography>
            </Box>
            <Switch
              checked={weeklyReportEnabled}
              disabled={!isAdmin}
              onChange={(e) => setWeeklyReportDraft(e.target.checked)}
              aria-label="Enable weekly SLA summary email digest"
            />
          </Stack>

          {!isAdmin && (
            <Typography level="body-xs" textColor="text.tertiary">
              Only workspace admins can modify monitoring retention and
              reporting policies.
            </Typography>
          )}
        </SettingsCard>
      </Container>
    </>
  );
};

export default PoliciesPage;
