import { DashboardData } from "@/types/dashboard";

import { getApiErrorMessage } from "@/utils/getApiErrorMessage";

export async function getDashboardData(signal?: AbortSignal): Promise<DashboardData> {
  const response = await fetch("/api/dashboard", {
    method: "GET",
    cache: "no-store",
    signal,
  });

  if (!response.ok) {
    throw new Error(await getApiErrorMessage(response, "Unable to load dashboard data."));
  }

  return response.json();
}
