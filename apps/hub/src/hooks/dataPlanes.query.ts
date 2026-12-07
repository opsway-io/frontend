import { useMutation, useQuery } from "@tanstack/react-query";
import * as DataPlanesAPI from "../api/endpoints/dataPlanes";
import type { ProductSlug } from "../api/endpoints/platform";
import useAuthenticationStore from "./authentication.store";
import { getQueryClient } from "./queryClient";

const queryClient = getQueryClient();

const dataPlanesQueryKey = (teamId: number | undefined) => [
  "teams",
  teamId,
  "data-planes",
];

export const useTeamDataPlanes = () => {
  const teamId = useAuthenticationStore((state) => state.currentTeamId);

  return useQuery({
    queryKey: dataPlanesQueryKey(teamId),
    queryFn: () => {
      if (!teamId) return Promise.resolve(null);
      return DataPlanesAPI.getTeamDataPlanes(teamId);
    },
    enabled: !!teamId,
    refetchInterval: 15_000,
  });
};

export const useConfigureDataPlane = () => {
  const teamId = useAuthenticationStore((state) => state.currentTeamId);

  return useMutation({
    mutationFn: ({
      product,
      payload,
    }: {
      product: ProductSlug;
      payload: DataPlanesAPI.ConfigureDataPlaneRequest;
    }) => {
      if (!teamId) return Promise.reject(new Error("No team selected"));
      return DataPlanesAPI.configureTeamDataPlane(teamId, product, payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: dataPlanesQueryKey(teamId) });
    },
  });
};

export const useRotateDataPlaneToken = () => {
  const teamId = useAuthenticationStore((state) => state.currentTeamId);

  return useMutation({
    mutationFn: (product: ProductSlug) => {
      if (!teamId) return Promise.reject(new Error("No team selected"));
      return DataPlanesAPI.rotateTeamDataPlaneToken(teamId, product);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: dataPlanesQueryKey(teamId) });
    },
  });
};
