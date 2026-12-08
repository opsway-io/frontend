import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import useAuthenticationStore from "./authentication.store";
import {
  getAgentConfig,
  getAgentTriggers,
  createAgentTrigger,
  updateAgentTrigger,
  deleteAgentTrigger,
  triggerAgentEvent,
  AgentTriggerRule,
  getEntitlements,
  getTeamInvestigations,
  getIncidentInvestigations,
  getLogSearchServices,
  getServiceCatalog,
  getTeamUsage,
  setActivePantomathProduct,
  queryPantomath,
  getPantomathProductRepos,
  createPantomathProduct,
  addPantomathProductRepos,
  deletePantomathProduct,
  syncPantomathProduct,
  deletePantomathProductRepo,
  PantomathIndexingOptions,
  CreatePantomathProductPayload,
  PantomathQueryPayload,
  getLogSettings,
  getRetentionSettings,
  updateLogSettings,
  updateRetentionSettings,
  type UpdateRetentionSettingsPayload,
  LogSettings,
  updateOverageSettings,
  UsageRange,
  triggerInvestigation,
  approveRemediation,
  rejectRemediation,
  testAgentActionNotification,
  updateAgentConfig,
  updateEntitlement,
  upsertServiceCatalogItem,
  deleteServiceCatalogItem,
  ServiceCatalogItem,
  AgentConfig,
} from "../api/endpoints/suite";

function requireTeamId(teamId?: number | null): number {
  if (!teamId || teamId <= 0) {
    throw new Error("No active Opsway team selected.");
  }
  return teamId;
}

export function useEntitlements() {
  const currentTeamId = useAuthenticationStore((s) => s.currentTeamId);
  return useQuery({
    queryKey: ["entitlements", currentTeamId],
    queryFn: () => getEntitlements(requireTeamId(currentTeamId)),
    enabled: !!currentTeamId,
  });
}

export function useUpdateEntitlement() {
  const queryClient = useQueryClient();
  const currentTeamId = useAuthenticationStore((s) => s.currentTeamId);

  return useMutation({
    mutationFn: ({ product, tier, enabled }: { product: string; tier: string; enabled: boolean }) =>
      updateEntitlement(requireTeamId(currentTeamId), product, tier, enabled),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["entitlements", currentTeamId] });
    },
  });
}

export function useServiceCatalog() {
  const currentTeamId = useAuthenticationStore((s) => s.currentTeamId);
  return useQuery({
    queryKey: ["serviceCatalog", currentTeamId],
    queryFn: () => getServiceCatalog(requireTeamId(currentTeamId)),
    enabled: !!currentTeamId,
  });
}

export function useUpsertServiceCatalogItem() {
  const queryClient = useQueryClient();
  const currentTeamId = useAuthenticationStore((s) => s.currentTeamId);

  return useMutation({
    mutationFn: (item: Partial<ServiceCatalogItem>) =>
      upsertServiceCatalogItem(requireTeamId(currentTeamId), item),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["serviceCatalog", currentTeamId] });
    },
  });
}

export function useDeleteServiceCatalogItem() {
  const queryClient = useQueryClient();
  const currentTeamId = useAuthenticationStore((s) => s.currentTeamId);

  return useMutation({
    mutationFn: (serviceId: number) =>
      deleteServiceCatalogItem(requireTeamId(currentTeamId), serviceId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["serviceCatalog", currentTeamId] });
    },
  });
}

export function useAgentConfig() {
  const currentTeamId = useAuthenticationStore((s) => s.currentTeamId);
  return useQuery({
    queryKey: ["agentConfig", currentTeamId],
    queryFn: () => getAgentConfig(requireTeamId(currentTeamId)),
    enabled: !!currentTeamId,
  });
}

export function useUpdateAgentConfig() {
  const queryClient = useQueryClient();
  const currentTeamId = useAuthenticationStore((s) => s.currentTeamId);

  return useMutation({
    mutationFn: (cfg: Partial<AgentConfig>) =>
      updateAgentConfig(requireTeamId(currentTeamId), cfg),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["agentConfig", currentTeamId] });
    },
  });
}

