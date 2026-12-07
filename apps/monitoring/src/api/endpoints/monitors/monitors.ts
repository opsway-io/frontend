import client from "../../client";

/*
  Shared
*/

export type MonitorRequestMethod =
  | "GET"
  | "POST"
  | "PUT"
  | "DELETE"
  | "HEAD"
  | "OPTIONS"
  | "PATCH"
  | "TCP"
  | "ICMP"
  | "DNS"
  | "POSTGRES"
  | "MYSQL"
  | "REDIS"
  | "BROWSER"
  | "WEBSOCKET"
  | "UDP";

interface MonitorStep {
  name: string;
  method: MonitorRequestMethod;
  url: string;
  headers?: {
    key: string;
    value: string;
  }[];
  body: {
    type: "NONE" | "RAW" | "JSON" | "GRAPHQL" | "XML";
    content: string | null;
  };
  assertions: MonitorAssertion[];
  variables?: MonitorVariable[];
}

export interface Monitor {
  id: number;
  state: "ACTIVE" | "INACTIVE" | "MAINTENANCE";
  name: string;
  settings: MonitorSettings;
  steps: MonitorStep[];
  createdAt: Date;
  updatedAt: Date;
}

export interface MonitorWithStats extends Monitor {
  stats: MonitorStats;
}

export interface MonitorSettings {
  frequencySeconds: number;
  timeoutSeconds?: number;
  retryCount?: number;
  failureThreshold?: number;
  recoveryThreshold?: number;
  consensusLocations?: number;
  anomalyDetectionEnabled?: boolean;
  anomalySensitivity?: "LOW" | "MEDIUM" | "HIGH";
  logSearchServices?: string[];
  logSearchQueryFilter?: string;
  investigationPolicy?: "AUTO" | "MANUAL" | "DISABLED";
  tls: {
    enabled: boolean;
    verifyHostname: boolean;
    checkExpiration: boolean;
    expirationThresholdDays: number;
  };
  auth: {
    method: "NONE" | "BASIC" | "OAUTH2_CLIENT_CREDENTIALS";
    tokenUrl?: string;
    clientId?: string;
    clientSecret?: string;
    username?: string;
    password?: string;
  };
  locations: string[];
}

interface MonitorVariable {
  name: string;
  source: string;
  property: string;
}

export interface MonitorAssertion {
  source: string;
  property?: string;
  operator: string;
  target?: string;
}

interface MonitorStats {
  totalCount: number;
  uptimePercentage: number;
  averageResponseTime: number;
  averageResponseTimes?: number[];
  p99?: number;
  p95?: number;
}

/*
  Get monitors
*/

export interface GetMonitorsResponse {
  monitors: MonitorWithStats[];
  totalCount: number;
}

export async function getMonitors(
  teamId: number,
  offset?: number,
  limit?: number,
  query?: string,
): Promise<GetMonitorsResponse> {
  const response = await client.get(`/v1/teams/${teamId}/monitors`, {
    params: {
      offset,
      limit,
      query,
    },
  });

  return response?.data;
}

/*
  Get monitor
*/

export interface GetMonitorResponse extends MonitorWithStats {}

export async function getMonitor(
  teamId: number,
  monitorId: number,
): Promise<GetMonitorResponse> {
  const response = await client.get(
    `/v1/teams/${teamId}/monitors/${monitorId}`,
  );
  return response?.data;
}

/*
  Create monitor
*/

export interface CreateMonitorRequest {
  teamId: number;
  name: string;
  settings: MonitorSettings;
  steps: MonitorStep[];
}

export async function createMonitor(
  teamId: number,
  data: CreateMonitorRequest,
): Promise<void> {
  const response = await client.post(`/v1/teams/${teamId}/monitors`, data);
  return response?.data;
}

/*
  Update monitor
*/

export interface UpdateMonitorRequest {
  name: string;
  state: "ACTIVE" | "INACTIVE";
  settings: MonitorSettings;
  steps: MonitorStep[];
}

export async function updateMonitor(
  teamId: number,
  monitorId: number,
  data: UpdateMonitorRequest,
): Promise<void> {
  const response = await client.put(
    `/v1/teams/${teamId}/monitors/${monitorId}`,
    data,
  );
  return response?.data;
}

/*
  Delete monitor
*/

export async function deleteMonitor(
  teamId: number,
  monitorId: number,
): Promise<void> {
  await client.delete(`/v1/teams/${teamId}/monitors/${monitorId}`);
}

/*
  Set monitor state
*/

export async function updateMonitorState(
  teamId: number,
  monitorId: number,
  state: "ACTIVE" | "INACTIVE",
): Promise<void> {
  await client.put(`/v1/teams/${teamId}/monitors/${monitorId}/state`, {
    state,
  });
}

/*
  OpenAPI Import
*/

export interface PreviewOpenAPIEndpoint {
  method: string;
  path: string;
  summary: string;
  requestBody?: string;
  statusCode: string;
  assertions?: MonitorAssertion[];
}

export interface PreviewOpenAPIResponse {
  endpoints: PreviewOpenAPIEndpoint[];
  /** Server base URL declared in the spec, if any. */
  baseUrl?: string;
  auth?: {
    method: "OAUTH2_CLIENT_CREDENTIALS" | "BASIC";
    tokenUrl?: string;
  };
}

export async function previewOpenAPI(
  teamId: number,
  url: string,
): Promise<PreviewOpenAPIResponse> {
  const response = await client.post(
    `/v1/teams/${teamId}/monitors/openapi/preview`,
    {
      url,
    },
  );
  return response?.data;
}

export interface CreateMonitorsBulkRequest {
  monitors: Omit<CreateMonitorRequest, "teamId">[];
}

export async function createMonitorsBulk(
  teamId: number,
  data: CreateMonitorsBulkRequest,
): Promise<void> {
  const response = await client.post(`/v1/teams/${teamId}/monitors/bulk`, data);
  return response?.data;
}
