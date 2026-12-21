import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

import { QUERY_KEYS } from "@/constants/queryKeys";
import { SubscriptionStatus } from "@/constants/subscriptionStatuses";

import {
  createSubscription,
  getSubscriptions,
  updateSubscriptionStatus,
} from "@/services/subscriptionService";

export function useSubscriptions() {
  const queryClient = useQueryClient();

  const { data, isPending, error, refetch } = useQuery({
    queryKey: QUERY_KEYS.subscriptions,
    queryFn: ({ signal }) => getSubscriptions(signal),
  });

  function invalidateSubscriptionData() {
    return Promise.all([
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.subscriptions }),
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.customers }),
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.plans }),
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.dashboard }),
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.transactions }),
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.notifications }),
    ]);
  }

  const addSubscriptionMutation = useMutation({
    mutationFn: createSubscription,
    onSuccess: invalidateSubscriptionData,
  });

  const changeSubscriptionStatusMutation = useMutation({
    mutationFn: ({ id, status }: { id: number; status: SubscriptionStatus }) =>
      updateSubscriptionStatus(id, status),
    onSuccess: invalidateSubscriptionData,
  });

  return {
    subscriptions: data ?? [],
    loading: isPending,
    error: error?.message ?? "",
    retry: () => refetch(),
    addSubscription: addSubscriptionMutation.mutateAsync,
    changeSubscriptionStatus: (id: number, status: SubscriptionStatus) =>
      changeSubscriptionStatusMutation.mutateAsync({ id, status }),
  };
}
