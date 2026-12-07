import { Button, Sheet, Stack, Textarea, Typography } from "@mui/joy";
import { enqueueSnackbar } from "notistack";
import { FunctionComponent, useState } from "react";
import {
  IoCreateOutline,
  IoDocumentTextOutline,
  IoSaveOutline,
} from "react-icons/io5";
import { GetIncidentResponse } from "../../../../../api/endpoints/incidents";
import { Restrict, Role } from "../../../../../components/Restrict";
import SettingsCard from "../../../../../components/SettingsCard/SettingsCard";
import { usePatchIncidentRootCause } from "../../../../../hooks/incidents.query";
import { getErrorMessage } from "../../../../../utilities/errors";

interface PostmortemCardProps {
  incident: GetIncidentResponse;
}

const PostmortemCard: FunctionComponent<PostmortemCardProps> = ({
  incident,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(incident.rootCauseAnalysis ?? "");
  const { mutateAsync: patchRootCause, isPending } =
    usePatchIncidentRootCause();

  const handleStartEditing = () => {
    setDraft(incident.rootCauseAnalysis ?? "");
    setIsEditing(true);
  };

  const handleSave = async () => {
    try {
      await patchRootCause({
        incidentId: incident.id,
        rootCauseAnalysis: draft.trim(),
      });
      setIsEditing(false);
      enqueueSnackbar("Postmortem & root cause analysis saved", {
        variant: "success",
      });
    } catch (err) {
      enqueueSnackbar(
        getErrorMessage(err, "Failed to save postmortem analysis"),
        { variant: "error" },
      );
    }
  };

  const handleCancel = () => {
    setDraft(incident.rootCauseAnalysis ?? "");
    setIsEditing(false);
  };

  return (
    <SettingsCard
      title={
        <Stack direction="row" spacing={1} alignItems="center">
          <IoDocumentTextOutline />
          <span>Postmortem & Root Cause Analysis</span>
        </Stack>
      }
      description="Document root cause findings, customer impact, and follow-up remediation items."
      headerAction={
        !isEditing ? (
          <Restrict min={Role.ADMIN}>
            <Button
              size="sm"
              variant="outlined"
              color="neutral"
              startDecorator={<IoCreateOutline />}
              onClick={handleStartEditing}
            >
              {incident.rootCauseAnalysis ? "Edit Postmortem" : "Add Postmortem"}
            </Button>
          </Restrict>
        ) : undefined
      }
      actions={
        isEditing ? (
          <Restrict min={Role.ADMIN}>
            <Button
              variant="outlined"
              color="neutral"
              onClick={handleCancel}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button
              startDecorator={<IoSaveOutline />}
              loading={isPending}
              onClick={handleSave}
            >
              Save Postmortem
            </Button>
          </Restrict>
        ) : undefined
      }
    >
      {isEditing ? (
        <Textarea
          minRows={5}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={
            "Summary of impact...\n\nRoot cause...\n\nRemediation & action items..."
          }
          aria-label="Postmortem and root cause analysis"
        />
      ) : incident.rootCauseAnalysis ? (
        <Sheet
          variant="soft"
          color="neutral"
          sx={{
            p: 2,
            borderRadius: "md",
            whiteSpace: "pre-wrap",
            wordBreak: "break-word",
          }}
        >
          <Typography level="body-sm">{incident.rootCauseAnalysis}</Typography>
        </Sheet>
      ) : (
        <Typography level="body-sm" textColor="text.tertiary">
          No postmortem or root cause analysis has been recorded for this
          incident yet.
        </Typography>
      )}
    </SettingsCard>
  );
};

export default PostmortemCard;
