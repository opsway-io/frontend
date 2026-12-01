import { Alert, Box, Button, Typography } from "@mui/joy";
import { FunctionComponent } from "react";
import { IoWarningOutline } from "react-icons/io5";
import { Link, useLocation } from "react-router-dom";
import { useTeamUsage } from "../../hooks/suite.query";
import { getSubdomainMode } from "../../routes/subdomain";

/**
 * Global top banner shown across the dashboard when an active product enters GRACE or THROTTLED state.
 * Hidden on /billing since the user is already viewing quotas and plan controls.
 */
const QuotaBanner: FunctionComponent = () => {
  const location = useLocation();
  const { data: usage } = useTeamUsage("current_cycle");

  if (location.pathname.startsWith("/billing")) return null;

  const subdomainMode = getSubdomainMode();
  const scopedProduct =
    subdomainMode === "monitoring"
      ? "monitoring"
      : subdomainMode === "agent-context"
        ? "pantomath"
        : null;

  const activeAlerts = (usage?.enforcement ?? []).filter(
    (e) =>
      (e.state === "THROTTLED" || e.state === "GRACE") &&
      (!scopedProduct || e.product === scopedProduct),
  );

  if (activeAlerts.length === 0) return null;

  const isThrottled = activeAlerts.some((e) => e.state === "THROTTLED");
  const primary = activeAlerts.find((e) => e.state === "THROTTLED") ?? activeAlerts[0];

  return (
    <Alert
      color={isThrottled ? "danger" : "warning"}
      variant="soft"
      startDecorator={<IoWarningOutline size={18} />}
      sx={{
        borderRadius: 0,
        borderBottom: "1px solid",
        borderColor: isThrottled ? "danger.outlinedBorder" : "warning.outlinedBorder",
        py: 1,
        px: { xs: 1.5, sm: 2.5 },
        flexWrap: { xs: "wrap", sm: "nowrap" },
        gap: 1,
      }}
      endDecorator={
        <Button
          size="sm"
          variant="solid"
          color={isThrottled ? "danger" : "warning"}
          component={Link}
          to="/billing"
          sx={{ flexShrink: 0 }}
        >
          Manage Usage &amp; Plan
        </Button>
      }
    >
      <Box>
        <Typography level="title-sm">
          {primary.label} quota {isThrottled ? "exceeded" : "in grace period"}
          {primary.state === "GRACE" && primary.graceHoursRemaining !== undefined
            ? ` (${primary.graceHoursRemaining}h remaining)`
            : ""}
          {activeAlerts.length > 1 ? ` (+${activeAlerts.length - 1} more)` : ""}
        </Typography>
        <Typography level="body-xs">
          {primary.behaviorSummary}
          {primary.topConsumerHint ? ` · ${primary.topConsumerHint}` : ""}
        </Typography>
      </Box>
    </Alert>
  );
};

export default QuotaBanner;
