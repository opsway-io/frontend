import { AxiosError } from "axios";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import * as AuthenticationAPI from "../api/endpoints/authentication";
import { IGetUserResponse } from "../api/endpoints/users";
import ENV from "../env";
import { getQueryClient } from "./queryClient";

const queryClient = getQueryClient();

const initialState: AuthenticationState = {
  currentUserId: undefined,
  currentTeamId: undefined,
  hydrated: false,
};

interface AuthenticationState {
  currentUserId?: number;
  currentTeamId?: number;
  hydrated: boolean;
}

interface AuthenticationResult {
  success: boolean;
  user?: IGetUserResponse;
  error?: AxiosError<any>;
}

/**
 * Turns a login/register response into store state. Users with exactly one
 * team get it selected right away so they skip the team selection screen.
 */
async function toSession(
  request: Promise<AuthenticationAPI.ILoginResponse>,
): Promise<{
  result: AuthenticationResult;
  state?: Pick<AuthenticationState, "currentUserId" | "currentTeamId">;
}> {
  try {
    const { user } = await request;
    if (!user) {
      throw new Error("User missing in authentication response");
    }

    const currentTeamId =
      user.teams.length === 1 ? user.teams[0].id : undefined;

    if (currentTeamId) {
      await AuthenticationAPI.setActiveTeam(currentTeamId).catch(() => {});
    }

    return {
      result: { success: true, user },
      state: { currentUserId: user.id, currentTeamId },
    };
  } catch (error) {
    return { result: { success: false, error: error as AxiosError<any> } };
  }
}

interface AuthenticationActions {
  isAuthenticated(): boolean;

  logOut(): Promise<void>;
  logIn(email: string, password: string): Promise<AuthenticationResult>;
  register(
    data: AuthenticationAPI.IRegisterRequest,
  ): Promise<AuthenticationResult>;
  reconcileSession(): Promise<void>;
  setCurrentUserID(userId?: number): void;
  setCurrentTeamID(teamId?: number): void;

  forgotPassword(email: string): Promise<void>;
  resetPassword(token: string, password: string): Promise<void>;

  refreshTokens(): Promise<void>;
}

let inFlightReconcile: Promise<void> | null = null;

const useAuthenticationStore = create<
  AuthenticationState & AuthenticationActions
>()(
  persist(
    (set, get) => ({
      ...initialState,

      isAuthenticated: () => {
        return !!get().currentUserId;
      },

      logOut: async () => {
        try {
          await AuthenticationAPI.logout();
        } catch {
          // Ignore logout network errors and still clear client session state.
        }
        try {
          queryClient.clear();
          localStorage.clear();
        } catch (e) {
          console.error("Error clearing local state during logout", e);
        }
        AuthenticationAPI.clearActiveTeamCookie();

        set({
          currentUserId: undefined,
          currentTeamId: undefined,
          hydrated: true,
        });

        if (!window.location.pathname.startsWith("/login")) {
          const returnTo = encodeURIComponent(
            window.location.pathname + window.location.search,
          );
          window.location.href = `/login?returnTo=${returnTo}`;
        }
      },

      logIn: async (email, password) => {
        const { result, state } = await toSession(
          AuthenticationAPI.login(email, password),
        );
        if (state) set({ ...state, hydrated: true });
        return result;
      },

      register: async (data) => {
        const { result, state } = await toSession(
          AuthenticationAPI.register(data),
        );
        if (state) set({ ...state, hydrated: true });
        return result;
      },

      reconcileSession: async () => {
        if (inFlightReconcile) {
          return inFlightReconcile;
        }

        const apiBase = (ENV.API_BASE_URL || "https://api.opsway.eu").replace(
          /\/+$/,
          "",
        );

        inFlightReconcile = (async () => {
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
              const prev = get();
              if (prev.currentUserId || prev.currentTeamId) {
                queryClient.clear();
              }
              set({
                currentUserId: undefined,
                currentTeamId: undefined,
                hydrated: true,
              });
              return;
            }

            const payload = (await meRes.json()) as {
              user?: IGetUserResponse;
            };
            const user = payload?.user;
            if (!user) {
              queryClient.clear();
              set({
                currentUserId: undefined,
                currentTeamId: undefined,
                hydrated: true,
              });
              return;
            }

            const userTeams = user.teams ?? [];
            const prev = get();
            const cookieTeamId = AuthenticationAPI.readActiveTeamCookie();

            let nextTeamId: number | undefined;
            if (
              cookieTeamId &&
              userTeams.some((t) => Number(t.id) === cookieTeamId)
            ) {
              nextTeamId = cookieTeamId;
            } else if (
              prev.currentTeamId &&
              userTeams.some((t) => Number(t.id) === prev.currentTeamId)
            ) {
              nextTeamId = prev.currentTeamId;
              await AuthenticationAPI.setActiveTeam(nextTeamId).catch(() => {});
            } else if (userTeams.length === 1) {
              nextTeamId = userTeams[0].id;
              await AuthenticationAPI.setActiveTeam(nextTeamId).catch(() => {});
            } else {
              nextTeamId = undefined;
            }

            const changed =
              prev.currentUserId !== user.id ||
              prev.currentTeamId !== nextTeamId;

            set({
              currentUserId: user.id,
              currentTeamId: nextTeamId,
              hydrated: true,
            });

            if (changed && prev.hydrated) {
              void queryClient.invalidateQueries();
            }
          } catch {
            // Preserve existing state on transient network failure and unblock rendering.
            set({ hydrated: true });
          } finally {
            inFlightReconcile = null;
          }
        })();

        return inFlightReconcile;
      },

      setCurrentUserID: (userId?: number) => {
        set({ currentUserId: userId });
      },

      setCurrentTeamID: (teamId?: number) => {
        set({ currentTeamId: teamId });
      },

      forgotPassword: async (email: string) => {
        await AuthenticationAPI.forgotPassword(email);
      },

      resetPassword: async (token: string, password: string) => {
        await AuthenticationAPI.resetPassword(token, password);
      },

      refreshTokens: async () => {
        // Backend reads refresh token from HttpOnly cookie
        await AuthenticationAPI.refresh("");
      },
    }),
    {
      name: "authenticationState",
      partialize: (state) => ({
        currentUserId: state.currentUserId,
        currentTeamId: state.currentTeamId,
      }),
    },
  ),
);

export type { AuthenticationState, AuthenticationActions };
export default useAuthenticationStore;