export function useTestAgentNotification() {
  const currentTeamId = useAuthenticationStore((s) => s.currentTeamId);

  return useMutation({
    mutationFn: (channels?: string[]) =>
      testAgentActionNotification(requireTeamId(currentTeamId), channels),
  });
}

export function useTeamInvestigations(limit = 50) {
  const currentTeamId = useAuthenticationStore((s) => s.currentTeamId);
  return useQuery({
    queryKey: ["teamInvestigations", currentTeamId, limit],
    queryFn: () => getTeamInvestigations(requireTeamId(currentTeamId), limit),
    enabled: !!currentTeamId,
    refetchInterval: (query) => {
      const invs = query.state.data?.investigations;
      if (invs && invs.some((inv) => inv.status === "RUNNING" || inv.status === "QUEUED")) {
        return 2500;
      }
      return false;
    },
  });
}

export function useIncidentInvestigations(incidentId: number) {
  const currentTeamId = useAuthenticationStore((s) => s.currentTeamId);
  return useQuery({
    queryKey: ["incidentInvestigations", currentTeamId, incidentId],
    queryFn: () => getIncidentInvestigations(requireTeamId(currentTeamId), incidentId),
    enabled: !!currentTeamId && incidentId > 0,
    refetchInterval: (query) => {
      const invs = query.state.data?.investigations;
      if (invs && invs.length > 0 && (invs[0].status === "RUNNING" || invs[0].status === "QUEUED")) {
        return 2000;
      }
      return false;
    },
  });
}

export function useTriggerInvestigation(incidentId: number) {
  const queryClient = useQueryClient();
  const currentTeamId = useAuthenticationStore((s) => s.currentTeamId);

  return useMutation({
    mutationFn: (userPrompt?: string) =>
      triggerInvestigation(requireTeamId(currentTeamId), incidentId, userPrompt),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["teamInvestigations", currentTeamId] });
      queryClient.invalidateQueries({ queryKey: ["incidentInvestigations", currentTeamId, incidentId] });
      queryClient.invalidateQueries({ queryKey: ["incidents", currentTeamId] });
    },
  });
}

export function useApproveRemediation(incidentId?: number) {
  const queryClient = useQueryClient();
  const currentTeamId = useAuthenticationStore((s) => s.currentTeamId);

  return useMutation({
    mutationFn: ({ investigationId, actionId }: { investigationId: number; actionId: number }) =>
      approveRemediation(requireTeamId(currentTeamId), investigationId, actionId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["teamInvestigations", currentTeamId] });
      if (incidentId) {
        queryClient.invalidateQueries({ queryKey: ["incidentInvestigations", currentTeamId, incidentId] });
      }
      queryClient.invalidateQueries({ queryKey: ["incidents", currentTeamId] });
    },
  });
}

export function useRejectRemediation(incidentId?: number) {
  const queryClient = useQueryClient();
  const currentTeamId = useAuthenticationStore((s) => s.currentTeamId);

  return useMutation({
    mutationFn: ({ investigationId, actionId }: { investigationId: number; actionId: number }) =>
      rejectRemediation(requireTeamId(currentTeamId), investigationId, actionId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["teamInvestigations", currentTeamId] });
      if (incidentId) {
        queryClient.invalidateQueries({ queryKey: ["incidentInvestigations", currentTeamId, incidentId] });
      }
      queryClient.invalidateQueries({ queryKey: ["incidents", currentTeamId] });
    },
  });
}

export function useLogSettings() {
  const currentTeamId = useAuthenticationStore((s) => s.currentTeamId);
  return useQuery({
    queryKey: ["logSettings", currentTeamId],
    queryFn: () => getLogSettings(requireTeamId(currentTeamId)),
    enabled: !!currentTeamId,
  });
}

export function useUpdateLogSettings() {
  const queryClient = useQueryClient();
  const currentTeamId = useAuthenticationStore((s) => s.currentTeamId);

  return useMutation({
    mutationFn: (payload: Partial<LogSettings>) =>
      updateLogSettings(requireTeamId(currentTeamId), payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["logSettings", currentTeamId] });
      queryClient.invalidateQueries({ queryKey: ["retentionSettings", currentTeamId] });
      queryClient.invalidateQueries({ queryKey: ["teamUsage", currentTeamId] });
    },
  });
}

