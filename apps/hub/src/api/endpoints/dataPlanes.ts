import client from "../client";
import type { ProductSlug } from "./platform";

export type DataPlaneMode = "managed_saas" | "byoc_tunnel";

export interface TeamDataPlane {
  teamId: number;
  product: ProductSlug;
  mode: DataPlaneMode;
  displayName: string;
  region: string;
  tokenPrefix?: string;
  connected: boolean;
  status: "managed" | "connected" | "disconnected" | string;
  agentVersion?: string;
  lastConnectedAt?: string | null;
  lastHeartbeatAt?: string | null;
}

export interface ConfigureDataPlaneRequest {
  mode: DataPlaneMode;
  displayName?: string;
  region?: string;
}

export interface ConfigureDataPlaneResponse {
  dataPlane: TeamDataPlane;
  relayToken?: string;
}

export async function getTeamDataPlanes(
  teamId: number,
): Promise<{ dataPlanes: TeamDataPlane[] }> {
  const res = await client.get(`/v1/teams/${teamId}/data-planes`);
  return res?.data;
}

export async function configureTeamDataPlane(
  teamId: number,
  product: ProductSlug,
  payload: ConfigureDataPlaneRequest,
): Promise<ConfigureDataPlaneResponse> {
  const res = await client.put(
    `/v1/teams/${teamId}/data-planes/${product}`,
    payload,
  );
  return res?.data;
}

export async function rotateTeamDataPlaneToken(
  teamId: number,
  product: ProductSlug,
): Promise<ConfigureDataPlaneResponse> {
  const res = await client.post(
    `/v1/teams/${teamId}/data-planes/${product}/rotate-token`,
  );
  return res?.data;
}

export async function deleteTeamDataPlane(
  teamId: number,
  product: ProductSlug,
): Promise<void> {
  await client.delete(`/v1/teams/${teamId}/data-planes/${product}`);
}
