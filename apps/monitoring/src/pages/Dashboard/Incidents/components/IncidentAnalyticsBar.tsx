import { Card, Chip, Grid, Stack, Typography } from "@mui/joy";
import moment from "moment";
import { FunctionComponent } from "react";
import { useIncidentAnalytics } from "../../../../hooks/incidents.query";

const formatDuration = (seconds: number): string => {
  if (!seconds || seconds <= 0) return "—";
  if (seconds < 60) return `${Math.round(seconds)}s`;
  return moment.duration(seconds, "seconds").humanize();
};

const ratingColor = (
  rating: "ELITE" | "HIGH" | "MEDIUM" | "LOW",
): "success" | "primary" | "warning" | "danger" => {
  switch (rating) {
    case "ELITE":
      return "success";
    case "HIGH":
      return "primary";
    case "MEDIUM":
      return "warning";
    default:
      return "danger";
  }
};

const IncidentAnalyticsBar: FunctionComponent = () => {
  const { data } = useIncidentAnalytics(30);

  if (!data) return null;

  return (
    <Grid container spacing={2}>
      <Grid xs={12} sm={6} md={3}>
        <Card variant="outlined" size="sm">
          <Typography level="body-xs" textColor="text.tertiary">
            MTTR (30d)
          </Typography>
          <Stack
            direction="row"
            spacing={1}
            alignItems="center"
            justifyContent="space-between"
          >
            <Typography level="h4">
              {formatDuration(data.mttrSeconds)}
            </Typography>
            <Chip
              size="sm"
              variant="soft"
              color={ratingColor(data.doraRating)}
            >
              DORA {data.doraRating}
            </Chip>
          </Stack>
        </Card>
      </Grid>

      <Grid xs={12} sm={6} md={3}>
        <Card variant="outlined" size="sm">
          <Typography level="body-xs" textColor="text.tertiary">
            MTTA (30d)
          </Typography>
          <Typography level="h4">{formatDuration(data.mttaSeconds)}</Typography>
        </Card>
      </Grid>

      <Grid xs={12} sm={6} md={3}>
        <Card variant="outlined" size="sm">
          <Typography level="body-xs" textColor="text.tertiary">
            MTBF (30d)
          </Typography>
          <Typography level="h4">{formatDuration(data.mtbfSeconds)}</Typography>
        </Card>
      </Grid>

      <Grid xs={12} sm={6} md={3}>
        <Card variant="outlined" size="sm">
          <Typography level="body-xs" textColor="text.tertiary">
            Incidents (30d)
          </Typography>
          <Typography level="h4">
            {data.totalIncidents}{" "}
            <Typography level="body-xs" textColor="text.tertiary">
              ({data.incidentRatePerDay}/day)
            </Typography>
          </Typography>
        </Card>
      </Grid>
    </Grid>
  );
};

export default IncidentAnalyticsBar;
