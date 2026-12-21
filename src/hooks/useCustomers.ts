import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

import { QUERY_KEYS } from "@/constants/queryKeys";
import {
  createCustomer,
  deleteCustomer,
  getCustomers,
  updateCustomer,
} from "@/services/customerService";
import { CustomerInput } from "@/types/customer";

export function useCustomers() {
  const queryClient = useQueryClient();

  const { data, isPending, error, refetch } = useQuery({
    queryKey: QUERY_KEYS.customers,
    queryFn: ({ signal }) => getCustomers(signal),
  });

  function invalidateCustomerData() {
    return Promise.all([
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.customers }),
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.dashboard }),
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.subscriptions }),
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.transactions }),
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.notifications }),
    ]);
  }

  const addCustomerMutation = useMutation({
    mutationFn: createCustomer,
    onSuccess: invalidateCustomerData,
  });

  const editCustomerMutation = useMutation({
    mutationFn: ({ id, customer }: { id: number; customer: CustomerInput }) =>
      updateCustomer(id, customer),
    onSuccess: invalidateCustomerData,
  });

  const removeCustomerMutation = useMutation({
    mutationFn: deleteCustomer,
    onSuccess: invalidateCustomerData,
  });

  return {
    customers: data ?? [],
    loading: isPending,
    error: error?.message ?? "",
    retry: () => refetch(),
    addCustomer: addCustomerMutation.mutateAsync,
    editCustomer: (id: number, customer: CustomerInput) =>
      editCustomerMutation.mutateAsync({ id, customer }),
    removeCustomer: removeCustomerMutation.mutateAsync,
  };
}
