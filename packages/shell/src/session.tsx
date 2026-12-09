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
import {
  getHubLoginUrl,
  HUB_BASE_URL,
  resolveProductDataPlane,
  type ProductDataPlaneRoute,
} from "./hubLinks";

export type ProductDataPlaneResolution = ProductDataPlaneRoute;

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
  dataPlane: ProductDataPlaneResolution | null;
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
  /** Optional synchronous callback invoked whenever the resolved product data plane changes. */
  onDataPlaneChange?: (dp: ProductDataPlaneResolution | null) => void;
  children: React.ReactNode;
}

export const OpswaySessionProvider: React.FC<OpswaySessionProviderProps> = ({
  hubApiUrl = "https://api.opsway.eu",
  hubAppUrl = HUB_BASE_URL,
  product,
  requireAuth = false,
  onDataPlaneChange,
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
  const [dataPlane, setDataPlane] =
    useState<ProductDataPlaneResolution | null>(null);

  const tokenExpiresAtRef = useRef<number>(0);
  const productTokenRef = useRef<string | null>(null);
  const activeTeamIdRef = useRef<number | null>(null);
  const syncingCookieRef = useRef<boolean>(false);
  const onDataPlaneChangeRef = useRef(onDataPlaneChange);

  useEffect(() => {
    onDataPlaneChangeRef.current = onDataPlaneChange;
  }, [onDataPlaneChange]);

  const mintPromiseRef = useRef<{
    teamId: number | null;
    promise: Promise<string | null>;
  } | null>(null);

  const updateDataPlane = useCallback(
    (next: ProductDataPlaneResolution | null) => {
      setDataPlane(next);
      onDataPlaneChangeRef.current?.(next);
    },
    [],
  );

  const invalidateTokenCache = useCallback(() => {
    productTokenRef.current = null;
    setProductToken(null);
    tokenExpiresAtRef.current = 0;
    mintPromiseRef.current = null;
  }, []);

  const mintProductToken = useCallback(
    async (
      requestedTeamId?: number | null,
      options?: { deferActiveTeam?: boolean },
    ): Promise<string | null> => {
      const effectiveTeamId = requestedTeamId ?? activeTeamIdRef.current ?? null;
      const deferActiveTeam = options?.deferActiveTeam ?? false;

      if (
        mintPromiseRef.current &&
        mintPromiseRef.current.teamId === effectiveTeamId
      ) {
        return mintPromiseRef.current.promise;
      }

      const promise = (async (): Promise<string | null> => {
        try {
          const doMint = () =>
            fetch(`${apiBase}/v1/auth/product-session`, {
              method: "POST",
              credentials: "include",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(
                effectiveTeamId ? { teamId: effectiveTeamId } : {},
              ),
            });

          let res = await doMint();
          if (res.status === 401) {
            const refRes = await fetch(`${apiBase}/v1/auth/refresh`, {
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
            role?: string;
            plan?: string;
            isPlatformOwner?: boolean;
            entitlements?: Record<string, OpswayProductEntitlement>;
            platformVisible?: string[];
          };
          if (!data.token) return null;
          productTokenRef.current = data.token;
          setProductToken(data.token);
          tokenExpiresAtRef.current =
            Date.now() + Math.max(60, (data.expiresIn ?? 900) - 60) * 1000;
          if (!deferActiveTeam && data.teamId) {
            activeTeamIdRef.current = data.teamId;
            setActiveTeamId(data.teamId);
          }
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
      })();

      const entry = { teamId: effectiveTeamId, promise };
      mintPromiseRef.current = entry;

      try {
        return await promise;
      } finally {
        if (mintPromiseRef.current === entry) {
          mintPromiseRef.current = null;
        }
      }
    },
    [apiBase],
  );

  const hydrateSession = useCallback(
    async (isInitial: boolean) => {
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
          activeTeamIdRef.current = null;
          setActiveTeamId(null);
          invalidateTokenCache();
          updateDataPlane(null);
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
          updateDataPlane(null);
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

        if (validCookieTeam) {
          const [, resolvedDp] = await Promise.all([
            mintProductToken(validCookieTeam, { deferActiveTeam: true }),
            product
              ? resolveProductDataPlane(validCookieTeam, product, apiBase)
              : Promise.resolve(null),
          ]);
          updateDataPlane(resolvedDp);
          activeTeamIdRef.current = validCookieTeam;
          setActiveTeamId(validCookieTeam);
        } else {
          updateDataPlane(null);
          activeTeamIdRef.current = null;
          setActiveTeamId(null);
        }
      } catch {
        if (isInitial) {
          setUser(null);
          updateDataPlane(null);
        }
      } finally {
        if (isInitial) {
          setLoading(false);
        }
      }
    },
    [apiBase, product, mintProductToken, invalidateTokenCache, updateDataPlane],
  );

  const refreshSession = useCallback(async () => {
    invalidateTokenCache();
    await hydrateSession(false);
  }, [invalidateTokenCache, hydrateSession]);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      if (active) {
        return hydrateSession(true);
      }
      return undefined;
    });
    return () => {
      active = false;
    };
  }, [hydrateSession]);

  useEffect(() => {
    if (!loading && requireAuth && !user && typeof window !== "undefined") {
      window.location.replace(getHubLoginUrl(window.location.href, hubAppUrl));
    }
  }, [loading, requireAuth, user, hubAppUrl]);

  // Keep active team & product JWT in sync when opsway_team_id cookie changes in another tab/subdomain.
  useEffect(() => {
    if (
      loading ||
      !user ||
      typeof window === "undefined" ||
      typeof document === "undefined"
    ) {
      return;
    }

    const syncTeamFromCookie = () => {
      if (syncingCookieRef.current) {
        return;
      }
      const cookieTeamRaw = readCookie("opsway_team_id");
      const cookieTeamId = cookieTeamRaw ? Number(cookieTeamRaw) : null;
      if (
        !cookieTeamId ||
        Number.isNaN(cookieTeamId) ||
        cookieTeamId === activeTeamIdRef.current
      ) {
        return;
      }

      syncingCookieRef.current = true;
      const run = async () => {
        const knownTeam = teams.some((t) => Number(t.id) === cookieTeamId);
        if (!knownTeam) {
          await hydrateSession(false);
          return;
        }
        invalidateTokenCache();
        const [, resolvedDp] = await Promise.all([
          mintProductToken(cookieTeamId, { deferActiveTeam: true }),
          product
            ? resolveProductDataPlane(cookieTeamId, product, apiBase)
            : Promise.resolve(null),
        ]);
        updateDataPlane(resolvedDp);
        activeTeamIdRef.current = cookieTeamId;
        setActiveTeamId(cookieTeamId);
      };
      void run().finally(() => {
        syncingCookieRef.current = false;
      });
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        void syncTeamFromCookie();
      }
    };
    const handleFocus = () => {
      void syncTeamFromCookie();
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("focus", handleFocus);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("focus", handleFocus);
    };
  }, [
    loading,
    user,
    teams,
    apiBase,
    product,
    hydrateSession,
    invalidateTokenCache,
    mintProductToken,
    updateDataPlane,
  ]);

  const switchTeam = useCallback(
    async (teamId: number) => {
      // Immediately invalidate cached token so concurrent callers never reuse the previous team's JWT.
      invalidateTokenCache();

      const res = await fetch(`${apiBase}/v1/auth/active-team`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ teamId }),
      });
      if (res.ok) {
        const [, resolvedDp] = await Promise.all([
          mintProductToken(teamId, { deferActiveTeam: true }),
          product
            ? resolveProductDataPlane(teamId, product, apiBase)
            : Promise.resolve(null),
        ]);
        updateDataPlane(resolvedDp);
        activeTeamIdRef.current = teamId;
        setActiveTeamId(teamId);
      }
    },
    [
      apiBase,
      product,
      invalidateTokenCache,
      mintProductToken,
      updateDataPlane,
    ],
  );

  const getProductBearerToken = useCallback(async (): Promise<string | null> => {
    if (productTokenRef.current && Date.now() < tokenExpiresAtRef.current) {
      return productTokenRef.current;
    }
    return mintProductToken(activeTeamIdRef.current);
  }, [mintProductToken]);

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
    activeTeamIdRef.current = null;
    setActiveTeamId(null);
    invalidateTokenCache();
    updateDataPlane(null);
    if (typeof window !== "undefined") {
      window.location.replace(getHubLoginUrl(undefined, hubAppUrl));
    }
  }, [apiBase, hubAppUrl, invalidateTokenCache, updateDataPlane]);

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
      dataPlane,
      hubApiUrl: apiBase,
      hubAppUrl,
      switchTeam,
      refreshSession,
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
      dataPlane,
      apiBase,
      hubAppUrl,
      switchTeam,
      refreshSession,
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
