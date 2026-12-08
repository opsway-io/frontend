export type AgentTab =
  | "investigations"
  | "triggers"
  | "policies"
  | "gateway"
  | "guide";

const VALID_AGENT_TABS = new Set<AgentTab>([
  "investigations",
  "triggers",
  "policies",
  "gateway",
  "guide",
]);

/**
 * Resolves the active Autonomous Agents section from the current pathname and
 * query string so both `Sidebar` and `AgentsPage` stay strictly in sync.
 */
export function resolveAgentTab(
  pathname: string,
  search: string,
): AgentTab | null {
  if (pathname.startsWith("/info")) {
    return "guide";
  }

  const tabParam = new URLSearchParams(search).get("tab");
  if (tabParam) {
    return VALID_AGENT_TABS.has(tabParam as AgentTab)
      ? (tabParam as AgentTab)
      : "investigations";
  }

  if (pathname.startsWith("/triggers")) return "triggers";
  if (pathname.startsWith("/policies")) return "policies";
  if (pathname.startsWith("/mcp")) return "gateway";
  if (pathname === "/" || pathname.startsWith("/investigations")) {
    return "investigations";
  }

  return null;
}
