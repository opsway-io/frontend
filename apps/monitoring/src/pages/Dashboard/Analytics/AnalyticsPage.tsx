import {
  Box,
  Button,
  ButtonGroup,
  Card,
  Chip,
  Grid,
  LinearProgress,
  Stack,
  Typography,
} from "@mui/joy";
import moment from "moment";
import { FunctionComponent, useState } from "react";
import { Helmet } from "react-helmet";
import { IoArrowForwardOutline, IoStatsChartOutline } from "react-icons/io5";
import { NavLink } from "react-router-dom";
import Container from "../../../components/Container/Container";
import Placeholder from "../../../components/Placeholder/Placeholder";
import { useIncidentAnalytics } from "../../../hooks/incidents.query";
import { getErrorMessage } from "../../../utilities/errors";

const ANALYTICS_WINDOWS = [
  { label: "7d", days: 7 },
  { label: "30d", days: 30 },
  { label: "90d", days: 90 },
  { label: "365d", days: 365 },
] as const;

type DoraRating = "ELITE" | "HIGH" | "MEDIUM" | "LOW";

const formatDuration = (seconds: number): string => {
  if (!seconds || seconds <= 0) return "—";
  if (seconds < 60) return `${Math.round(seconds)}s`;
  return moment.duration(seconds, "seconds").humanize();
};

const ratingMeta = (
  rating: DoraRating,
): {
  color: "success" | "primary" | "warning" | "danger";
  benchmark: string;
} => {
  switch (rating) {
    case "ELITE":
      return {
        color: "success",
        benchmark: "Mean time to recovery under 1 hour (or zero incidents).",
      };
    case "HIGH":
      return {
        color: "primary",
        benchmark: "Mean time to recovery under 24 hours.",
      };
    case "MEDIUM":
      return {
        color: "warning",
        benchmark: "Mean time to recovery between 1 day and 1 week.",
      };
    default:
      return {
        color: "danger",
        benchmark: "Mean time to recovery exceeds 1 week.",
      };
  }
};

