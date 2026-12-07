import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as MonitoringSettingsAPI from "../api/endpoints/monitoringSettings";
import useAuthenticationStore from "./authentication.store";

export const monitoringSettingsKey = (teamId?: number | null) =>
  ["teams", teamId, "monitoring-settings"] as const;

export const useMonitoringSettings = () => {
  const teamId = useAuthenticationStore((state) => state.currentTeamId);

  return useQuery({
    queryKey: monitoringSettingsKey(teamId),
    queryFn: () => {
      if (!teamId) {
        return Promise.resolve(null);
      }
      return MonitoringSettingsAPI.getMonitoringSettings(teamId);
    },
    enabled: !!teamId,
  });
};

export const useUpdateMonitoringSettings = () => {
  const teamId = useAuthenticationStore((state) => state.currentTeamId);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (
      payload: MonitoringSettingsAPI.UpdateMonitoringSettingsRequest,
    ) => {
      if (!teamId) {
        return Promise.reject(new Error("No team selected"));
      }
      return MonitoringSettingsAPI.updateMonitoringSettings(teamId, payload);
    },
    onSuccess: (updated) => {
      queryClient.setQueryData(monitoringSettingsKey(teamId), updated);
      queryClient.invalidateQueries({
        queryKey: monitoringSettingsKey(teamId),
      });
    },
  });
};
