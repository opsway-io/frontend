import { FunctionComponent, lazy, Suspense, useEffect } from "react";
import {
  Navigate,
  Outlet,
  Route,
  Routes as RouterRoutes,
  useParams,
} from "react-router-dom";
import {
  getHubAccountUrl,
  getHubBillingUrl,
  getHubLoginUrl,
  getHubSettingsUrl,
  getHubTeamUrl,
  HUB_BASE_URL,
} from "@opsway/shell";

import { Role } from "../components/Restrict";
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

const MonitorsPage = lazy(
  () => import("../pages/Dashboard/Monitors/MonitorsPage"),
);
const MonitorDetailPage = lazy(
  () => import("../pages/Dashboard/Monitors/Detail/MonitorDetailPage"),
);
const CreateMonitorPage = lazy(
  () => import("../pages/Dashboard/Monitors/CreateMonitorPage"),
);
const CheckDetailPage = lazy(
  () => import("../pages/Dashboard/Monitors/CheckDetailPage"),
);
const MonitorSettingsPage = lazy(
  () => import("../pages/Dashboard/Monitors/MonitorSettingsPage"),
);

const AlertingPage = lazy(
  () => import("../pages/Dashboard/Alerting/AlertingPage"),
);
const AlertRulesTab = lazy(
  () => import("../pages/Dashboard/Alerting/tabs/AlertRulesTab"),
);
const EscalationTab = lazy(
  () => import("../pages/Dashboard/Alerting/tabs/EscalationTab"),
);
const MonitoringAgentTriggersTab = lazy(
  () => import("../pages/Dashboard/Alerting/tabs/MonitoringAgentTriggersTab"),
);
const AlertRuleCreatePage = lazy(
  () => import("../pages/Dashboard/Alerting/Create/AlertRuleCreatePage"),
);
const AlertRuleDetailPage = lazy(
  () => import("../pages/Dashboard/Alerting/Detail/AlertRuleDetailPage"),
);

const HeartbeatView = lazy(
  () => import("../pages/Dashboard/Heartbeats/HeartbeatsPage"),
);
const HeartbeatCreateView = lazy(
  () => import("../pages/Dashboard/Heartbeats/Create/HeartbeatCreatePage"),
);
const HeartbeatDetailView = lazy(
  () => import("../pages/Dashboard/Heartbeats/Detail/HeartbeatDetailPage"),
);
const IncidentDetailView = lazy(
  () => import("../pages/Dashboard/Incidents/Detail/IncidentDetailPage"),
);

const MaintenanceView = lazy(
  () => import("../pages/Dashboard/Maintenance/MaintenancePage"),
);
const MaintenanceCreateView = lazy(
  () => import("../pages/Dashboard/Maintenance/Create/MaintenanceCreatePage"),
);
const MaintenanceDetailView = lazy(
  () => import("../pages/Dashboard/Maintenance/Detail/MaintenanceDetailPage"),
);

const IncidentsView = lazy(
  () => import("../pages/Dashboard/Incidents/IncidentsPage"),
);
const IncidentsMonitorView = lazy(
  () => import("../pages/Dashboard/Incidents/Monitor/MonitorIncidentsPage"),
);

const ChangelogView = lazy(
  () => import("../pages/Dashboard/Changelog/ChangelogsPage"),
);
const ChangelogEntriesCreateView = lazy(
  () =>
    import("../pages/Dashboard/Changelog/Entries/Create/ChangelogEntryCreatePage"),
);
const ChangelogEntriesView = lazy(
  () => import("../pages/Dashboard/Changelog/Entries/ChangelogEntriesPage"),
);
const ChangelogEntriesDetailView = lazy(
  () =>
    import("../pages/Dashboard/Changelog/Entries/Detail/ChangelogEntryDetailPage"),
);

const StatusPagesView = lazy(
  () => import("../pages/Dashboard/StatusPages/StatusPagesPage"),
);
const StatusPagesCreateView = lazy(
  () => import("../pages/Dashboard/StatusPages/Create/StatusPageCreatePage"),
);
const StatusPagesDetailView = lazy(
  () => import("../pages/Dashboard/StatusPages/Detail/StatusPageDetailPage"),
);

const ReportsView = lazy(
  () => import("../pages/Dashboard/Reports/ReportsPage"),
);
const ReportDetailView = lazy(
  () => import("../pages/Dashboard/Reports/Detail/ReportDetailPage"),
);
const AnalyticsView = lazy(
  () => import("../pages/Dashboard/Analytics/AnalyticsPage"),
);
const PoliciesView = lazy(
  () => import("../pages/Dashboard/Policies/PoliciesPage"),
);

const DualModeInfoLayout: FunctionComponent = () => {
  const authentication = useAuthenticationStore();
  if (authentication.isAuthenticated() && authentication.currentTeamId) {
    return <DashboardLayout />;
  }
  return <Outlet />;
};

