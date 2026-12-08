import { FunctionComponent } from "react";
import { Helmet } from "react-helmet";
import Container from "../../../components/Container/Container";
import RouteTabs, { RouteTab } from "../../../components/RouteTabs/RouteTabs";

const TABS: RouteTab[] = [
  { label: "General", path: "/settings/general" },
  { label: "Integrations", path: "/settings/integrations" },
  { label: "API Keys", path: "/settings/api-keys" },
  { label: "Data Planes", path: "/settings/data-planes" },
  { label: "Audit Log", path: "/settings/audit-logs" },
];

/** Team-wide workspace settings. The route is restricted to admins and owners. */
const SettingsPage: FunctionComponent = () => (
  <>
    <Helmet>
      <title>Settings</title>
    </Helmet>

    <Container
      header="Settings"
      description="Manage your workspace profile, webhook integrations, API keys, and BYOC data planes."
    >
      <RouteTabs tabs={TABS} />
    </Container>
  </>
);

export default SettingsPage;
