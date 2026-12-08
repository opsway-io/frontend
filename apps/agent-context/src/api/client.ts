import { create } from "axios";
import env from "../env";

const DEFAULT_HUB_API_URL = "https://api.opsway.eu";

export function getHubApiUrl(): string {
  return (env.HUB_API_URL || DEFAULT_HUB_API_URL).replace(/\/+$/, "");
}

let productTokenGetter: (() => Promise<string | null>) | null = null;
let productSessionRefresher: (() => Promise<void>) | null = null;
let dataPlaneProxyBase: string | null = null;

export function setDataPlaneProxyBase(base: string | null) {
  dataPlaneProxyBase = base ? base.replace(/\/+$/, "") : null;
}

export async function resolvePantomathDataPlane(
  teamId?: number | null,
): Promise<string | null> {
  if (!teamId) {
    setDataPlaneProxyBase(null);
    return null;
  }
  const hubBase = getHubApiUrl();
  try {
    const res = await fetch(
      `${hubBase}/v1/teams/${teamId}/data-planes/pantomath`,
      { credentials: "include" },
    );
    if (!res.ok) {
      setDataPlaneProxyBase(null);
      return null;
    }
    const data = (await res.json()) as { mode?: string };
    if (data.mode === "byoc_tunnel") {
      const proxyBase = `${hubBase}/v1/teams/${teamId}/data-planes/pantomath/proxy`;
      setDataPlaneProxyBase(proxyBase);
      return proxyBase;
    }
  } catch {
    // Fall back to direct Managed SaaS on network errors.
  }
  setDataPlaneProxyBase(null);
  return null;
}

export function setProductTokenProvider(
  getter: (() => Promise<string | null>) | null,
  refresher?: (() => Promise<void>) | null,
) {
  productTokenGetter = getter;
  productSessionRefresher = refresher ?? null;
}

export async function getProductToken(): Promise<string | null> {
  return productTokenGetter ? productTokenGetter() : null;
}

export async function refreshProductSession(): Promise<void> {
  if (productSessionRefresher) {
    await productSessionRefresher();
  }
}

export function isHubRoute(url?: string): boolean {
  if (!url) return false;
  const cleanPath = url.split("?")[0];
  if (
    cleanPath.startsWith("/v1/auth") ||
    cleanPath.startsWith("/v1/users") ||
    cleanPath.startsWith("/v1/platform")
  ) {
    return true;
  }
  if (/^\/v1\/teams\/[^/]+\/?$/.test(cleanPath)) {
    return true;
  }
  if (
    /^\/v1\/teams\/[^/]+\/(usage|users|service-catalog|billing|invitations|apikeys|integrations|notifications)(\/|$)/.test(
      cleanPath,
    )
  ) {
    return true;
  }
  return false;
}

const client = create({
  baseURL: env.API_BASE_URL,
  withCredentials: true,
});

client.interceptors.request.use(async (config) => {
  const hubBase = getHubApiUrl();
  const productBase = (env.API_BASE_URL || "").replace(/\/+$/, "");

  if (isHubRoute(config.url)) {
    config.baseURL = hubBase;
    config.withCredentials = true;
    return config;
  }

  if (dataPlaneProxyBase) {
    config.baseURL = dataPlaneProxyBase;
    config.withCredentials = true;
    return config;
  }

  if (productBase && productBase !== hubBase) {
    config.baseURL = productBase;
    const token = await getProductToken();
    if (token) {
      config.headers = config.headers ?? {};
      config.headers.Authorization = `Bearer ${token}`;
    }
  }

  return config;
});

export default client;
