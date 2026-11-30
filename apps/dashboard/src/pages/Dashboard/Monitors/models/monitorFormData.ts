import {
  CreateMonitorRequest,
  Monitor,
  MonitorAssertion,
} from "../../../../api/endpoints/monitors";

/** Shape of the monitor create/settings form (identical to the create request). */
type MonitorFormData = CreateMonitorRequest;

type MonitorFormStep = MonitorFormData["steps"][number];

const createDefaultAssertion = (): MonitorAssertion => ({
  source: "STATUS_CODE",
  operator: "EQUAL",
  target: "200",
});

const createDefaultStep = (stepNumber: number): MonitorFormStep => ({
  name: `Step ${stepNumber}`,
  method: "GET",
  url: "",
  headers: [],
  body: {
    type: "NONE",
    content: null,
  },
  assertions: [createDefaultAssertion()],
  variables: [],
});

const createDefaultMonitorFormValues = (
  teamId: number,
  initialLocations: string[] = ["opsway-dk"],
): MonitorFormData => ({
  teamId,
  name: "",
  steps: [createDefaultStep(1)],
  settings: {
    tls: {
      enabled: true,
      verifyHostname: true,
      checkExpiration: true,
      expirationThresholdDays: 7,
    },
    frequencySeconds: 300,
    timeoutSeconds: 10,
    retryCount: 2,
    failureThreshold: 3,
    recoveryThreshold: 2,
    consensusLocations: 2,
    anomalyDetectionEnabled: true,
    anomalySensitivity: "MEDIUM",
    logSearchServices: [],
    logSearchQueryFilter: "",
    investigationPolicy: "AUTO",
    locations: initialLocations.length > 0 ? initialLocations : ["opsway-dk"],
    auth: {
      method: "NONE",
    },
  },
});

/** Form values for editing an existing monitor. */
const monitorToFormData = (
  monitor: Monitor,
  teamId: number,
): MonitorFormData => ({
  teamId,
  name: monitor.name,
  settings: {
    ...monitor.settings,
    timeoutSeconds: monitor.settings.timeoutSeconds ?? 10,
    retryCount: monitor.settings.retryCount ?? 2,
    failureThreshold: monitor.settings.failureThreshold ?? 3,
    recoveryThreshold: monitor.settings.recoveryThreshold ?? 2,
    consensusLocations: monitor.settings.consensusLocations ?? 2,
    anomalyDetectionEnabled: monitor.settings.anomalyDetectionEnabled ?? true,
    anomalySensitivity: monitor.settings.anomalySensitivity ?? "MEDIUM",
    logSearchServices: monitor.settings.logSearchServices ?? [],
    logSearchQueryFilter: monitor.settings.logSearchQueryFilter ?? "",
    investigationPolicy: monitor.settings.investigationPolicy ?? "AUTO",
  },
  steps: monitor.steps,
});

export { createDefaultMonitorFormValues, createDefaultStep, monitorToFormData };
export type { MonitorFormData };
