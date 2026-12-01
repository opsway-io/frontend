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
  tab: "general" | "integrations" | "api-keys" = "general",
  returnTo?: string,
  hubBaseUrl: string = HUB_BASE_URL,
): string {
  return appendReturnTo(
    `${hubBaseUrl.replace(/\/+$/, "")}/settings/${tab}`,
    returnTo,
  );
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
