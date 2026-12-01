export type SubdomainMode = "hub" | "monitoring" | "agent-context" | "local";

export function getSubdomainMode(): SubdomainMode {
  return "agent-context";
}
