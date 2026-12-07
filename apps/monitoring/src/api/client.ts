import { create } from "axios";
import env from "../env";

const DEFAULT_HUB_API_URL = "https://api.opsway.eu";

export function getHubApiUrl(): string {
  return (env.HUB_API_URL || DEFAULT_HUB_API_URL).replace(/\/+$/, "");
}

let productTokenGetter: (() => Promise<string | null>) | null = null;
let productSessionRefresher: (() => Promise<void>) | null = null;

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
 * (https://api.opsway.eu) rather than the standalone Monitoring API
 * (https://monitoring.opsway.eu).
 */
export function isHubRoute(url?: string, method?: string): boolean {
  if (!url) return false;
  const cleanPath = url.split("?")[0];
  const upperMethod = (method || "GET").toUpperCase();

  if (
    cleanPath.startsWith("/v1/auth") ||
    cleanPath.startsWith("/v1/users") ||
    cleanPath.startsWith("/v1/platform") ||
    cleanPath.startsWith("/v1/prober")
  ) {
    return true;
  }

  // Exact team metadata endpoint: /v1/teams/:id
  if (/^\/v1\/teams\/[^/]+\/?$/.test(cleanPath)) {
    return true;
  }

  // Hub-owned team control-plane sub-routes
  if (
    /^\/v1\/teams\/[^/]+\/(usage|users|service-catalog|billing|invitations|apikeys|integrations|notifications|alerting|changelogs)(\/|$)/.test(
      cleanPath,
    )
  ) {
    return true;
  }

  // Monitor sub-endpoints still served by Hub backend
  if (
    /^\/v1\/teams\/[^/]+\/monitors\/(incidents|bulk)(\/|$)/.test(cleanPath) ||
    /^\/v1\/teams\/[^/]+\/monitors\/[^/]+\/(checks|metrics|state)(\/|$)/.test(
      cleanPath,
    )
  ) {
    return true;
  }

  // Write mutations for status-pages, maintenance, heartbeats are still on Hub backend
  if (
    upperMethod !== "GET" &&
    /^\/v1\/teams\/[^/]+\/(status-pages|maintenance|heartbeats)(\/|$)/.test(
      cleanPath,
    )
  ) {
    return true;
  }

  return false;
}

/**
 * Shared axios instance for the Monitoring app. Automatically routes Hub
 * control-plane requests to HUB_API_URL (cookie auth) and standalone product
 * API requests to API_BASE_URL (Hub-issued RS256 Bearer JWT).
 */
const client = create({
  baseURL: env.API_BASE_URL,
  withCredentials: true,
});

client.interceptors.request.use(async (config) => {
  const hubBase = getHubApiUrl();
  const productBase = (env.API_BASE_URL || "").replace(/\/+$/, "");

  if (isHubRoute(config.url, config.method)) {
    config.baseURL = hubBase;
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