export function useRetentionSettings() {
  const currentTeamId = useAuthenticationStore((s) => s.currentTeamId);
  return useQuery({
    queryKey: ["retentionSettings", currentTeamId],
    queryFn: () => getRetentionSettings(requireTeamId(currentTeamId)),
    enabled: !!currentTeamId,
  });
}

export function useUpdateRetentionSettings() {
  const queryClient = useQueryClient();
  const currentTeamId = useAuthenticationStore((s) => s.currentTeamId);

  return useMutation({
    mutationFn: (payload: UpdateRetentionSettingsPayload) =>
      updateRetentionSettings(requireTeamId(currentTeamId), payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["retentionSettings", currentTeamId] });
      queryClient.invalidateQueries({ queryKey: ["logSettings", currentTeamId] });
      queryClient.invalidateQueries({ queryKey: ["teamUsage", currentTeamId] });
    },
  });
}

export function useLogSearchServices() {
  const currentTeamId = useAuthenticationStore((s) => s.currentTeamId);
  return useQuery({
    queryKey: ["logSearchServices", currentTeamId],
    queryFn: () => getLogSearchServices(requireTeamId(currentTeamId)),
    enabled: !!currentTeamId,
  });
}

export function useAgentTriggers() {
  const currentTeamId = useAuthenticationStore((s) => s.currentTeamId);
  return useQuery({
    queryKey: ["agentTriggers", currentTeamId],
    queryFn: () => getAgentTriggers(requireTeamId(currentTeamId)),
    enabled: !!currentTeamId,
  });
}

export function useCreateAgentTrigger() {
  const queryClient = useQueryClient();
  const currentTeamId = useAuthenticationStore((s) => s.currentTeamId);
  return useMutation({
    mutationFn: (rule: Partial<AgentTriggerRule>) => createAgentTrigger(requireTeamId(currentTeamId), rule),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["agentTriggers", currentTeamId] });
    },
  });
}

export function useUpdateAgentTrigger() {
  const queryClient = useQueryClient();
  const currentTeamId = useAuthenticationStore((s) => s.currentTeamId);
  return useMutation({
    mutationFn: ({ ruleId, rule }: { ruleId: number; rule: Partial<AgentTriggerRule> }) =>
      updateAgentTrigger(requireTeamId(currentTeamId), ruleId, rule),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["agentTriggers", currentTeamId] });
    },
  });
}

export function useDeleteAgentTrigger() {
  const queryClient = useQueryClient();
  const currentTeamId = useAuthenticationStore((s) => s.currentTeamId);
  return useMutation({
    mutationFn: (ruleId: number) => deleteAgentTrigger(requireTeamId(currentTeamId), ruleId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["agentTriggers", currentTeamId] });
    },
  });
}

export function useTriggerAgentEvent() {
  const queryClient = useQueryClient();
  const currentTeamId = useAuthenticationStore((s) => s.currentTeamId);
  return useMutation({
    mutationFn: (payload: Parameters<typeof triggerAgentEvent>[1]) =>
      triggerAgentEvent(requireTeamId(currentTeamId), payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["teamInvestigations", currentTeamId] });
      queryClient.invalidateQueries({ queryKey: ["incidents", currentTeamId] });
    },
  });
}

export function useTeamUsage(range: UsageRange = "current_cycle") {
  const currentTeamId = useAuthenticationStore((s) => s.currentTeamId);
  return useQuery({
    queryKey: ["teamUsage", currentTeamId, range],
    queryFn: () => getTeamUsage(requireTeamId(currentTeamId), range),
    enabled: !!currentTeamId,
  });
}

export function useUpdateOverageSettings() {
  const queryClient = useQueryClient();
  const currentTeamId = useAuthenticationStore((s) => s.currentTeamId);
  return useMutation({
    mutationFn: ({
      allowOverage,
      overageSpendCapCents,
    }: {
      allowOverage: boolean;
      overageSpendCapCents: number | null;
    }) => updateOverageSettings(requireTeamId(currentTeamId), allowOverage, overageSpendCapCents),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["teamUsage", currentTeamId] });
    },
  });
}

