import { Box, CircularProgress } from "@mui/joy";
import { useOpswaySession } from "@opsway/shell";
import { FunctionComponent, ReactNode, useLayoutEffect } from "react";
import {
  setDataPlaneProxyBase,
  setProductTokenProvider,
} from "../api/client";
import useAuthenticationStore from "../hooks/authentication.store";
import { getQueryClient } from "../hooks/queryClient";

interface HubSessionBridgeProps {
  children: ReactNode;
}

/**
 * Bridges OpswaySessionProvider (Hub cookie + RS256 product-session JWT +
 * resolved BYOC data plane) into the standalone app's local Zustand
 * authentication store and axios API client. Blocks route rendering until the
 * initial Hub session and data plane checks complete so queries never leak to
 * Managed SaaS and RestrictedRoute never prematurely bounces authenticated
 * users to Hub login.
 */
const HubSessionBridge: FunctionComponent<HubSessionBridgeProps> = ({
  children,
}) => {
  const session = useOpswaySession();
  const storeUserId = useAuthenticationStore((s) => s.currentUserId);
  const storeTeamId = useAuthenticationStore((s) => s.currentTeamId);

  const expectedProxyBase =
    session.authenticated && session.dataPlane?.mode === "byoc_tunnel"
      ? session.dataPlane.proxyBaseUrl || null
      : null;

  useLayoutEffect(() => {
    setProductTokenProvider(
      session.getProductBearerToken,
      session.refreshSession,
    );
    return () => {
      setProductTokenProvider(null, null);
    };
  }, [session.getProductBearerToken, session.refreshSession]);

  useLayoutEffect(() => {
    if (session.loading) {
      return;
    }

    const store = useAuthenticationStore.getState();
    const prevTeamId = store.currentTeamId;
    if (session.authenticated && session.user) {
      setDataPlaneProxyBase(expectedProxyBase);
      if (store.currentUserId !== session.user.id) {
        store.setCurrentUserID(session.user.id);
      }
      const nextTeamId = session.activeTeamId ?? undefined;
      if (store.currentTeamId !== nextTeamId) {
        store.setCurrentTeamID(nextTeamId);
        if (prevTeamId !== undefined && nextTeamId !== undefined) {
          void getQueryClient().invalidateQueries();
        }
      }
    } else {
      setDataPlaneProxyBase(null);
      if (store.currentUserId || store.currentTeamId) {
        store.setCurrentUserID(undefined);
        store.setCurrentTeamID(undefined);
      }
    }
  }, [
    session.loading,
    session.authenticated,
    session.user,
    session.activeTeamId,
    expectedProxyBase,
  ]);

  const expectedTeamId = session.activeTeamId ?? undefined;
  const isSynced =
    !session.loading &&
    (session.authenticated && session.user
      ? storeUserId === session.user.id && storeTeamId === expectedTeamId
      : !storeUserId && !storeTeamId);

  if (!isSynced) {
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
