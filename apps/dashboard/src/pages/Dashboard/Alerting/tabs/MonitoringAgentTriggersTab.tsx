import { FunctionComponent } from "react";
import AgentTriggersPanel from "../../Agents/components/AgentTriggersPanel";

const MonitoringAgentTriggersTab: FunctionComponent = () => (
  <AgentTriggersPanel productFilter={["monitoring"]} />
);

export default MonitoringAgentTriggersTab;
