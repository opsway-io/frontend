import client from "../client";

export interface MonitoringSettings {
  teamId: number;
  retentionDays: number;
  weeklyReportEnabled: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface UpdateMonitoringSettingsRequest {
  retentionDays?: number;
  weeklyReportEnabled?: boolean;
}

export async function getMonitoringSettings(
  teamId: number,
): Promise<MonitoringSettings> {
  const response = await client.get<MonitoringSettings>(
    `/v1/teams/${teamId}/settings`,
  );
  return response?.data;
}

export async function updateMonitoringSettings(
  teamId: number,
  payload: UpdateMonitoringSettingsRequest,
): Promise<MonitoringSettings> {
  const response = await client.put<MonitoringSettings>(
    `/v1/teams/${teamId}/settings`,
    payload,
  );
  return response?.data;
}
