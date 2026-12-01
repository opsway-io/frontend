import {
  Box,
  Button,
  Chip,
  Divider,
  FormControl,
  FormHelperText,
  FormLabel,
  Grid,
  Input,
  Option,
  Select,
  Stack,
  Switch,
  Typography,
} from "@mui/joy";
import { FunctionComponent, useState } from "react";
import { Controller, useFormContext, useWatch } from "react-hook-form";
import SettingsCard from "../../../../../components/SettingsCard/SettingsCard";
import { useLogSearchServices } from "../../../../../hooks/suite.query";
import { MonitorFormData } from "../../models/monitorFormData";

const AdvancedSettings: FunctionComponent = () => {
  const { control, register } = useFormContext<MonitorFormData>();
  const { data: logServicesData } = useLogSearchServices();
  const [customServiceInput, setCustomServiceInput] = useState("");

  const anomalyEnabled = useWatch({
    control,
    name: "settings.anomalyDetectionEnabled",
  });

  const knownServices = logServicesData?.services ?? [];

  return (
    <Stack spacing={2}>
      <SettingsCard
        title="Probe timeouts, retries & consensus"
        description="Tune HTTP request timeouts, transient failure retries, and multi-location incident confirmation thresholds."
      >
        <Grid container spacing={2}>
          <Grid xs={12} sm={6} md={4}>
            <FormControl>
              <FormLabel>Request timeout</FormLabel>
              <Input
                type="number"
                endDecorator="sec"
                slotProps={{
                  input: {
                    ...register("settings.timeoutSeconds", {
                      valueAsNumber: true,
                      min: 1,
                      max: 60,
                    }),
                    min: 1,
                    max: 60,
                  },
                }}
              />
              <FormHelperText>Per-attempt HTTP timeout (1–60s).</FormHelperText>
            </FormControl>
          </Grid>

          <Grid xs={12} sm={6} md={4}>
            <FormControl>
              <FormLabel>Transient retries</FormLabel>
              <Input
                type="number"
                endDecorator="retries"
                slotProps={{
                  input: {
                    ...register("settings.retryCount", {
                      valueAsNumber: true,
                      min: 0,
                      max: 5,
                    }),
                    min: 0,
                    max: 5,
                  },
                }}
              />
              <FormHelperText>
                Immediate retries per probe run before marking failed (0–5).
              </FormHelperText>
            </FormControl>
          </Grid>

          <Grid xs={12} sm={6} md={4}>
            <FormControl>
              <FormLabel>Consensus locations</FormLabel>
              <Input
                type="number"
                endDecorator="regions"
                slotProps={{
                  input: {
                    ...register("settings.consensusLocations", {
                      valueAsNumber: true,
                      min: 1,
                      max: 10,
                    }),
                    min: 1,
                    max: 10,
                  },
                }}
              />
              <FormHelperText>
                Failing regions required to confirm global downtime.
              </FormHelperText>
            </FormControl>
          </Grid>

          <Grid xs={12} sm={6}>
            <FormControl>
              <FormLabel>Failure streak threshold</FormLabel>
              <Input
                type="number"
                endDecorator="checks"
                slotProps={{
                  input: {
                    ...register("settings.failureThreshold", {
                      valueAsNumber: true,
                      min: 1,
                      max: 10,
                    }),
                    min: 1,
                    max: 10,
                  },
                }}
              />
              <FormHelperText>
                Consecutive failed checks at a location before marking unhealthy.
              </FormHelperText>
            </FormControl>
          </Grid>

          <Grid xs={12} sm={6}>
            <FormControl>
              <FormLabel>Recovery streak threshold</FormLabel>
              <Input
                type="number"
                endDecorator="checks"
                slotProps={{
                  input: {
                    ...register("settings.recoveryThreshold", {
                      valueAsNumber: true,
                      min: 1,
                      max: 10,
                    }),
                    min: 1,
                    max: 10,
                  },
                }}
              />
              <FormHelperText>
                Consecutive healthy checks required to auto-resolve an incident.
              </FormHelperText>
            </FormControl>
          </Grid>
        </Grid>
      </SettingsCard>

      <SettingsCard
        title="ML anomaly detection, Log Search correlation & AI triage"
        description="Configure Forecaster latency anomaly sensitivity, link Log Search services for automatic incident correlation, and set autonomous investigation behavior."
      >
        <Controller
          name="settings.anomalyDetectionEnabled"
          control={control}
          render={({ field }) => (
            <Stack
              direction="row"
              justifyContent="space-between"
              alignItems="center"
              spacing={2}
            >
              <Box>
                <Typography level="title-sm">
                  Forecaster ML latency anomaly detection
                </Typography>
                <Typography level="body-xs" textColor="text.tertiary">
                  Detect abnormal latency spikes using IsolationForest models even
                  when HTTP status assertions pass.
                </Typography>
              </Box>
              <Switch
                checked={field.value !== false}
                onChange={(e) => field.onChange(e.target.checked)}
              />
            </Stack>
          )}
        />

        <Controller
          name="settings.anomalySensitivity"
          control={control}
          render={({ field }) => (
            <FormControl
              disabled={anomalyEnabled === false}
              sx={{ maxWidth: 320 }}
            >
              <FormLabel>Anomaly sensitivity</FormLabel>
              <Select
                value={field.value || "MEDIUM"}
                onChange={(_, val) => val && field.onChange(val)}
              >
                <Option value="LOW">Low (8 consecutive anomalies)</Option>
                <Option value="MEDIUM">Medium (5 consecutive anomalies)</Option>
                <Option value="HIGH">High (3 consecutive anomalies)</Option>
              </Select>
            </FormControl>
          )}
        />

        <Divider />

        <Controller
          name="settings.logSearchServices"
          control={control}
          render={({ field }) => {
            const selected = field.value ?? [];
            const allChips = Array.from(new Set([...knownServices, ...selected]));
            const toggleSvc = (svc: string) => {
              if (selected.includes(svc)) {
                field.onChange(selected.filter((s) => s !== svc));
              } else {
                field.onChange([...selected, svc]);
              }
            };
            const addCustom = () => {
              const trimmed = customServiceInput.trim();
              if (!trimmed) return;
              if (!selected.includes(trimmed)) {
                field.onChange([...selected, trimmed]);
              }
              setCustomServiceInput("");
            };

            return (
              <FormControl>
                <FormLabel>Linked Log Search services</FormLabel>
                <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap sx={{ mb: 1 }}>
                  {allChips.map((svc) => {
                    const isSelected = selected.includes(svc);
                    return (
                      <Chip
                        key={svc}
                        variant={isSelected ? "solid" : "outlined"}
                        color={isSelected ? "primary" : "neutral"}
                        onClick={() => toggleSvc(svc)}
                        sx={{ cursor: "pointer" }}
                      >
                        {svc}
                      </Chip>
                    );
                  })}
                </Stack>
                <Stack direction="row" spacing={1} sx={{ maxWidth: 420 }}>
                  <Input
                    size="sm"
                    placeholder="Add custom service_name…"
                    value={customServiceInput}
                    onChange={(e) => setCustomServiceInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addCustom();
                      }
                    }}
                    sx={{ flex: 1 }}
                  />
                  <Button
                    size="sm"
                    variant="outlined"
                    color="neutral"
                    onClick={addCustom}
                  >
                    Add
                  </Button>
                </Stack>
                <FormHelperText>
                  Incidents on this monitor automatically correlate error logs
                  from these Log Search services.
                </FormHelperText>
              </FormControl>
            );
          }}
        />

        <FormControl>
          <FormLabel>Log Search query filter (optional)</FormLabel>
          <Input
            placeholder="e.g. level IN ('ERROR', 'WARN') AND env = 'production'"
            slotProps={{
              input: register("settings.logSearchQueryFilter"),
            }}
          />
          <FormHelperText>
            Optional SQL/LogQL predicate applied when fetching correlated logs
            for incidents on this monitor.
          </FormHelperText>
        </FormControl>

        <Divider />

        <Controller
          name="settings.investigationPolicy"
          control={control}
          render={({ field }) => (
            <FormControl sx={{ maxWidth: 360 }}>
              <FormLabel>Autonomous investigation policy</FormLabel>
              <Select
                value={field.value || "AUTO"}
                onChange={(_, val) => val && field.onChange(val)}
              >
                <Option value="AUTO">
                  Automatic (trigger AI RCA on incident open)
                </Option>
                <Option value="MANUAL">
                  Manual only (run RCA on-demand from Incident page)
                </Option>
                <Option value="DISABLED">
                  Disabled for this monitor
                </Option>
              </Select>
            </FormControl>
          )}
        />
      </SettingsCard>
    </Stack>
  );
};

export default AdvancedSettings;
