import { FunctionComponent } from "react";
import { AgentInvestigationWidget } from "@opsway/shell";

const MonitoringAgentTriggersTab: FunctionComponent = () => {
  return (
    <AgentInvestigationWidget
      sourceProduct="monitoring"
      resourceLabel="Monitoring Trigger Rules & Autonomous RCA"
      agentsBaseUrl="https://agents.opsway.eu/?tab=triggers&product=monitoring"
    />
  );
};

export default MonitoringAgentTriggersTab;