export function useSetActivePantomathProduct() {
  const queryClient = useQueryClient();
  const currentTeamId = useAuthenticationStore((s) => s.currentTeamId);
  return useMutation({
    mutationFn: (product: string) => setActivePantomathProduct(requireTeamId(currentTeamId), product),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["teamUsage", currentTeamId] });
    },
  });
}

export function useQueryPantomath() {
  const queryClient = useQueryClient();
  const currentTeamId = useAuthenticationStore((s) => s.currentTeamId);
  return useMutation({
    mutationFn: (payload: PantomathQueryPayload) =>
      queryPantomath(requireTeamId(currentTeamId), payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["teamUsage", currentTeamId] });
    },
  });
}

export function usePantomathProductRepos(product: string | null) {
  const currentTeamId = useAuthenticationStore((s) => s.currentTeamId);
  return useQuery({
    queryKey: ["pantomathProductRepos", currentTeamId, product],
    queryFn: () => getPantomathProductRepos(requireTeamId(currentTeamId), product!),
    enabled: !!currentTeamId && !!product,
  });
}

export function useCreatePantomathProduct() {
  const queryClient = useQueryClient();
  const currentTeamId = useAuthenticationStore((s) => s.currentTeamId);
  return useMutation({
    mutationFn: (payload: CreatePantomathProductPayload) =>
      createPantomathProduct(requireTeamId(currentTeamId), payload),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["teamUsage", currentTeamId] });
      queryClient.invalidateQueries({
        queryKey: ["pantomathProductRepos", currentTeamId, variables.product],
      });
    },
  });
}

export function useAddPantomathProductRepos() {
  const queryClient = useQueryClient();
  const currentTeamId = useAuthenticationStore((s) => s.currentTeamId);
  return useMutation({
    mutationFn: ({
      product,
      repos,
      opts,
    }: {
      product: string;
      repos: string[];
      opts?: PantomathIndexingOptions;
    }) => addPantomathProductRepos(requireTeamId(currentTeamId), product, repos, opts),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["teamUsage", currentTeamId] });
      queryClient.invalidateQueries({
        queryKey: ["pantomathProductRepos", currentTeamId, variables.product],
      });
    },
  });
}

export function useDeletePantomathProduct() {
  const queryClient = useQueryClient();
  const currentTeamId = useAuthenticationStore((s) => s.currentTeamId);
  return useMutation({
    mutationFn: (product: string) =>
      deletePantomathProduct(requireTeamId(currentTeamId), product),
    onSuccess: (_data, product) => {
      queryClient.invalidateQueries({ queryKey: ["teamUsage", currentTeamId] });
      queryClient.removeQueries({
        queryKey: ["pantomathProductRepos", currentTeamId, product],
      });
    },
  });
}

export function useSyncPantomathProduct() {
  const queryClient = useQueryClient();
  const currentTeamId = useAuthenticationStore((s) => s.currentTeamId);
  return useMutation({
    mutationFn: ({
      product,
      opts,
    }: {
      product: string;
      opts?: PantomathIndexingOptions;
    }) => syncPantomathProduct(requireTeamId(currentTeamId), product, opts),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["teamUsage", currentTeamId] });
      queryClient.invalidateQueries({
        queryKey: ["pantomathProductRepos", currentTeamId, variables.product],
      });
    },
  });
}

export function useDeletePantomathProductRepo() {
  const queryClient = useQueryClient();
  const currentTeamId = useAuthenticationStore((s) => s.currentTeamId);
  return useMutation({
    mutationFn: ({ product, repo }: { product: string; repo: string }) =>
      deletePantomathProductRepo(requireTeamId(currentTeamId), product, repo),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["teamUsage", currentTeamId] });
      queryClient.invalidateQueries({
        queryKey: ["pantomathProductRepos", currentTeamId, variables.product],
      });
    },
  });
}
