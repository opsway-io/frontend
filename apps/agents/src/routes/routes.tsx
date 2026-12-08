import { FunctionComponent, lazy, Suspense, useEffect } from "react";
import { Navigate, Outlet, Route, Routes as RouterRoutes } from "react-router-dom";
import {
  getHubAccountUrl,
  getHubBillingUrl,
  getHubLoginUrl,
  getHubSettingsUrl,
  getHubTeamUrl,
  HUB_BASE_URL,
} from "@opsway/shell";

import useAuthenticationStore from "../hooks/authentication.store";
import RestrictedRoute from "./RestrictedRoute";
import DashboardLayout from "../pages/Dashboard/DashboardLayout";

const ErrorLayout = lazy(() => import("../pages/Errors/ErrorLayout"));
const NotFoundPage = lazy(() => import("../pages/Errors/NotFoundPage"));
const AccessRestrictedPage = lazy(
  () => import("../pages/Errors/AccessRestrictedPage"),
);
const ProductInfoPage = lazy(
  () => import("../pages/Dashboard/Info/ProductInfoPage"),
);
const AgentsPage = lazy(
  () => import("../pages/Dashboard/Agents/AgentsPage"),
);

const DualModeInfoLayout: FunctionComponent = () => {
  const authentication = useAuthenticationStore();
  if (authentication.isAuthenticated() && authentication.currentTeamId) {
    return <DashboardLayout />;
  }
  return <Outlet />;
};

const ExternalRedirect: FunctionComponent<{ to: string }> = ({ to }) => {
  useEffect(() => {
    window.location.replace(to);
  }, [to]);
  return null;
};

const Routes: FunctionComponent = () => {
  return (
    <Suspense>
      <RouterRoutes>
        <Route path="info" element={<DualModeInfoLayout />}>
          <Route index element={<ProductInfoPage />} />
          <Route path="agents" element={<Navigate to="/info" replace />} />
        </Route>

        {/* Hub-owned Auth & Organisation redirects */}
        <Route
          path="login/*"
          element={
            <ExternalRedirect
              to={getHubLoginUrl(
                typeof window !== "undefined" ? window.location.origin : undefined,
              )}
            />
          }
        />
        <Route path="billing/*" element={<ExternalRedirect to={getHubBillingUrl("managed_agent")} />} />
        <Route path="team/*" element={<ExternalRedirect to={getHubTeamUrl()} />} />
        <Route path="settings/billing" element={<ExternalRedirect to={getHubBillingUrl("managed_agent")} />} />
        <Route path="settings/usage" element={<ExternalRedirect to={getHubBillingUrl("managed_agent")} />} />
        <Route path="settings/integrations" element={<ExternalRedirect to={getHubSettingsUrl("integrations")} />} />
        <Route path="settings/api-keys" element={<ExternalRedirect to={getHubSettingsUrl("api-keys")} />} />
        <Route path="settings/ai-agent" element={<Navigate to="/?tab=policies" replace />} />
        <Route path="settings/*" element={<ExternalRedirect to={getHubSettingsUrl("general")} />} />
        <Route path="account/*" element={<ExternalRedirect to={getHubAccountUrl()} />} />
        <Route path="services/*" element={<ExternalRedirect to={`${HUB_BASE_URL}/services`} />} />

        <Route
          element={
            <RestrictedRoute authenticated product="managed_agent">
              <DashboardLayout />
            </RestrictedRoute>
          }
        >
          <Route index element={<AgentsPage />} />
          <Route path="agents" element={<Navigate to="/" replace />} />
          <Route path="investigations/*" element={<AgentsPage />} />
          <Route path="triggers/*" element={<AgentsPage />} />
          <Route path="policies/*" element={<AgentsPage />} />
          <Route path="mcp/*" element={<AgentsPage />} />
        </Route>

        <Route element={<ErrorLayout />}>
          <Route path="/error/access-restricted" element={<AccessRestrictedPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </RouterRoutes>
    </Suspense>
  );
};

export default Routes;
