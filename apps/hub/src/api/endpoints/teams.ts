import client from "../client";

export interface IGetTeamResponse {
  id: number;
  name: string;
  displayName: string;
  paymentPlan: string;
  avatarUrl: string;
  weeklyReportEnabled?: boolean;
  slackWebhookUrl?: string;
  discordWebhookUrl?: string;
  telegramChatId?: string;
  datadogWebhookUrl?: string;
  newRelicWebhookUrl?: string;
  microsoftTeamsWebhookUrl?: string;
  webhookUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export async function getTeam(
  teamId: string | number,
): Promise<IGetTeamResponse> {
  const response = await client.get<IGetTeamResponse>(`/v1/teams/${teamId}`);
  return response.data;
}

export interface IPutTeamRequest {
  displayName: string;
  weeklyReportEnabled?: boolean;
  slackWebhookUrl?: string;
  discordWebhookUrl?: string;
  telegramChatId?: string;
  datadogWebhookUrl?: string;
  newRelicWebhookUrl?: string;
  microsoftTeamsWebhookUrl?: string;
  webhookUrl?: string;
}

export async function putTeam(
  teamId: string | number,
  data: IPutTeamRequest,
): Promise<void> {
  await client.put(`/v1/teams/${teamId}`, data);
}

export async function testTeamIntegration(
  teamId: string | number,
  channel: string,
  target?: string,
): Promise<{ status: string; channel: string; message?: string }> {
  const response = await client.post(
    `/v1/teams/${teamId}/integrations/test`,
    { channel, ...(target !== undefined ? { target } : {}) },
  );
  return response.data;
}

export interface IGetTeamUsersResponse {
  totalCount: number;
  users: IGetTeamUserResponse[];
}

export interface IGetTeamUserResponse {
  id: number;
  name: string;
  email: string;
  displayName: string;
  avatarUrl?: string;
  role: string;
}

export async function getUsers(
  teamId: string | number,
  offset?: number,
  limit?: number,
  query?: string,
  role?: string,
): Promise<IGetTeamUsersResponse> {
  const response = await client.get(`/v1/teams/${teamId}/users`, {
    params: {
      offset,
      limit,
      query,
      role,
    },
  });

  return response.data;
}

export async function removeUser(
  teamId: string | number,
  userId: string | number,
): Promise<void> {
  return await client.delete(`/v1/teams/${teamId}/users/${userId}`);
}

interface IPostTeamNameAvailableRequest {
  name: string;
}

export interface IPostTeamNameAvailableResponse {
  available: boolean;
}

export async function postNameAvailable(
  name: string,
): Promise<IPostTeamNameAvailableResponse> {
  const body: IPostTeamNameAvailableRequest = { name };
  const response = await client.post<IPostTeamNameAvailableResponse>(
    `/v1/teams/available`,
    body,
  );
  return response.data;
}

interface IPostTeamRequest {
  name: string;
  displayName: string;
}

export interface IPostTeamResponse {
  id: number;
  name: string;
  displayName: string;
  createdAt: string;
  updatedAt: string;
}

export async function postTeam(
  name: string,
  displayName: string,
): Promise<IPostTeamResponse> {
  const body: IPostTeamRequest = { name, displayName };
  const response = await client.post<IPostTeamResponse>(`/v1/teams`, body);

  return response.data;
}

export async function deleteTeam(teamId: string | number): Promise<void> {
  await client.delete(`/v1/teams/${teamId}`);
}

export interface IPutTeamUserRequest {
  role: string;
}

export async function putTeamUser(
  teamId: string | number,
  userId: string | number,
  data: IPutTeamUserRequest,
): Promise<void> {
  await client.put(`/v1/teams/${teamId}/users/${userId}`, data);
}

export interface IPostTeamUserInviteRequest {
  email: string;
  role: string;
}

export async function postTeamUserInvite(
  teamId: string | number,
  data: IPostTeamUserInviteRequest,
): Promise<void> {
  await client.post(`/v1/teams/${teamId}/users/invites`, data);
}

interface IGetTeamUsersInviteResponse {
  email: string;
  role: string;
  createdAt: string;
}

export interface IGetTeamUsersInvitesResponse {
  invites: IGetTeamUsersInviteResponse[];
}

export async function getInvitations(
  teamId: string | number,
): Promise<IGetTeamUsersInvitesResponse> {
  const response = await client.get<IGetTeamUsersInvitesResponse>(
    `/v1/teams/${teamId}/users/invites`,
  );
  return response.data;
}

export async function deleteInvitation(
  teamId: string | number,
  email: string,
): Promise<void> {
  await client.delete(
    `/v1/teams/${teamId}/users/invites/${encodeURIComponent(email)}`,
  );
}

export async function updateAvatar(
  teamId: number | string,
  data: string | Blob,
): Promise<void> {
  const form = new FormData();
  form.append("file", data);

  await client.put(`/v1/teams/${teamId}/avatar`, form);
}

export async function acceptInvite(token: string): Promise<void> {
  await client.post(`/v1/teams/invites/accept`, { token });
}

/**
 * Changes the team's plan. Returns a Stripe checkout URL the user must be
 * sent to, or an empty string when the change was applied directly.
 */
export async function postCreateCheckoutSession(
  teamId: string | number,
  plan: string,
  returnUrl?: string,
): Promise<string> {
  const response = await client.post<string>(
    `/v1/teams/${teamId}/create-checkout-session`,
    { plan, ...(returnUrl ? { returnUrl } : {}) },
  );

  return response.data;
}

export interface IPostCustomerPortalResponse {
  url: string;
}

export async function postCustomerPortal(
  teamId: string | number,
  returnUrl?: string,
): Promise<IPostCustomerPortalResponse> {
  const response = await client.post<IPostCustomerPortalResponse>(
    `/v1/teams/${teamId}/customer-portal`,
    returnUrl ? { returnUrl } : undefined,
  );

  return response.data;
}

export type BillingTier = "FREE" | "PRO" | "SCALE" | "ENTERPRISE";
export type BillableProduct =
  | "monitoring"
  | "log_search"
  | "pantomath"
  | "managed_agent"
  | "platform";

export interface IBillingSummaryResponse {
  teamId: number;
  paymentPlan: BillingTier;
  canManageBilling: boolean;
  hasActiveSubscription?: boolean;
  enterprisePlatformEnabled?: boolean;
  subscription?: {
    stripeSubscriptionId?: string;
    baseTier: BillingTier;
    status: string;
    currentPeriodStart?: string;
    currentPeriodEnd?: string;
    cancelAtPeriodEnd: boolean;
  } | null;
  entitlements: {
    id: number;
    teamId: number;
    product: BillableProduct;
    tier: BillingTier;
    source?: "PRODUCT" | "SUITE" | "ADDON";
    enabled: boolean;
    monthlyQuota: number;
    currentUsage: number;
    usageResetAt?: string;
  }[];
  catalog: {
    currency: string;
    unlimitedSeats?: boolean;
    plans: {
      id: BillingTier;
      name: string;
      description: string;
      price: number;
      currency: string;
      interval: string;
      lookupKey: string;
      highlighted?: boolean;
      features: string[];
    }[];
    addons: {
      product: "monitoring" | "log_search" | "pantomath" | "managed_agent";
      name: string;
      description: string;
      subdomain: string;
      tiers: {
        tier: BillingTier;
        name: string;
        price: number;
        currency: string;
        lookupKey: string;
        monthlyQuota: number;
        quotaUnit: string;
        summary?: string;
        overageRate?: string;
        features?: string[];
      }[];
    }[];
    enterprisePlatform?: {
      product: "platform";
      tier: "ENTERPRISE";
      name: string;
      description: string;
      price: number;
      currency: string;
      interval: string;
      lookupKey: string;
      features: string[];
    } | null;
  };
}

export async function getBillingSummary(
  teamId: string | number,
): Promise<IBillingSummaryResponse> {
  const response = await client.get<IBillingSummaryResponse>(
    `/v1/teams/${teamId}/billing/summary`,
  );
  return response.data;
}

export async function postProductAddon(
  teamId: string | number,
  product: BillableProduct,
  tier: BillingTier,
  returnUrl?: string,
): Promise<{ checkoutUrl?: string }> {
  const response = await client.post<{ checkoutUrl?: string }>(
    `/v1/teams/${teamId}/billing/addons`,
    { product, tier, ...(returnUrl ? { returnUrl } : {}) },
  );
  return response.data;
}

export async function postResumeSubscription(
  teamId: string | number,
): Promise<void> {
  await client.post(`/v1/teams/${teamId}/billing/resume`);
}

export interface IGetProductsResponse {
  products: {
    id: string;
    name: string;
    price: number;
    currency: string;
    lookupKey: string;
    marketing_features: string[];
  }[];
}

export async function getProducts(
  teamId: string | number,
): Promise<IGetProductsResponse> {
  const response = await client.get<IGetProductsResponse>(
    `/v1/teams/${teamId}/products`,
  );

  return response.data;
}

export interface IGetApiKeysResponseApiKey {
  id: number;
  name: string;
  prefix?: string;
  scopes?: string[];
  expiresAt?: string | null;
  lastUsedAt?: string | null;
  createdAt: string;
}

export interface IGetApiKeysResponse {
  apiKeys: IGetApiKeysResponseApiKey[];
}

export async function getApiKeys(
  teamId: string | number,
): Promise<IGetApiKeysResponse> {
  const response = await client.get<IGetApiKeysResponse>(
    `/v1/teams/${teamId}/apikeys`,
  );
  return response.data;
}

export interface IPostApiKeyRequest {
  name: string;
  scopes?: string[];
  expiresInDays?: number;
}

export interface IPostApiKeyResponse {
  plaintextKey: string;
}

export async function createApiKey(
  teamId: string | number,
  data: IPostApiKeyRequest,
): Promise<IPostApiKeyResponse> {
  const response = await client.post<IPostApiKeyResponse>(
    `/v1/teams/${teamId}/apikeys`,
    data,
  );
  return response.data;
}

export async function deleteApiKey(
  teamId: string | number,
  keyId: string | number,
): Promise<void> {
  await client.delete(`/v1/teams/${teamId}/apikeys/${keyId}`);
}

interface OnCallRotation {
  userId: number;
  tier: number;
}

export interface EscalationPolicy {
  name: string;
  escalationTimeoutMinutes: number;
  enforcedChannel?: string;
  rotations: OnCallRotation[];
}

export async function getEscalationPolicy(
  teamId: number,
): Promise<EscalationPolicy> {
  const response = await client.get(`/v1/teams/${teamId}/escalation`);
  return response?.data;
}

export async function putEscalationPolicy(
  teamId: number,
  policy: EscalationPolicy,
): Promise<void> {
  await client.put(`/v1/teams/${teamId}/escalation`, policy);
}

export interface IWorkspaceAuditLog {
  id: number;
  teamId: number;
  userId?: number;
  actorEmail?: string;
  action: string;
  resource: string;
  resourceId?: string;
  details?: string;
  ipAddress?: string;
  createdAt: string;
}

export interface IGetTeamAuditLogsResponse {
  logs: IWorkspaceAuditLog[];
  total: number;
}

export async function getTeamAuditLogs(
  teamId: string | number,
  offset = 0,
  limit = 50,
): Promise<IGetTeamAuditLogsResponse> {
  const response = await client.get<IGetTeamAuditLogsResponse>(
    `/v1/teams/${teamId}/audit-logs`,
    { params: { offset, limit } },
  );
  return response.data;
}
