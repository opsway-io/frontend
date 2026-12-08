import { Box, CircularProgress } from "@mui/joy";
import { useOpswaySession } from "@opsway/shell";
import { FunctionComponent, ReactNode, useEffect, useState } from "react";
import {
  resolveAgentsDataPlane,
  setDataPlaneProxyBase,
  setProductTokenProvider,
} from "../api/client";
import useAuthenticationStore from "../hooks/authentication.store";

interface HubSessionBridgeProps {
  children: ReactNode;
}

/**
 * Bridges OpswaySessionProvider (Hub cookie + RS256 product-session JWT) into
 * the standalone app's local Zustand authentication store and axios API client.
 * Blocks route rendering until the initial Hub session check completes so
 * RestrictedRoute never prematurely bounces authenticated users to Hub login.
 */
const HubSessionBridge: FunctionComponent<HubSessionBridgeProps> = ({
  children,
}) => {
  const session = useOpswaySession();
  const [hydrated, setHydrated] = useState(false);

  // Register product token provider immediately so API calls always have the latest getter.
  setProductTokenProvider(session.getProductBearerToken, session.refreshSession);

  useEffect(() => {
    setProductTokenProvider(
      session.getProductBearerToken,
      session.refreshSession,
    );
    return () => {
      setProductTokenProvider(null, null);
    };
  }, [session.getProductBearerToken, session.refreshSession]);

  useEffect(() => {
    if (session.loading) {
      return;
    }

    const store = useAuthenticationStore.getState();
    if (session.authenticated && session.user) {
      if (store.currentUserId !== session.user.id) {
        store.setCurrentUserID(session.user.id);
      }
      const nextTeamId = session.activeTeamId ?? undefined;
      if (store.currentTeamId !== nextTeamId) {
        store.setCurrentTeamID(nextTeamId);
      }
      void resolveAgentsDataPlane(session.activeTeamId);
    } else if (store.currentUserId || store.currentTeamId) {
      store.setCurrentUserID(undefined);
      store.setCurrentTeamID(undefined);
      setDataPlaneProxyBase(null);
    } else {
      setDataPlaneProxyBase(null);
    }

    setHydrated(true);
  }, [session.loading, session.authenticated, session.user, session.activeTeamId]);

  if (session.loading || !hydrated) {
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

export default HubSessionBridge;
