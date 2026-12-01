import { FunctionComponent } from "react";
import { Helmet } from "react-helmet";
import Container from "../../../components/Container/Container";
import { getSubdomainMode } from "../../../routes/subdomain";
import BillingTab from "../Settings/tabs/BillingTab";

const DESCRIPTIONS = {
  monitoring:
    "Manage your Opsway Monitoring plan, live quotas, usage analytics, and overage protection.",
  "agent-context":
    "Manage your Agent Context plan, live quotas, usage analytics, and overage protection.",
  hub: "Manage your Opsway Suite subscription, modular product add-ons, live quotas, and usage analytics.",
  local:
    "Manage your Opsway Suite subscription, modular product add-ons, live quotas, and usage analytics.",
} as const;

/** Standalone Usage & Billing page. Restricted to admins and owners. */
const BillingPage: FunctionComponent = () => {
  const subdomainMode = getSubdomainMode();

  return (
    <>
      <Helmet>
        <title>Usage &amp; Billing</title>
      </Helmet>

      <Container
        header="Usage & Billing"
        description={DESCRIPTIONS[subdomainMode]}
      >
        <BillingTab />
      </Container>
    </>
  );
};

export default BillingPage;
