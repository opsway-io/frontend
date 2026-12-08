import { FunctionComponent, lazy, Suspense, useEffect } from "react";
import { Navigate, Outlet, Route, Routes as RouterRoutes } from "react-router-dom";

import { Role } from "../components/Restrict";
import useAuthenticationStore from "../hooks/authentication.store";
import RestrictedRoute from "./RestrictedRoute";

import DashboardLayout from "../pages/Dashboard/DashboardLayout";
import AuthenticationLayout from "../pages/Authentication/AuthenticationLayout";

const ErrorLayout = lazy(() => import("../pages/Errors/ErrorLayout"));
const NotFoundPage = lazy(() => import("../pages/Errors/NotFoundPage"));
const AccessRestrictedPage = lazy(
  () => import("../pages/Errors/AccessRestrictedPage"),
);

const LoginPage = lazy(() => import("../pages/Authentication/Login/LoginPage"));
const OAuthCallbackPage = lazy(
  () => import("../pages/Authentication/OAuth/OAuthCallbackPage"),
);
const UserRegisterPage = lazy(
  () => import("../pages/Authentication/UserRegister/UserRegisterPage"),
);
const ResetPasswordPage = lazy(
  () => import("../pages/Authentication/ResetPassword/ResetPasswordPage"),
);
const ForgotPasswordPage = lazy(
  () => import("../pages/Authentication/ForgotPassword/ForgotPasswordPage"),
);

const AccountPage = lazy(
  () => import("../pages/Dashboard/Account/AccountPage"),
);
const AccountGeneralTab = lazy(
  () => import("../pages/Dashboard/Account/tabs/GeneralTab"),
);
const AccountSecurityTab = lazy(
  () => import("../pages/Dashboard/Account/tabs/SecurityTab"),
);
const AccountNotificationRulesTab = lazy(
  () => import("../pages/Dashboard/Account/tabs/NotificationRulesTab"),
);

const TeamPage = lazy(() => import("../pages/Dashboard/Team/TeamPage"));
const TeamPeopleTab = lazy(
  () => import("../pages/Dashboard/Team/tabs/PeopleTab"),
);
const TeamInvitationsTab = lazy(
  () => import("../pages/Dashboard/Team/tabs/InvitationsTab"),
);

