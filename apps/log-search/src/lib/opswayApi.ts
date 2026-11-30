export const OPSWAY_API_URL =
  process.env.NEXT_PUBLIC_OPSWAY_API_URL || "https://api.opsway.eu";

export const SELECTED_TEAM_STORAGE_KEY = "opsway_selected_team_id";

export interface OpswayTeamSummary {
  id: number;
  name: string;
  displayName?: string;
  avatarUrl?: string | null;
  role?: string;
}

export interface OpswaySessionResult {
  authenticated: boolean;
  userId: number | null;
  userName?: string;
  userEmail?: string;
  avatarUrl?: string;
  teamId: number | null;
  team: OpswayTeamSummary | null;
  teams: OpswayTeamSummary[];
  error: string | null;
}

export function setSelectedOpswayTeamId(teamId: number | string): void {
  if (typeof window === "undefined") return;
  const normalized = String(teamId);
  window.localStorage.setItem(SELECTED_TEAM_STORAGE_KEY, normalized);
  window.dispatchEvent(
    new CustomEvent("opsway-team-changed", {
      detail: { teamId: Number(teamId) },
    }),
  );
}

/**
 * Resolves the authenticated Opsway user and active team using the shared
 * opsway.eu session cookies, retrying once via /v1/auth/refresh on 401.
 */
export async function resolveOpswaySession(): Promise<OpswaySessionResult> {
  let meRes = await fetch(`${OPSWAY_API_URL}/v1/auth/me`, {
    credentials: "include",
  });
  if (meRes.status === 401) {
    const refreshRes = await fetch(`${OPSWAY_API_URL}/v1/auth/refresh`, {
      method: "POST",
      credentials: "include",
    });
    if (refreshRes.ok) {
      meRes = await fetch(`${OPSWAY_API_URL}/v1/auth/me`, {
        credentials: "include",
      });
    }
  }
  if (meRes.status === 401) {
    return {
      authenticated: false,
      userId: null,
      teamId: null,
      team: null,
      teams: [],
      error: "Sign in to your Opsway account to view team and billing details.",
    };
  }
  if (!meRes.ok) {
    throw new Error(`Failed to resolve Opsway user (${meRes.status})`);
  }
  const meData = await meRes.json();
  const userObj = meData?.user ?? meData;
  const userId: number | undefined = userObj?.id;
  if (!userId) {
    throw new Error("Could not determine authenticated Opsway user.");
  }

  const teamsRes = await fetch(`${OPSWAY_API_URL}/v1/users/${userId}/teams`, {
    credentials: "include",
  });
  if (!teamsRes.ok) {
    throw new Error(`Failed to resolve Opsway team (${teamsRes.status})`);
  }
  const teamsData = await teamsRes.json();
  const teams: OpswayTeamSummary[] = Array.isArray(teamsData?.teams)
    ? teamsData.teams
    : Array.isArray(teamsData)
      ? teamsData
      : [];

  let selectedTeam: OpswayTeamSummary | undefined = teams[0];
  if (typeof window !== "undefined" && teams.length > 1) {
    const storedId = Number(
      window.localStorage.getItem(SELECTED_TEAM_STORAGE_KEY),
    );
    if (storedId > 0) {
      const matched = teams.find((t) => Number(t.id) === storedId);
      if (matched) {
        selectedTeam = matched;
      }
    }
  }

  if (!selectedTeam?.id) {
    throw new Error("No Opsway team found for this account.");
  }

  return {
    authenticated: true,
    userId,
    userName: userObj?.displayName || userObj?.name || undefined,
    userEmail: userObj?.email || undefined,
    avatarUrl: userObj?.avatarUrl || undefined,
    teamId: selectedTeam.id,
    team: selectedTeam,
    teams,
    error: null,
  };
}
