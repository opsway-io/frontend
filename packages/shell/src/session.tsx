"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { OpswayTeamOption } from "./OpswayTopBar";
import type { BillingProductSlug } from "./ProductUsagePanel";
import { getHubLoginUrl, HUB_BASE_URL } from "./hubLinks";

export interface OpswayUserProfile {
  id: number;
  name: string;
  displayName?: string | null;
  email: string;
  avatarUrl?: string | null;
}

export interface OpswayProductEntitlement {
  enabled: boolean;
  tier: string;
}

export interface OpswaySessionState {
  loading: boolean;
  authenticated: boolean;
  user: OpswayUserProfile | null;
  teams: OpswayTeamOption[];
  activeTeamId: number | null;
  tenantId: string | null;
  role: string | null;
  plan: string | null;
  isPlatformOwner: boolean;
  entitlements: Record<string, OpswayProductEntitlement>;
  platformVisible: string[];
  productToken: string | null;
  hubApiUrl: string;
  hubAppUrl: string;
  switchTeam: (teamId: number) => Promise<void>;
  refreshSession: () => Promise<void>;
  getProductBearerToken: () => Promise<string | null>;
  signOut: () => Promise<void>;
  isProductEnabled: (product: BillingProductSlug) => boolean;
}

const OpswaySessionContext = createContext<OpswaySessionState | null>(null);

function readCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${name}=`));
  if (!match) return null;
  return decodeURIComponent(match.slice(name.length + 1));
}

export interface OpswaySessionProviderProps {
  hubApiUrl?: string;
  hubAppUrl?: string;
  product?: BillingProductSlug;
  requireAuth?: boolean;
  children: React.ReactNode;
}

export const OpswaySessionProvider: React.FC<OpswaySessionProviderProps> = ({
  hubApiUrl = "https://api.opsway.eu",
  hubAppUrl = HUB_BASE_URL,
  requireAuth = false,
  children,
}) => {
  const apiBase = hubApiUrl.replace(/\/+$/, "");
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<OpswayUserProfile | null>(null);
  const [teams, setTeams] = useState<OpswayTeamOption[]>([]);
  const [activeTeamId, setActiveTeamId] = useState<number | null>(null);
  const [role, setRole] = useState<string | null>(null);
  const [plan, setPlan] = useState<string | null>(null);
  const [isPlatformOwner, setIsPlatformOwner] = useState(false);
  const [entitlements, setEntitlements] = useState<
    Record<string, OpswayProductEntitlement>
  >({});
  const [platformVisible, setPlatformVisible] = useState<string[]>([]);
  const [productToken, setProductToken] = useState<string | null>(null);
  const tokenExpiresAtRef = useRef<number>(0);

  const mintProductToken = useCallback(
    async (requestedTeamId?: number | null): Promise<string | null> => {
      try {
        const res = await fetch(`${apiBase}/v1/auth/product-session`, {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(
            requestedTeamId ? { teamId: requestedTeamId } : {},
          ),
        });
        if (!res.ok) return null;
        const data = (await res.json()) as {
          token?: string;
          expiresIn?: number;
          teamId?: number;
          role?: string;
          plan?: string;
          isPlatformOwner?: boolean;
          entitlements?: Record<string, OpswayProductEntitlement>;
          platformVisible?: string[];
        };
        if (!data.token) return null;
        setProductToken(data.token);
        tokenExpiresAtRef.current =
          Date.now() + Math.max(60, (data.expiresIn ?? 900) - 60) * 1000;
        if (data.teamId) setActiveTeamId(data.teamId);
        if (data.role) setRole(data.role);
        if (data.plan) setPlan(data.plan);
        setIsPlatformOwner(Boolean(data.isPlatformOwner));
        if (data.entitlements) setEntitlements(data.entitlements);
        if (Array.isArray(data.platformVisible)) {
          setPlatformVisible(data.platformVisible);
        }
        return data.token;
      } catch {
        return null;
      }
    },
    [apiBase],
  );

  const loadSession = useCallback(async () => {
    setLoading(true);
    try {
      let meRes = await fetch(`${apiBase}/v1/auth/me`, {
        credentials: "include",
      });
      if (meRes.status === 401) {
        const refRes = await fetch(`${apiBase}/v1/auth/refresh`, {
          method: "POST",
          credentials: "include",
        });
        if (refRes.ok) {
          meRes = await fetch(`${apiBase}/v1/auth/me`, {
            credentials: "include",
          });
        }
      }
      if (!meRes.ok) {
        setUser(null);
        setTeams([]);
        setActiveTeamId(null);
        setProductToken(null);
        tokenExpiresAtRef.current = 0;
        setLoading(false);
        return;
      }

      const payload = (await meRes.json()) as {
        user?: OpswayUserProfile & {
          teams?: Array<{
            id: number;
            name: string;
            displayName?: string | null;
          }>;
        };
      };
      const u = payload.user;
      if (!u) {
        setUser(null);
        setLoading(false);
        return;
      }

      setUser({
        id: u.id,
        name: u.name,
        displayName: u.displayName,
        email: u.email,
        avatarUrl: u.avatarUrl,
      });

      const mappedTeams: OpswayTeamOption[] = (u.teams ?? []).map((t) => ({
        id: t.id,
        name: t.name,
        displayName: t.displayName,
      }));
      setTeams(mappedTeams);

      const cookieTeamRaw = readCookie("opsway_team_id");
      const cookieTeamId = cookieTeamRaw ? Number(cookieTeamRaw) : null;
      const validCookieTeam: number | null =
        cookieTeamId && mappedTeams.some((t) => Number(t.id) === cookieTeamId)
          ? cookieTeamId
          : mappedTeams[0]
            ? Number(mappedTeams[0].id)
            : null;

      setActiveTeamId(validCookieTeam);
      if (validCookieTeam) {
        await mintProductToken(validCookieTeam);
      }
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, [apiBase, mintProductToken]);

  useEffect(() => {
    void loadSession();
  }, [loadSession]);

  useEffect(() => {
    if (!loading && requireAuth && !user && typeof window !== "undefined") {
      window.location.replace(getHubLoginUrl(window.location.href, hubAppUrl));
    }
  }, [loading, requireAuth, user, hubAppUrl]);

  const switchTeam = useCallback(
    async (teamId: number) => {
      const res = await fetch(`${apiBase}/v1/auth/active-team`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ teamId }),
      });
      if (res.ok) {
        setActiveTeamId(teamId);
        await mintProductToken(teamId);
      }
    },
    [apiBase, mintProductToken],
  );

  const getProductBearerToken = useCallback(async (): Promise<string | null> => {
    if (productToken && Date.now() < tokenExpiresAtRef.current) {
      return productToken;
    }
    return mintProductToken(activeTeamId);
  }, [productToken, activeTeamId, mintProductToken]);

  const signOut = useCallback(async () => {
    try {
      await fetch(`${apiBase}/v1/auth/logout`, {
        method: "POST",
        credentials: "include",
      });
    } catch {
      // ignore
    }
    setUser(null);
    setTeams([]);
    setActiveTeamId(null);
    setProductToken(null);
    tokenExpiresAtRef.current = 0;
    if (typeof window !== "undefined") {
      window.location.replace(getHubLoginUrl(undefined, hubAppUrl));
    }
  }, [apiBase, hubAppUrl]);

  const isProductEnabled = useCallback(
    (slug: BillingProductSlug) => {
      if (isPlatformOwner) return true;
      if (platformVisible.length > 0 && !platformVisible.includes(slug)) {
        return false;
      }
      const ent = entitlements[slug];
      if (ent && ent.enabled === false) return false;
      return true;
    },
    [entitlements, platformVisible, isPlatformOwner],
  );

  const value = useMemo<OpswaySessionState>(
    () => ({
      loading,
      authenticated: Boolean(user),
      user,
      teams,
      activeTeamId,
      tenantId: activeTeamId ? `team_${activeTeamId}` : null,
      role,
      plan,
      isPlatformOwner,
      entitlements,
      platformVisible,
      productToken,
      hubApiUrl: apiBase,
      hubAppUrl,
      switchTeam,
      refreshSession: loadSession,
      getProductBearerToken,
      signOut,
      isProductEnabled,
    }),
    [
      loading,
      user,
      teams,
      activeTeamId,
      role,
      plan,
      isPlatformOwner,
      entitlements,
      platformVisible,
      productToken,
      apiBase,
      hubAppUrl,
      switchTeam,
      loadSession,
      getProductBearerToken,
      signOut,
      isProductEnabled,
    ],
  );

  return (
    <OpswaySessionContext.Provider value={value}>
      {children}
    </OpswaySessionContext.Provider>
  );
};

export function useOpswaySession(): OpswaySessionState {
  const ctx = useContext(OpswaySessionContext);
  if (!ctx) {
    throw new Error(
      "useOpswaySession must be used within an OpswaySessionProvider",
    );
  }
  return ctx;
}