const BillingPage = lazy(
  () => import("../pages/Dashboard/Billing/BillingPage"),
);
const SettingsPage = lazy(
  () => import("../pages/Dashboard/Settings/SettingsPage"),
);
const SettingsGeneralTab = lazy(
  () => import("../pages/Dashboard/Settings/tabs/GeneralTab"),
);
const SettingsIntegrationsTab = lazy(
  () => import("../pages/Dashboard/Settings/tabs/IntegrationsTab"),
);
const SettingsApiKeysTab = lazy(
  () => import("../pages/Dashboard/Settings/tabs/ApiKeysTab"),
);
const SettingsDataPlanesTab = lazy(
  () => import("../pages/Dashboard/Settings/tabs/DataPlanesTab"),
);
const SettingsAuditLogsTab = lazy(
  () => import("../pages/Dashboard/Settings/tabs/AuditLogsTab"),
);
const ServiceCatalogPage = lazy(
  () => import("../pages/Dashboard/Services/ServiceCatalogPage"),
);
const HubOverviewPage = lazy(
  () => import("../pages/Dashboard/Hub/HubOverviewPage"),
);
const PlatformProductsPage = lazy(
  () => import("../pages/Dashboard/Platform/PlatformProductsPage"),
);
const ProductInfoPage = lazy(
  () => import("../pages/Dashboard/Info/ProductInfoPage"),
);
const TeamSelectionPage = lazy(
  () => import("../pages/Authentication/TeamSelection/TeamSelectionPage"),
);
const TeamRegisterPage = lazy(
  () => import("../pages/Authentication/TeamRegister/TeamRegisterPage"),
);
const TeamAcceptInvitationPage = lazy(
  () =>
    import("../pages/Authentication/TeamAcceptInvitation/TeamAcceptInvitationPage"),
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
        {/* Dual-mode Product Info & Operational Guides */}
        <Route path="info" element={<DualModeInfoLayout />}>
          <Route index element={<ProductInfoPage />} />
          <Route path=":productId" element={<ProductInfoPage />} />
        </Route>

        <Route
          element={
            <RestrictedRoute authenticated>
              <DashboardLayout />
            </RestrictedRoute>
          }
        >
          <Route index element={<HubOverviewPage />} />
          <Route path="hub" element={<Navigate to="/" replace />} />
          <Route path="services" element={<ServiceCatalogPage />} />

          {/* Platform Owner Rollout & Admin */}
          <Route
            path="platform/products"
            element={
              <RestrictedRoute platformOwnerOnly>
                <PlatformProductsPage />
              </RestrictedRoute>
            }
          />

          {/* Account */}
          <Route path="account" element={<AccountPage />}>
            <Route path="general" element={<AccountGeneralTab />} />
            <Route path="security" element={<AccountSecurityTab />} />
            <Route
              path="notifications"
              element={<AccountNotificationRulesTab />}
            />
            <Route path="" element={<Navigate to="general" replace />} />
          </Route>

          {/* Team & Access */}
          <Route path="team" element={<TeamPage />}>
            <Route path="people" element={<TeamPeopleTab />} />
            <Route
              path="invitations"
              element={
                <RestrictedRoute minRole={Role.ADMIN}>
                  <TeamInvitationsTab />
                </RestrictedRoute>
              }
            />
            <Route index element={<Navigate to="people" replace />} />
          </Route>

          {/* Usage & Billing */}
          <Route
            path="billing"
            element={
              <RestrictedRoute minRole={Role.ADMIN}>
                <BillingPage />
              </RestrictedRoute>
            }
          />

          {/* Workspace Settings */}
          <Route
            path="settings"
            element={
              <RestrictedRoute minRole={Role.ADMIN}>
                <SettingsPage />
              </RestrictedRoute>
            }
          >
            <Route path="general" element={<SettingsGeneralTab />} />
            <Route path="integrations" element={<SettingsIntegrationsTab />} />
            <Route path="api-keys" element={<SettingsApiKeysTab />} />
            <Route path="data-planes" element={<SettingsDataPlanesTab />} />
            <Route path="audit-logs" element={<SettingsAuditLogsTab />} />
            <Route
              path="ai-agent"
              element={
                <ExternalRedirect to="https://agents.opsway.eu/?tab=policies" />
              }
            />
            <Route path="usage" element={<Navigate to="/billing" replace />} />
            <Route
              path="billing"
              element={<Navigate to="/billing" replace />}
            />
            <Route index element={<Navigate to="general" replace />} />
          </Route>

          {/* Legacy redirects to standalone product subdomains */}
          <Route
            path="agents/*"
            element={<ExternalRedirect to="https://agents.opsway.eu" />}
          />
          <Route
            path="monitors/*"
            element={
              <ExternalRedirect to="https://monitoring.opsway.eu/monitors" />
            }
          />
          <Route
            path="incidents/*"
            element={
              <ExternalRedirect to="https://monitoring.opsway.eu/incidents" />
            }
          />
          <Route
            path="agent-context/*"
            element={<ExternalRedirect to="https://agent-context.opsway.eu" />}
          />
          <Route
            path="pantomath/*"
            element={<ExternalRedirect to="https://agent-context.opsway.eu" />}
          />
          <Route
            path="team/settings"
            element={<Navigate to="/settings/general" replace />}
          />
          <Route
            path="team/apikeys"
            element={<Navigate to="/settings/api-keys" replace />}
          />
          <Route
            path="team/subscription"
            element={<Navigate to="/billing" replace />}
          />
        </Route>

        {/* Authentication */}
        <Route path="login" element={<AuthenticationLayout />}>
          <Route element={<RestrictedRoute unauthenticated />}>
            <Route index element={<LoginPage />} />
            <Route path="forgot-password" element={<ForgotPasswordPage />} />
            <Route path="reset-password" element={<ResetPasswordPage />} />
            <Route path="register" element={<UserRegisterPage />} />
            <Route path="oauth" element={<OAuthCallbackPage />} />
          </Route>

          <Route element={<RestrictedRoute authenticated />}>
            <Route path="team/select" element={<TeamSelectionPage />} />
            <Route path="team/register" element={<TeamRegisterPage />} />
            <Route path="team/invite" element={<TeamAcceptInvitationPage />} />
          </Route>
        </Route>

        {/* Errors */}
        <Route element={<ErrorLayout />}>
          <Route
            path="/error/access-restricted"
            element={<AccessRestrictedPage />}
          />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </RouterRoutes>
    </Suspense>
  );
};

export default Routes;
