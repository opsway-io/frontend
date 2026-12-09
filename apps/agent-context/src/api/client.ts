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

/**
 * Returns true when the requested API path is served by the Opsway Hub API
 * (https://api.opsway.eu) rather than the standalone Agent Context (Pantomath)
 * product API (https://agent-context.opsway.eu).
 *
 * Only native Pantomath endpoints (/v1/usage, /v1/products/*, /mcp/*) are
 * served directly by the standalone Pantomath API (or via Hub's BYOC tunnel
 * proxy when BYOC mode is active). All /v1/teams/:teamId/* control-plane and
 * Hub-proxied Agent Context routes are served by HUB_API_URL.
 */
export function isHubRoute(url?: string): boolean {
  if (!url) return false;
  const cleanPath = url.split("?")[0];

  if (
    /^\/v1\/(usage|products)(\/|$)/.test(cleanPath) ||
    /^\/mcp(\/|$)/.test(cleanPath)
  ) {
    return false;
  }

  return true;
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
    const token = await getProductToken();
    if (token) {
      config.headers = config.headers ?? {};
      config.headers.Authorization = `Bearer ${token}`;
    }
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
