import { Box, CircularProgress } from "@mui/joy";
import { FunctionComponent, ReactNode, useEffect } from "react";
import { readActiveTeamCookie } from "../api/endpoints/authentication";
import useAuthenticationStore from "../hooks/authentication.store";

interface HubSessionReconcilerProps {
  children: ReactNode;
}

/**
 * Reconciles Hub's persisted Zustand authentication store against live Hub
 * cookies (/v1/auth/me + opsway_team_id) before mounting routes, preventing
 * stale localStorage dashboard flashes or 401 cascades and syncing team
 * switches / sign-outs made in standalone product subdomains.
 */
const HubSessionReconciler: FunctionComponent<HubSessionReconcilerProps> = ({
  children,
}) => {
  const hydrated = useAuthenticationStore((state) => state.hydrated);

  useEffect(() => {
    void useAuthenticationStore.getState().reconcileSession();
  }, []);

  useEffect(() => {
    if (typeof window === "undefined" || typeof document === "undefined") {
      return;
    }

    const syncIfChanged = () => {
      const store = useAuthenticationStore.getState();
      if (!store.hydrated) {
        return;
      }
      const cookieTeamId = readActiveTeamCookie();
      // Reconcile if opsway_team_id changed in another tab/subdomain, or if the
      // user appears signed in locally but the shared team cookie disappeared.
      if (
        (cookieTeamId !== undefined && cookieTeamId !== store.currentTeamId) ||
        (store.currentUserId !== undefined &&
          store.currentTeamId !== undefined &&
          cookieTeamId === undefined)
      ) {
        void store.reconcileSession();
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        syncIfChanged();
      }
    };
    const handleFocus = () => {
      syncIfChanged();
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("focus", handleFocus);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("focus", handleFocus);
    };
  }, []);

  if (!hydrated) {
    return (
      <Box
        sx={{
          display: "flex",
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          minHeight: "100vh",
          width: "100%",
          backgroundColor: "background.body",
        }}
      >
        <CircularProgress size="md" />
      </Box>
    );
  }

  return <>{children}</>;
};

export default HubSessionReconciler;
