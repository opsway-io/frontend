import { Alert, Box, Button, Typography } from "@mui/joy";
import moment from "moment";
import { FunctionComponent } from "react";
import {
  IoCheckmark,
  IoCheckmarkCircleOutline,
  IoWarningOutline,
} from "react-icons/io5";
import { GetIncidentResponse } from "../../../../../api/endpoints/incidents";
import { useAcknowledgeIncident } from "../../../../../hooks/incidents.query";
import PreformattedBlock from "./PreformattedBlock";

interface ResolvedIncidentBannerProps {
  incident: GetIncidentResponse;
}

const ResolvedIncidentBanner: FunctionComponent<
  ResolvedIncidentBannerProps
> = ({ incident }) => {
  const acknowledgeIncident = useAcknowledgeIncident();
  const needsAck = !incident.acknowledged && !incident.resolvedBy;
  const color = needsAck ? "warning" : "success";

  return (
    <Alert
      color={color}
      variant="soft"
      startDecorator={
        needsAck ? (
          <IoWarningOutline size={20} />
        ) : (
          <IoCheckmarkCircleOutline size={20} />
        )
      }
      sx={{ alignItems: "flex-start", flexWrap: { xs: "wrap", sm: "nowrap" } }}
      endDecorator={
        needsAck ? (
          <Button
            variant="solid"
            color="warning"
            startDecorator={<IoCheckmark />}
            loading={acknowledgeIncident.isPending}
            onClick={() =>
              acknowledgeIncident.mutate({ incidentId: incident.id })
            }
          >
            Acknowledge
          </Button>
        ) : undefined
      }
    >
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography level="title-sm" color={color} sx={{ mb: 0.5 }}>
          {needsAck
            ? `Auto-resolved (Awaiting Acknowledgment): ${incident.title}`
            : `Resolved Incident: ${incident.title}`}
        </Typography>
        <Typography level="body-sm" color={color} component="div">
          {incident.description && (
            <PreformattedBlock monospace>
              {incident.description}
            </PreformattedBlock>
          )}
          This incident occurred on {moment(incident.createdAt).format("LLL")}{" "}
          and was resolved{" "}
          {incident.resolvedBy
            ? `by ${incident.resolvedBy.displayName} `
            : "(auto-resolved) "}
          {incident.resolvedAt
            ? `on ${moment(incident.resolvedAt).format("LLL")}`
            : ""}
          .
          {needsAck &&
            " Acknowledge this incident to move it from Requires Attention to History."}
        </Typography>
      </Box>
    </Alert>
  );
};

export default ResolvedIncidentBanner;