const LegacyIncidentRedirect: FunctionComponent = () => {
  const { incidentId } = useParams<{ incidentId: string }>();
  return (
    <Navigate
      to={incidentId ? `/incidents/${incidentId}` : "/incidents"}
      replace
    />
  );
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
        {/* Dual-mode Monitoring Product Info & Guide */}
        <Route path="info" element={<DualModeInfoLayout />}>
          <Route index element={<ProductInfoPage />} />
          <Route path="monitoring" element={<Navigate to="/info" replace />} />
        </Route>

        {/* Hub-owned Auth & Organisation redirects (preserve legacy bookmarks) */}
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
        <Route
          path="billing/*"
          element={<ExternalRedirect to={getHubBillingUrl("monitoring")} />}
        />
        <Route
          path="team/escalation"
          element={<Navigate to="/alerting/escalation" replace />}
        />
        <Route
          path="team/*"
          element={<ExternalRedirect to={getHubTeamUrl()} />}
        />
        <Route
          path="settings/billing"
          element={<ExternalRedirect to={getHubBillingUrl("monitoring")} />}
        />
        <Route
          path="settings/usage"
          element={<ExternalRedirect to={getHubBillingUrl("monitoring")} />}
        />
        <Route
          path="settings/ai-agent"
          element={
            <ExternalRedirect to="https://agents.opsway.eu/?tab=policies" />
          }
        />
        <Route
          path="settings/*"
          element={<ExternalRedirect to={getHubSettingsUrl("general")} />}
        />
        <Route
          path="account/*"
          element={<ExternalRedirect to={getHubAccountUrl()} />}
        />
        <Route
          path="services/*"
          element={<ExternalRedirect to={`${HUB_BASE_URL}/services`} />}
        />

        {/* Standalone Monitoring Product Routes */}
        <Route
          element={
            <RestrictedRoute authenticated product="monitoring">
              <DashboardLayout />
            </RestrictedRoute>
          }
        >
          <Route index element={<Navigate to="monitors" replace />} />

          <Route path="monitors">
            <Route index path="" element={<MonitorsPage />} />
            <Route path=":id" element={<MonitorDetailPage />} />
            <Route
              path=":id/settings"
              element={
                <RestrictedRoute minRole={Role.ADMIN}>
                  <MonitorSettingsPage />
                </RestrictedRoute>
              }
            />
            <Route
              path=":monitorId/checks/:checkId"
              element={<CheckDetailPage />}
            />
            <Route path="create" element={<CreateMonitorPage />} />
          </Route>

          <Route path="alerting">
            <Route element={<AlertingPage />}>
              <Route index element={<AlertRulesTab />} />
              <Route
                path="escalation"
                element={
                  <RestrictedRoute minRole={Role.ADMIN}>
                    <EscalationTab />
                  </RestrictedRoute>
                }
              />
              <Route
                path="agent-triggers"
                element={
                  <RestrictedRoute minRole={Role.ADMIN}>
                    <MonitoringAgentTriggersTab />
                  </RestrictedRoute>
                }
              />
            </Route>
            <Route path="create" element={<AlertRuleCreatePage />} />
            <Route path=":ruleId" element={<AlertRuleDetailPage />} />
          </Route>

          <Route path="heartbeats">
            <Route index path="" element={<HeartbeatView />} />
            <Route path="create" element={<HeartbeatCreateView />} />
            <Route path=":heartbeatId" element={<HeartbeatDetailView />} />
          </Route>

          <Route path="incidents">
            <Route index path="" element={<IncidentsView />} />
            <Route path=":id/monitor" element={<IncidentsMonitorView />} />
            <Route path=":incidentId" element={<IncidentDetailView />} />
            <Route
              path="incident/:incidentId"
              element={<LegacyIncidentRedirect />}
            />
          </Route>

          <Route path="maintenance">
            <Route index path="" element={<MaintenanceView />} />
            <Route path=":id" element={<MaintenanceDetailView />} />
            <Route path="create" element={<MaintenanceCreateView />} />
          </Route>

          <Route path="changelogs">
            <Route index path="" element={<ChangelogView />} />
            <Route path=":id">
              <Route index path="" element={<ChangelogEntriesView />} />
              <Route
                path="create"
                element={
                  <RestrictedRoute minRole={Role.ADMIN}>
                    <ChangelogEntriesCreateView />
                  </RestrictedRoute>
                }
              />
              <Route
                path="entries/:entryId"
                element={<ChangelogEntriesDetailView />}
              />
            </Route>
          </Route>

          <Route path="status-pages" element={<StatusPagesView />} />
          <Route path="status-pages/:id" element={<StatusPagesDetailView />} />
          <Route
            path="status-pages/create"
            element={
              <RestrictedRoute minRole={Role.ADMIN}>
                <StatusPagesCreateView />
              </RestrictedRoute>
            }
          />

          <Route path="reports">
            <Route index path="" element={<ReportsView />} />
            <Route path=":id" element={<ReportDetailView />} />
          </Route>

          <Route path="analytics" element={<AnalyticsView />} />
          <Route path="policies" element={<PoliciesView />} />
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
