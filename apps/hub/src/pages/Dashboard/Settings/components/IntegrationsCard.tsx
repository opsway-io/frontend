import {
  Alert,
  Button,
  FormControl,
  FormHelperText,
  FormLabel,
  Input,
  Stack,
  Typography,
} from "@mui/joy";
import { isAxiosError } from "axios";
import { enqueueSnackbar } from "notistack";
import { FormEvent, FunctionComponent, useState } from "react";
import { IoSparklesOutline } from "react-icons/io5";
import { Link } from "react-router-dom";
import {
  IGetTeamResponse,
  testTeamIntegration,
} from "../../../../api/endpoints/teams";
import SettingsCard from "../../../../components/SettingsCard/SettingsCard";
import { useMutateCurrentTeam } from "../../../../hooks/team.query";
import { getSubdomainMode } from "../../../../routes/subdomain";
import { INTEGRATION_FIELDS, IntegrationKey } from "../integrationFields";
import { toTeamUpdateRequest } from "../teamUpdateRequest";

type IntegrationValues = Record<IntegrationKey, string>;

const valuesFromTeam = (team: IGetTeamResponse) =>
  Object.fromEntries(
    INTEGRATION_FIELDS.map(({ key }) => [key, team[key] ?? ""]),
  ) as IntegrationValues;

interface IntegrationsCardProps {
  team: IGetTeamResponse;
}

const IntegrationsCard: FunctionComponent<IntegrationsCardProps> = ({
  team,
}) => {
  const { mutate, isPending } = useMutateCurrentTeam();
  const [values, setValues] = useState(() => valuesFromTeam(team));
  const [testingKey, setTestingKey] = useState<IntegrationKey | null>(null);

  const initialValues = valuesFromTeam(team);
  const changed = INTEGRATION_FIELDS.some(
    ({ key }) => values[key] !== initialValues[key],
  );

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!changed) return;

    // Send empty string "" when cleared so backend normalizeOptionalField clears the DB pointer!
    const changes = Object.fromEntries(
      INTEGRATION_FIELDS.map(({ key }) => [key, values[key].trim()]),
    );

    mutate(toTeamUpdateRequest(team, changes), {
      onSuccess: () => {
        enqueueSnackbar("Settings saved", { variant: "success" });
      },
      onError: () => {
        enqueueSnackbar("Failed to save settings", { variant: "error" });
      },
    });
  };

  const handleTest = async (key: IntegrationKey, label: string) => {
    const target = values[key].trim();
    if (!target) return;
    setTestingKey(key);
    try {
      const res = await testTeamIntegration(team.id, key, target);
      enqueueSnackbar(res.message || `Test notification sent to ${label}`, {
        variant: "success",
      });
    } catch (err) {
      const msg = isAxiosError(err)
        ? err.response?.data?.message
        : undefined;
      enqueueSnackbar(msg || `Failed to test ${label}`, {
        variant: "error",
      });
    } finally {
      setTestingKey(null);
    }
  };

  const subdomainMode = getSubdomainMode();
  const isHubOrLocal = subdomainMode === "hub" || subdomainMode === "local";

  return (
    <Stack spacing={2}>
      <form onSubmit={handleSubmit}>
        <SettingsCard
          title="Notification integrations"
          description="Connect your workspace to chat tools and webhooks shared across Monitoring, Log Search, and Autonomous Agents. Clear any field and click Save to disconnect it."
          actions={
            <Button type="submit" disabled={!changed} loading={isPending}>
              Save
            </Button>
          }
        >
          {INTEGRATION_FIELDS.map((field) => (
            <FormControl key={field.key}>
              <FormLabel>{field.label}</FormLabel>
              <Input
                value={values[field.key]}
                placeholder={field.placeholder}
                onChange={(e) =>
                  setValues((prev) => ({ ...prev, [field.key]: e.target.value }))
                }
                endDecorator={
                  <Button
                    size="sm"
                    variant="soft"
                    color="neutral"
                    disabled={!values[field.key].trim()}
                    loading={testingKey === field.key}
                    onClick={() => handleTest(field.key, field.label)}
                  >
                    Test
                  </Button>
                }
              />
              <FormHelperText>{field.description}</FormHelperText>
            </FormControl>
          ))}
        </SettingsCard>
      </form>

      <Alert
        variant="soft"
        color="neutral"
        startDecorator={<IoSparklesOutline size={18} />}
        endDecorator={
          isHubOrLocal ? (
            <Button
              size="sm"
              variant="outlined"
              color="neutral"
              component={Link}
              to="/agents?tab=policies"
            >
              Agent Policies
            </Button>
          ) : (
            <Button
              size="sm"
              variant="outlined"
              color="neutral"
              component="a"
              href="https://my.opsway.eu/agents?tab=policies"
            >
              Agent Policies ↗
            </Button>
          )
        }
      >
        <Typography level="body-xs" textColor="text.secondary">
          Looking for AI SRE execution mode, BYOA webhooks, or autonomy policies? Manage them in{" "}
          <strong>Autonomous Agents</strong>.
        </Typography>
      </Alert>
    </Stack>
  );
};

export default IntegrationsCard;
