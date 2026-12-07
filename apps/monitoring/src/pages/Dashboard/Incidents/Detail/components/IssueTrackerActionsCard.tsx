import { Alert, Box, Button, Link as JoyLink, Stack, Typography } from "@mui/joy";
import { getHubSettingsUrl } from "@opsway/shell";
import { enqueueSnackbar } from "notistack";
import { FunctionComponent, useState } from "react";
import { FaGithub, FaJira } from "react-icons/fa";
import {
  IoCheckmarkCircleOutline,
  IoOpenOutline,
  IoWarningOutline,
} from "react-icons/io5";
import {
  CreatedIncidentIssue,
  IncidentIssueProvider,
} from "../../../../../api/endpoints/incidents";
import SettingsCard from "../../../../../components/SettingsCard/SettingsCard";
import { useCreateIncidentIssue } from "../../../../../hooks/incidents.query";
import { getErrorMessage } from "../../../../../utilities/errors";

interface IssueTrackerActionsCardProps {
  incidentId: number;
}

const IssueTrackerActionsCard: FunctionComponent<
  IssueTrackerActionsCardProps
> = ({ incidentId }) => {
  const { mutateAsync: createIssue, isPending } = useCreateIncidentIssue();
  const [activeProvider, setActiveProvider] =
    useState<IncidentIssueProvider | null>(null);
  const [createdIssues, setCreatedIssues] = useState<CreatedIncidentIssue[]>(
    [],
  );
  const [trackerError, setTrackerError] = useState<string | null>(null);

  const integrationsUrl = getHubSettingsUrl("integrations");

  const handleExport = async (provider: IncidentIssueProvider) => {
    setActiveProvider(provider);
    setTrackerError(null);
    const label = provider === "github" ? "GitHub" : "Jira";

    try {
      const created = await createIssue({ incidentId, provider });
      setCreatedIssues((prev) => [created, ...prev]);
      enqueueSnackbar(
        `${label} issue created${created?.key ? ` (${created.key})` : ""}`,
        { variant: "success" },
      );
    } catch (err) {
      const message = getErrorMessage(
        err,
        `${label} integration is not configured. Configure it in Hub Workspace Settings.`,
      );
      setTrackerError(message);
      enqueueSnackbar(
        `${label} export failed: ${message}. Check Integrations in Hub Workspace Settings.`,
        { variant: "warning" },
      );
    } finally {
      setActiveProvider(null);
    }
  };

  return (
    <SettingsCard
      title="Issue Tracker Export"
      description="Create a linked GitHub or Jira issue pre-filled with this incident's description and root cause analysis."
    >
      <Stack direction="row" spacing={1.5} flexWrap="wrap" useFlexGap>
        <Button
          variant="outlined"
          color="neutral"
          startDecorator={<FaGithub />}
          loading={isPending && activeProvider === "github"}
          disabled={isPending && activeProvider !== "github"}
          onClick={() => handleExport("github")}
        >
          Create GitHub Issue
        </Button>

        <Button
          variant="outlined"
          color="neutral"
          startDecorator={<FaJira />}
          loading={isPending && activeProvider === "jira"}
          disabled={isPending && activeProvider !== "jira"}
          onClick={() => handleExport("jira")}
        >
          Create Jira Issue
        </Button>
      </Stack>

      {createdIssues.length > 0 && (
        <Stack spacing={1}>
          {createdIssues.map((issue, idx) => (
            <Alert
              key={`${issue.provider}-${issue.url}-${idx}`}
              color="success"
              variant="soft"
              startDecorator={<IoCheckmarkCircleOutline size={18} />}
            >
              <Stack
                direction="row"
                spacing={1}
                alignItems="center"
                flexWrap="wrap"
                useFlexGap
              >
                <Typography level="body-sm">
                  Created {issue.provider} issue
                  {issue.key ? ` ${issue.key}` : ""}:
                </Typography>
                <JoyLink
                  href={issue.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  level="body-sm"
                  endDecorator={<IoOpenOutline />}
                >
                  {issue.url}
                </JoyLink>
              </Stack>
            </Alert>
          ))}
        </Stack>
      )}

      {trackerError && (
        <Alert
          color="warning"
          variant="soft"
          startDecorator={<IoWarningOutline size={18} />}
          endDecorator={
            <Button
              size="sm"
              variant="outlined"
              color="warning"
              component="a"
              href={integrationsUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              Hub Integrations ↗
            </Button>
          }
        >
          <Box>
            <Typography level="body-sm">{trackerError}</Typography>
            <Typography level="body-xs" textColor="text.secondary">
              Connect GitHub or Jira in Opsway Hub Workspace Settings to export
              incidents automatically.
            </Typography>
          </Box>
        </Alert>
      )}
    </SettingsCard>
  );
};

export default IssueTrackerActionsCard;
