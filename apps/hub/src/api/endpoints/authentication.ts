import client from "../client";
import { IGetUserResponse } from "./users";

interface ILoginRequest {
  email: string;
  password: string;
}

export interface ILoginResponse {
  accessToken: string;
  refreshToken: string;
  user: IGetUserResponse;
}

export interface IRegisterRequest {
  name: string;
  email: string;
  password: string;
}

export async function register(
  data: IRegisterRequest,
): Promise<ILoginResponse> {
  const response = await client.post<ILoginResponse>(
    "/v1/auth/register",
    data,
    {
      headers: {
        Authorization: "", // Skip auth interceptor
      },
    },
  );

  return response.data;
}

export async function login(
  email: string,
  password: string,
): Promise<ILoginResponse> {
  const data: ILoginRequest = {
    email: email,
    password: password,
  };

  const response = await client.post<ILoginResponse>("/v1/auth/login", data, {
    headers: {
      Authorization: "", // Skip auth interceptor
    },
  });

  return response.data;
}

interface IRefreshRequest {
  refreshToken: string;
}

export interface IRefreshResponse {
  accessToken: string;
  refreshToken: string;
}

export async function refresh(refreshToken: string): Promise<IRefreshResponse> {
  const data: IRefreshRequest = {
    refreshToken: refreshToken,
  };

  const response = await client.post<IRefreshResponse>(
    "/v1/auth/refresh",
    data,
    {
      headers: {
        Authorization: "", // Skip auth interceptor
      },
    },
  );

  return response.data;
}

export async function forgotPassword(email: string): Promise<void> {
  await client.post(
    "/v1/auth/forgot-password",
    { email },
    {
      headers: {
        Authorization: "",
      },
    },
  );
}

export async function resetPassword(
  token: string,
  password: string,
): Promise<void> {
  await client.post(
    "/v1/auth/reset-password",
    { token, password },
    {
      headers: {
        Authorization: "",
      },
    },
  );
}

export async function logout(): Promise<void> {
  await client.post(
    "/v1/auth/logout",
    {},
    {
      headers: {
        Authorization: "",
      },
    },
  );
}

export interface IGetMeResponse {
  user: IGetUserResponse;
}

export async function getMe(): Promise<IGetMeResponse> {
  const response = await client.get<IGetMeResponse>("/v1/auth/me", {
    headers: {
      Authorization: "", // Skip request-side logout interceptor during boot/OAuth reconciliation
    },
  });
  return response.data;
}

export async function setActiveTeam(teamId: number): Promise<void> {
  await client.post(
    "/v1/auth/active-team",
    { teamId },
    {
      headers: {
        Authorization: "",
      },
    },
  );
}

export function readActiveTeamCookie(): number | undefined {
  if (typeof document === "undefined") return undefined;
  const match = document.cookie
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith("opsway_team_id="));
  if (!match) return undefined;
  const parsed = Number(decodeURIComponent(match.slice("opsway_team_id=".length)));
  return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined;
}

export function clearActiveTeamCookie(): void {
  if (typeof document === "undefined") return;
  document.cookie = "opsway_team_id=; Path=/; Max-Age=0; SameSite=Lax";
  if (
    typeof window !== "undefined" &&
    (window.location.hostname === "opsway.eu" ||
      window.location.hostname.endsWith(".opsway.eu"))
  ) {
    document.cookie =
      "opsway_team_id=; Path=/; Domain=opsway.eu; Max-Age=0; SameSite=Lax";
  }
}
