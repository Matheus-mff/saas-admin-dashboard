import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

import { QUERY_KEYS } from "@/constants/queryKeys";
import { createPlan, deletePlan, getPlans, updatePlan } from "@/services/planService";
import { PlanInput } from "@/types/plan";

export function usePlans() {
  const queryClient = useQueryClient();

  const { data, isPending, error, refetch } = useQuery({
    queryKey: QUERY_KEYS.plans,
    queryFn: ({ signal }) => getPlans(signal),
  });

  function invalidatePlanData() {
    return Promise.all([
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.plans }),
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.dashboard }),
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.customers }),
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.subscriptions }),
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.transactions }),
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.notifications }),
    ]);
  }

  const addPlanMutation = useMutation({
    mutationFn: createPlan,
    onSuccess: invalidatePlanData,
  });

  const editPlanMutation = useMutation({
    mutationFn: ({ id, plan }: { id: number; plan: PlanInput }) => updatePlan(id, plan),
    onSuccess: invalidatePlanData,
  });

  const removePlanMutation = useMutation({
    mutationFn: deletePlan,
    onSuccess: invalidatePlanData,
  });

  return {
    plans: data ?? [],
    loading: isPending,
    error: error?.message ?? "",
    retry: () => refetch(),
    addPlan: addPlanMutation.mutateAsync,
    editPlan: (id: number, plan: PlanInput) => editPlanMutation.mutateAsync({ id, plan }),
    removePlan: removePlanMutation.mutateAsync,
  };
}
