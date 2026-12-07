export const HUB_BASE_URL = "https://my.opsway.eu";

function appendReturnTo(url: string, returnTo?: string): string {
  const target =
    returnTo ??
    (typeof window !== "undefined" ? window.location.href : undefined);
  if (!target) return url;
  const sep = url.includes("?") ? "&" : "?";
  return `${url}${sep}returnTo=${encodeURIComponent(target)}`;
}

export function getHubLoginUrl(
  returnTo?: string,
  hubBaseUrl: string = HUB_BASE_URL,
): string {
  return appendReturnTo(`${hubBaseUrl.replace(/\/+$/, "")}/login`, returnTo);
}

export function getHubBillingUrl(
  product?: string,
  returnTo?: string,
  hubBaseUrl: string = HUB_BASE_URL,
): string {
  const base = `${hubBaseUrl.replace(/\/+$/, "")}/billing`;
  const withProduct = product
    ? `${base}?product=${encodeURIComponent(product)}`
    : base;
  return appendReturnTo(withProduct, returnTo);
}

export function getHubTeamUrl(
  returnTo?: string,
  hubBaseUrl: string = HUB_BASE_URL,
): string {
  return appendReturnTo(`${hubBaseUrl.replace(/\/+$/, "")}/team`, returnTo);
}

export function getHubSettingsUrl(
  tab: "general" | "integrations" | "api-keys" | "data-planes" = "general",
  returnTo?: string,
  hubBaseUrl: string = HUB_BASE_URL,
): string {
  return appendReturnTo(
    `${hubBaseUrl.replace(/\/+$/, "")}/settings/${tab}`,
    returnTo,
  );
}

export function getHubDataPlanesUrl(
  returnTo?: string,
  hubBaseUrl: string = HUB_BASE_URL,
): string {
  return getHubSettingsUrl("data-planes", returnTo, hubBaseUrl);
}

export interface ProductDataPlaneRoute {
  mode: "managed_saas" | "byoc_tunnel";
  connected: boolean;
  status: string;
  displayName?: string;
  region?: string;
  agentVersion?: string;
  /** Hub reverse-tunnel proxy base URL when mode === "byoc_tunnel", empty string for direct SaaS. */
  proxyBaseUrl: string;
}

/**
 * Resolves whether a team has configured Model 2 (BYOC Data Plane via outbound opsway-relay)
 * for the given Opsway product slug. Falls back cleanly to Model 1 (Managed SaaS).
 */
export async function resolveProductDataPlane(
  teamId: number,
  product: "log_search" | "monitoring" | "pantomath" | "managed_agent",
  hubApiUrl: string = "https://api.opsway.eu",
): Promise<ProductDataPlaneRoute> {
  const managed: ProductDataPlaneRoute = {
    mode: "managed_saas",
    connected: true,
    status: "managed",
    proxyBaseUrl: "",
  };
  const apiBase = hubApiUrl.replace(/\/+$/, "");
  try {
    const res = await fetch(
      `${apiBase}/v1/teams/${teamId}/data-planes/${product}`,
      { credentials: "include" },
    );
    if (!res.ok) return managed;
    const data = (await res.json()) as Partial<ProductDataPlaneRoute>;
    if (data.mode === "byoc_tunnel") {
      return {
        mode: "byoc_tunnel",
        connected: Boolean(data.connected),
        status: data.status || (data.connected ? "connected" : "disconnected"),
        displayName: data.displayName,
        region: data.region,
        agentVersion: data.agentVersion,
        proxyBaseUrl: `${apiBase}/v1/teams/${teamId}/data-planes/${product}/proxy`,
      };
    }
    return managed;
  } catch {
    return managed;
  }
}

export function getHubAccountUrl(
  returnTo?: string,
  hubBaseUrl: string = HUB_BASE_URL,
): string {
  return appendReturnTo(`${hubBaseUrl.replace(/\/+$/, "")}/account`, returnTo);
}

export interface HubWorkspaceLink {
  id: "billing" | "team" | "settings";
  label: string;
  href: string;
}

export function getHubWorkspaceLinks(
  product?: string,
  hubBaseUrl: string = HUB_BASE_URL,
): HubWorkspaceLink[] {
  return [
    {
      id: "billing",
      label: "Usage & Billing ↗",
      href: getHubBillingUrl(product, undefined, hubBaseUrl),
    },
    {
      id: "team",
      label: "Team & Access ↗",
      href: getHubTeamUrl(undefined, hubBaseUrl),
    },
    {
      id: "settings",
      label: "Workspace Settings ↗",
      href: getHubSettingsUrl("general", undefined, hubBaseUrl),
    },
  ];
}
