import { useQuery } from "@tanstack/react-query";

import { QUERY_KEYS } from "@/constants/queryKeys";
import { getTransactions } from "@/services/transactionService";

export function useTransactions() {
  const { data, isPending, error, refetch } = useQuery({
    queryKey: QUERY_KEYS.transactions,
    queryFn: ({ signal }) => getTransactions(signal),
  });

  return {
    transactions: data ?? [],
    loading: isPending,
    error: error?.message ?? "",
    retry: () => refetch(),
  };
}
