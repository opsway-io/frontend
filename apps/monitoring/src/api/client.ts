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
 *
 * All Monitoring product routes (monitors, incidents, alerting, escalation,
 * heartbeats, maintenance, status-pages, changelogs, reports, metrics,
 * settings, prober locations, and public status pages) are served directly by
 * the standalone Monitoring API using Hub-issued RS256 product-session JWTs.
 */
export function isHubRoute(url?: string): boolean {
  if (!url) return false;
  const cleanPath = url.split("?")[0];

  if (
    /^\/v1\/teams\/[^/]+\/(settings|monitors|incidents|alerting|escalation|heartbeats|maintenance|status-pages|changelogs|reports|metrics)(\/|$)/.test(
      cleanPath,
    ) ||
    cleanPath.startsWith("/v1/prober/") ||
    cleanPath.startsWith("/v1/public/status-pages/")
  ) {
    return false;
  }

  return true;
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

  if (isHubRoute(config.url)) {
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
