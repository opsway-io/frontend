import {
  Box,
  Button,
  Checkbox,
  Chip,
  Stack,
  Switch,
  Typography,
} from "@mui/joy";
import { FunctionComponent } from "react";
import { IoNotificationsOutline, IoSendOutline } from "react-icons/io5";
import { Link } from "react-router-dom";
import { enqueueSnackbar } from "notistack";
const CHANNEL_OPTIONS = ["email", "slack", "discord", "microsoft_teams", "webhook"] as const;
import { useTestAgentNotification } from "../../../../hooks/suite.query";

const CHANNEL_LABELS: Record<string, string> = {
  email: "Email",
  slack: "Slack",
  microsoft_teams: "Microsoft Teams",
  webhook: "Webhook",
  discord: "Discord",
  telegram: "Telegram",
  sms: "SMS",
  voice: "Voice",
  datadog: "Datadog",
  new_relic: "New Relic",
};

interface AgentNotificationsSectionProps {
  enabled: boolean;
  onEnabledChange: (enabled: boolean) => void;
  channels: string[];
  onChannelsChange: (channels: string[]) => void;
}

export const AgentNotificationsSection: FunctionComponent<AgentNotificationsSectionProps> = ({
  enabled,
  onEnabledChange,
  channels,
  onChannelsChange,
}) => {
  const testNotification = useTestAgentNotification();

  const toggleChannel = (channel: string) => {
    if (channels.includes(channel)) {
      onChannelsChange(channels.filter((c) => c !== channel));
    } else {
      onChannelsChange([...channels, channel]);
    }
  };

  const handleTest = () => {
    if (channels.length === 0) {
      enqueueSnackbar("Select at least one notification channel first", { variant: "warning" });
      return;
    }
    testNotification.mutate(channels, {
      onSuccess: (res) => {
        enqueueSnackbar(
          `Test agent action notification dispatched to: ${res.channels.map((c) => CHANNEL_LABELS[c] || c).join(", ")}`,
          { variant: "success" }
        );
      },
      onError: () => {
        enqueueSnackbar("Failed to send test agent notification", { variant: "error" });
      },
    });
  };

  return (
    <Stack spacing={2}>
      <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1}>
        <Box>
          <Stack direction="row" spacing={1} alignItems="center">
            <IoNotificationsOutline size={18} color="#f59e0b" />
            <Typography level="title-sm" sx={{ fontWeight: 600 }}>
              Action Required Notifications (Opsway Alerts)
            </Typography>
            <Chip size="sm" variant="soft" color={enabled ? "warning" : "neutral"}>
              {enabled ? `${channels.length} channel${channels.length === 1 ? "" : "s"}` : "Off"}
            </Chip>
          </Stack>
          <Typography level="body-xs" textColor="text.secondary" sx={{ mt: 0.5 }}>
            Alert engineers when an autonomous agent pauses in <code>AWAITING_APPROVAL</code> and requires human action.
            Reuses your team&apos;s{" "}
            <Link to="/settings/integrations" style={{ color: "inherit", textDecoration: "underline" }}>
              Opsway Alerts integrations
            </Link>
            .
          </Typography>
        </Box>
        <Switch checked={enabled} onChange={(e) => onEnabledChange(e.target.checked)} />
      </Stack>

      {enabled && (
        <Box
          sx={{
            p: 2,
            borderRadius: "md",
            bgcolor: "background.level1",
            border: "1px solid",
            borderColor: "divider",
          }}
        >
          <Typography level="body-xs" sx={{ fontWeight: 600, mb: 1.5, color: "text.secondary" }}>
            Notification Channels
          </Typography>
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: { xs: "repeat(2, 1fr)", sm: "repeat(3, 1fr)", md: "repeat(5, 1fr)" },
              gap: 1.25,
            }}
          >
            {CHANNEL_OPTIONS.map((channel) => (
              <Checkbox
                key={channel}
                size="sm"
                label={CHANNEL_LABELS[channel] || channel}
                checked={channels.includes(channel)}
                onChange={() => toggleChannel(channel)}
              />
            ))}
          </Box>

          <Stack
            direction={{ xs: "column", sm: "row" }}
            justifyContent="space-between"
            alignItems={{ xs: "flex-start", sm: "center" }}
            spacing={1}
            sx={{ mt: 2, pt: 1.5, borderTop: "1px solid", borderColor: "divider" }}
          >
            <Typography level="body-xs" textColor="text.tertiary">
              Notifications include root cause summary, pending remediation commands, and a direct approval link.
            </Typography>
            <Button
              size="sm"
              variant="outlined"
              color="neutral"
              startDecorator={<IoSendOutline />}
              loading={testNotification.isPending}
              disabled={channels.length === 0}
              onClick={handleTest}
            >
              Send Test Notification
            </Button>
          </Stack>
        </Box>
      )}
    </Stack>
  );
};

export default AgentNotificationsSection;
