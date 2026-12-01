export type SubdomainMode = "hub" | "monitoring" | "agent-context" | "local";

/**
 * Opsway Monitoring (monitoring.opsway.eu) is a standalone product app.
 */
export function getSubdomainMode(): SubdomainMode {
  return "monitoring";
}
