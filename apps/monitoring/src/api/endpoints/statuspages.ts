import client from "../client";

interface StatusPageGroup {
  id?: number;
  name: string;
  container?: string;
  order: number;
  monitorIds: number[];
}

export interface StatusPage {
  id: number;
  name: string;
  domain: string;
  logoUrl: string;
  logoLink: string;
  faviconUrl: string;
  layout: string;
  customCss: string;
  headerHtml: string;
  footerHtml: string;
  customComponentsHtml: string;
  showBranding: boolean;
  isPrivate: boolean;
  supportUrl: string;
  monitorIds: number[];
  groups: StatusPageGroup[];
  createdAt: string;
  updatedAt: string;
}

export interface GetStatusPagesResponse {
  statusPages: StatusPage[];
}

export const getStatusPages = async (
  teamId: number,
): Promise<GetStatusPagesResponse> => {
  const { data } = await client.get<GetStatusPagesResponse>(
    `/v1/teams/${teamId}/status-pages`,
  );
  return data;
};

export const getStatusPage = async (
  teamId: number,
  statusPageId: number,
): Promise<StatusPage> => {
  const { data } = await client.get<StatusPage>(
    `/v1/teams/${teamId}/status-pages/${statusPageId}`,
  );
  return data;
};

export interface PostStatusPageRequest {
  name: string;
  domain: string;
}

export const createStatusPage = async (
  teamId: number,
  payload: PostStatusPageRequest,
): Promise<StatusPage> => {
  const { data } = await client.post<StatusPage>(
    `/v1/teams/${teamId}/status-pages`,
    payload,
  );
  return data;
};

export interface PutStatusPageRequest {
  name: string;
  domain: string;
  logoUrl?: string;
  logoLink?: string;
  faviconUrl?: string;
  layout?: string;
  customCss?: string;
  headerHtml?: string;
  footerHtml?: string;
  customComponentsHtml?: string;
  showBranding?: boolean;
  isPrivate?: boolean;
  supportUrl?: string;
  password?: string;
  monitorIds?: number[];
  groups?: StatusPageGroup[];
}

export const updateStatusPage = async (
  teamId: number,
  statusPageId: number,
  payload: PutStatusPageRequest,
): Promise<StatusPage> => {
  const { data } = await client.put<StatusPage>(
    `/v1/teams/${teamId}/status-pages/${statusPageId}`,
    payload,
  );
  return data;
};

export const deleteStatusPage = async (
  teamId: number,
  statusPageId: number,
): Promise<void> => {
  await client.delete(`/v1/teams/${teamId}/status-pages/${statusPageId}`);
};

export interface StatusPageSubscriber {
  id: number;
  statusPageId: number;
  email: string;
  channel: "EMAIL" | "WEBHOOK" | "SMS" | "SLACK" | string;
  destination?: string;
  verified: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface GetStatusPageSubscribersResponse {
  subscribers: StatusPageSubscriber[];
}

export const getStatusPageSubscribers = async (
  teamId: number,
  statusPageId: number,
): Promise<GetStatusPageSubscribersResponse> => {
  const { data } = await client.get<
    GetStatusPageSubscribersResponse | StatusPageSubscriber[]
  >(`/v1/teams/${teamId}/status-pages/${statusPageId}/subscribers`);
  if (Array.isArray(data)) {
    return { subscribers: data };
  }
  return { subscribers: data?.subscribers ?? [] };
};

export const deleteStatusPageSubscriber = async (
  teamId: number,
  statusPageId: number,
  subscriberId: number,
): Promise<void> => {
  await client.delete(
    `/v1/teams/${teamId}/status-pages/${statusPageId}/subscribers/${subscriberId}`,
  );
};
