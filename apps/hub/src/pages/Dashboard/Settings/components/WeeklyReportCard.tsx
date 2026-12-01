import { Button, FormControl, FormHelperText, FormLabel, Stack, Switch, Typography } from "@mui/joy";
import { enqueueSnackbar } from "notistack";
import { FormEvent, FunctionComponent, useState } from "react";
import { IGetTeamResponse } from "../../../../api/endpoints/teams";
import SettingsCard from "../../../../components/SettingsCard/SettingsCard";
import { useMutateCurrentTeam } from "../../../../hooks/team.query";
import { toTeamUpdateRequest } from "../teamUpdateRequest";

interface WeeklyReportCardProps {
  team: IGetTeamResponse;
}

const WeeklyReportCard: FunctionComponent<WeeklyReportCardProps> = ({ team }) => {
  const { mutate, isPending } = useMutateCurrentTeam();
  const initialEnabled = team.weeklyReportEnabled !== false;
  const [enabled, setEnabled] = useState<boolean>(initialEnabled);

  const changed = enabled !== initialEnabled;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!changed) return;

    mutate(toTeamUpdateRequest(team, { weeklyReportEnabled: enabled }), {
      onSuccess: () => {
        enqueueSnackbar("Weekly email report preference saved", {
          variant: "success",
        });
      },
      onError: () => {
        enqueueSnackbar("Failed to save weekly report preference", {
          variant: "error",
        });
      },
    });
  };

  return (
    <form onSubmit={handleSubmit}>
      <SettingsCard
        title="Weekly summary email"
        description="Control whether workspace members receive automated weekly reliability, incident, and log volume digests."
        actions={
          <Button type="submit" disabled={!changed} loading={isPending}>
            Save
          </Button>
        }
      >
        <FormControl>
          <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={2}>
            <Stack spacing={0.25}>
              <FormLabel sx={{ mb: 0 }}>Send weekly reliability digest</FormLabel>
              <Typography level="body-xs" textColor="text.tertiary">
                Delivered every Monday morning to active workspace members.
              </Typography>
            </Stack>
            <Switch
              checked={enabled}
              onChange={(e) => setEnabled(e.target.checked)}
              aria-label="Send weekly reliability digest"
            />
          </Stack>
          <FormHelperText>
            Individual members can still manage real-time alert rules under Account → Notifications.
          </FormHelperText>
        </FormControl>
      </SettingsCard>
    </form>
  );
};

export default WeeklyReportCard;
