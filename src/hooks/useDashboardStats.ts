import { useQuery } from "@tanstack/react-query";

import { QUERY_KEYS } from "@/constants/queryKeys";
import { getDashboardData } from "@/services/dashboardService";

export function useDashboardStats() {
  const { data, isPending, error, refetch } = useQuery({
    queryKey: QUERY_KEYS.dashboard,
    queryFn: ({ signal }) => getDashboardData(signal),
  });

  return {
    data: data ?? null,
    loading: isPending,
    error: error?.message ?? "",
    retry: () => refetch(),
  };
}