const AnalyticsPage: FunctionComponent = () => {
  const [days, setDays] = useState<number>(30);
  const { data, isPending, error } = useIncidentAnalytics(days);

  const totalIncidents = data?.totalIncidents ?? 0;
  const resolvedIncidents = data?.resolvedIncidents ?? 0;
  const acknowledgedIncidents = data?.acknowledgedIncidents ?? 0;
  const openIncidents = Math.max(0, totalIncidents - resolvedIncidents);

  const resolvedPct =
    totalIncidents > 0
      ? Math.round((resolvedIncidents / totalIncidents) * 100)
      : 100;
  const acknowledgedPct =
    totalIncidents > 0
      ? Math.round((acknowledgedIncidents / totalIncidents) * 100)
      : 100;

  const meta = data ? ratingMeta(data.doraRating) : null;

  return (
    <>
      <Helmet>
        <title>DORA Analytics</title>
      </Helmet>

      <Container
        header="DORA Analytics"
        description="Track incident response velocity, recovery reliability, and DORA performance ratings."
        secondaryActions={[
          <ButtonGroup
            key="window-selector"
            size="sm"
            variant="outlined"
            color="neutral"
            aria-label="Analytics time window"
          >
            {ANALYTICS_WINDOWS.map((option) => (
              <Button
                key={option.days}
                variant={days === option.days ? "solid" : "outlined"}
                color={days === option.days ? "primary" : "neutral"}
                onClick={() => setDays(option.days)}
              >
                {option.label}
              </Button>
            ))}
          </ButtonGroup>,
          <Button
            key="view-incidents"
            size="sm"
            variant="outlined"
            color="neutral"
            component={NavLink}
            to="/incidents"
            endDecorator={<IoArrowForwardOutline />}
          >
            View Incidents
          </Button>,
        ]}
        error={
          error
            ? getErrorMessage(error, "Failed to load DORA analytics.")
            : undefined
        }
      >
        {isPending ? (
          <Placeholder />
        ) : data && meta ? (
          <Stack spacing={2.5}>
            <Card variant="outlined" sx={{ p: { xs: 2, md: 3 } }}>
              <Stack
                direction={{ xs: "column", sm: "row" }}
                justifyContent="space-between"
                alignItems={{ xs: "flex-start", sm: "center" }}
                spacing={2}
              >
                <Stack spacing={0.5}>
                  <Stack direction="row" spacing={1} alignItems="center">
                    <IoStatsChartOutline size={20} />
                    <Typography level="title-lg">
                      DORA Performance Rating
                    </Typography>
                  </Stack>
                  <Typography level="body-sm" textColor="text.secondary">
                    {meta.benchmark}
                  </Typography>
                </Stack>

                <Stack direction="row" spacing={1.5} alignItems="center">
                  <Typography level="body-xs" textColor="text.tertiary">
                    Last {data.windowDays} days
                  </Typography>
                  <Chip size="lg" variant="soft" color={meta.color}>
                    DORA {data.doraRating}
                  </Chip>
                </Stack>
              </Stack>
            </Card>

            <Grid container spacing={2}>
              <Grid xs={12} sm={6} md={3}>
                <Card variant="outlined">
                  <Typography level="body-xs" textColor="text.tertiary">
                    MTTR (Mean Time to Recovery)
                  </Typography>
                  <Typography level="h3">
                    {formatDuration(data.mttrSeconds)}
                  </Typography>
                  <Typography level="body-xs" textColor="text.secondary">
                    Average time from trigger to resolution
                  </Typography>
                </Card>
              </Grid>

              <Grid xs={12} sm={6} md={3}>
                <Card variant="outlined">
                  <Typography level="body-xs" textColor="text.tertiary">
                    MTTA (Mean Time to Acknowledge)
                  </Typography>
                  <Typography level="h3">
                    {formatDuration(data.mttaSeconds)}
                  </Typography>
                  <Typography level="body-xs" textColor="text.secondary">
                    Average time until first responder ack
                  </Typography>
                </Card>
              </Grid>

              <Grid xs={12} sm={6} md={3}>
                <Card variant="outlined">
                  <Typography level="body-xs" textColor="text.tertiary">
                    MTBF (Mean Time Between Failures)
                  </Typography>
                  <Typography level="h3">
                    {formatDuration(data.mtbfSeconds)}
                  </Typography>
                  <Typography level="body-xs" textColor="text.secondary">
                    Average reliability interval across window
                  </Typography>
                </Card>
              </Grid>

              <Grid xs={12} sm={6} md={3}>
                <Card variant="outlined">
                  <Typography level="body-xs" textColor="text.tertiary">
                    Incident Rate
                  </Typography>
                  <Typography level="h3">
                    {data.incidentRatePerDay}
                    <Typography level="body-sm" textColor="text.tertiary">
                      {" "}
                      / day
                    </Typography>
                  </Typography>
                  <Typography level="body-xs" textColor="text.secondary">
                    {totalIncidents} total{" "}
                    {totalIncidents === 1 ? "incident" : "incidents"} in{" "}
                    {data.windowDays}d
                  </Typography>
                </Card>
              </Grid>
            </Grid>

            <Card variant="outlined" sx={{ p: { xs: 2, md: 3 } }}>
              <Stack spacing={2}>
                <Stack
                  direction={{ xs: "column", sm: "row" }}
                  justifyContent="space-between"
                  alignItems={{ xs: "flex-start", sm: "center" }}
                  spacing={1}
                >
                  <Box>
                    <Typography level="title-md">
                      Incident Resolution Breakdown
                    </Typography>
                    <Typography level="body-sm" textColor="text.secondary">
                      Status distribution of incidents recorded during the
                      selected {data.windowDays}-day window.
                    </Typography>
                  </Box>
                  <Button
                    size="sm"
                    variant="soft"
                    color="neutral"
                    component={NavLink}
                    to="/incidents"
                    endDecorator={<IoArrowForwardOutline />}
                  >
                    Open Incident Feed
                  </Button>
                </Stack>

                <Grid container spacing={2}>
                  <Grid xs={12} sm={4}>
                    <Card variant="soft" color="neutral" size="sm">
                      <Typography level="body-xs" textColor="text.tertiary">
                        Total Incidents
                      </Typography>
                      <Typography level="h4">{totalIncidents}</Typography>
                      <Typography level="body-xs" textColor="text.secondary">
                        {openIncidents} currently open
                      </Typography>
                    </Card>
                  </Grid>

                  <Grid xs={12} sm={4}>
                    <Card variant="soft" color="success" size="sm">
                      <Typography level="body-xs" textColor="text.tertiary">
                        Resolved
                      </Typography>
                      <Typography level="h4">
                        {resolvedIncidents}{" "}
                        <Typography level="body-xs" textColor="text.secondary">
                          ({resolvedPct}%)
                        </Typography>
                      </Typography>
                      <LinearProgress
                        determinate
                        value={resolvedPct}
                        color="success"
                        size="sm"
                        sx={{ mt: 0.5 }}
                      />
                    </Card>
                  </Grid>

                  <Grid xs={12} sm={4}>
                    <Card variant="soft" color="primary" size="sm">
                      <Typography level="body-xs" textColor="text.tertiary">
                        Acknowledged
                      </Typography>
                      <Typography level="h4">
                        {acknowledgedIncidents}{" "}
                        <Typography level="body-xs" textColor="text.secondary">
                          ({acknowledgedPct}%)
                        </Typography>
                      </Typography>
                      <LinearProgress
                        determinate
                        value={acknowledgedPct}
                        color="primary"
                        size="sm"
                        sx={{ mt: 0.5 }}
                      />
                    </Card>
                  </Grid>
                </Grid>
              </Stack>
            </Card>
          </Stack>
        ) : (
          <Typography level="body-sm" textColor="text.secondary">
            No analytics data available for the selected window.
          </Typography>
        )}
      </Container>
    </>
  );
};

export default AnalyticsPage;
