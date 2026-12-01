export type SubdomainMode = "hub" | "monitoring" | "agent-context" | "local";

/**
 * Opsway Hub (my.opsway.eu) is strictly the Control Plane app.
 * Products run as separate standalone apps on their own subdomains.
 */
export function getSubdomainMode(): SubdomainMode {
  return "hub";
}
