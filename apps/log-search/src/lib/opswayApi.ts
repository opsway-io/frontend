export const OPSWAY_API_URL =
  process.env.NEXT_PUBLIC_OPSWAY_API_URL || "https://api.opsway.eu";

export const SELECTED_TEAM_STORAGE_KEY = "opsway_selected_team_id";
export const ACTIVE_TEAM_COOKIE_NAME = "opsway_team_id";

export function readCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${name}=`));
  if (!match) return null;
  return decodeURIComponent(match.slice(name.length + 1));
}

/**
 * Reads the shared opsway_team_id cookie first (canonical cross-subdomain
 * source of truth), falling back to localStorage only when the cookie is absent.
 */
export function getPreferredOpswayTeamId(): number | null {
  const cookieRaw = readCookie(ACTIVE_TEAM_COOKIE_NAME);
  if (cookieRaw) {
    const parsed = Number(cookieRaw);
    if (Number.isFinite(parsed) && parsed > 0) {
      return parsed;
    }
  }
  if (typeof window !== "undefined") {
    const stored = Number(window.localStorage.getItem(SELECTED_TEAM_STORAGE_KEY));
    if (Number.isFinite(stored) && stored > 0) {
      return stored;
    }
  }
  return null;
}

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

export interface LogSearchDataPlaneStatus {
  mode: "managed_saas" | "byoc_tunnel";
  connected: boolean;
  status: string;
  displayName?: string;
  region?: string;
  agentVersion?: string;
  /** Non-empty Hub proxy base URL when BYOC tunnel mode is active; empty for direct Managed SaaS. */
  apiBase: string;
}

export async function resolveLogSearchDataPlane(
  teamId: number,
): Promise<LogSearchDataPlaneStatus> {
  const defaultManaged: LogSearchDataPlaneStatus = {
    mode: "managed_saas",
    connected: true,
    status: "managed",
    apiBase: "",
  };
  try {
    const res = await fetch(
      `${OPSWAY_API_URL}/v1/teams/${teamId}/data-planes/log_search`,
      { credentials: "include" },
    );
    if (!res.ok) return defaultManaged;
    const data = (await res.json()) as {
      mode?: string;
      connected?: boolean;
      status?: string;
      displayName?: string;
      region?: string;
      agentVersion?: string;
    };
    if (data.mode === "byoc_tunnel") {
      return {
        mode: "byoc_tunnel",
        connected: Boolean(data.connected),
        status: data.status || (data.connected ? "connected" : "disconnected"),
        displayName: data.displayName,
        region: data.region,
        agentVersion: data.agentVersion,
        apiBase: `${OPSWAY_API_URL}/v1/teams/${teamId}/data-planes/log_search/proxy`,
      };
    }
    return defaultManaged;
  } catch {
    return defaultManaged;
  }
}

let cachedProductToken: string | null = null;
let cachedProductTokenTeamId: number | null = null;
let cachedProductTokenExpiresAt = 0;
let inFlightMint: {
  teamId: number | null;
  promise: Promise<string | null>;
} | null = null;

export function clearHubProductSessionToken(): void {
  cachedProductToken = null;
  cachedProductTokenTeamId = null;
  cachedProductTokenExpiresAt = 0;
  inFlightMint = null;
}

/**
 * Mints (or returns a cached) Hub-issued RS256 Product Session JWT containing
 * signed `team_id` and `tenant_id` claims for authenticating against the
 * standalone Log Search API.
 */
export async function getHubProductSessionToken(
  requestedTeamId?: number | null,
): Promise<string | null> {
  const effectiveTeamId = requestedTeamId ?? getPreferredOpswayTeamId();

  if (
    cachedProductToken &&
    cachedProductTokenTeamId === effectiveTeamId &&
    Date.now() < cachedProductTokenExpiresAt
  ) {
    return cachedProductToken;
  }

  if (inFlightMint && inFlightMint.teamId === effectiveTeamId) {
    return inFlightMint.promise;
  }

  const promise = (async (): Promise<string | null> => {
    try {
      const doMint = () =>
        fetch(`${OPSWAY_API_URL}/v1/auth/product-session`, {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(
            effectiveTeamId ? { teamId: effectiveTeamId } : {},
          ),
        });

      let res = await doMint();
      if (res.status === 401) {
        const refRes = await fetch(`${OPSWAY_API_URL}/v1/auth/refresh`, {
          method: "POST",
          credentials: "include",
        });
        if (refRes.ok) {
          res = await doMint();
        }
      }
      if (!res.ok) return null;

      const data = (await res.json()) as {
        token?: string;
        expiresIn?: number;
        teamId?: number;
      };
      if (!data.token) return null;

      cachedProductToken = data.token;
      cachedProductTokenTeamId = effectiveTeamId ?? data.teamId ?? null;
      cachedProductTokenExpiresAt =
        Date.now() + Math.max(60, (data.expiresIn ?? 900) - 60) * 1000;
      return cachedProductToken;
    } catch {
      return null;
    }
  })();

  const entry = { teamId: effectiveTeamId, promise };
  inFlightMint = entry;
  try {
    return await promise;
  } finally {
    if (inFlightMint === entry) {
      inFlightMint = null;
    }
  }
}

export async function setSelectedOpswayTeamId(
  teamId: number | string,
): Promise<void> {
  if (typeof window === "undefined") return;
  clearHubProductSessionToken();
  const numericId = Number(teamId);
  const normalized = String(teamId);
  window.localStorage.setItem(SELECTED_TEAM_STORAGE_KEY, normalized);
  if (numericId > 0) {
    try {
      await fetch(`${OPSWAY_API_URL}/v1/auth/active-team`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ teamId: numericId }),
      });
    } catch {
      // ignore cookie sync error
    }
  }
  window.dispatchEvent(
    new CustomEvent("opsway-team-changed", {
      detail: { teamId: numericId },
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
    const preferredId = getPreferredOpswayTeamId();
    if (preferredId && preferredId > 0) {
      const matched = teams.find((t) => Number(t.id) === preferredId);
      if (matched) {
        selectedTeam = matched;
      }
    }
  }

  if (!selectedTeam?.id) {
    throw new Error("No Opsway team found for this account.");
  }

  if (typeof window !== "undefined") {
    window.localStorage.setItem(
      SELECTED_TEAM_STORAGE_KEY,
      String(selectedTeam.id),
    );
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
