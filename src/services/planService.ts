import { Plan, PlanInput } from "@/types/plan";

import { getApiErrorMessage } from "@/utils/getApiErrorMessage";

export async function getPlans(signal?: AbortSignal): Promise<Plan[]> {
  const response = await fetch("/api/plans", {
    cache: "no-store",
    signal,
  });

  if (!response.ok) {
    throw new Error(await getApiErrorMessage(response, "Unable to load plans."));
  }

  return response.json();
}

export async function createPlan(plan: PlanInput): Promise<Plan> {
  const response = await fetch("/api/plans", {
    method: "POST",

    headers: {
      "Content-Type": "application/json",
    },

    body: JSON.stringify(plan),
  });

  if (!response.ok) {
    throw new Error(await getApiErrorMessage(response, "Unable to create plan."));
  }

  return response.json();
}

export async function updatePlan(id: number, plan: PlanInput): Promise<Plan> {
  const response = await fetch(`/api/plans/${id}`, {
    method: "PATCH",

    headers: {
      "Content-Type": "application/json",
    },

    body: JSON.stringify(plan),
  });

  if (!response.ok) {
    throw new Error(await getApiErrorMessage(response, "Unable to update plan."));
  }

  return response.json();
}

export async function deletePlan(id: number): Promise<void> {
  const response = await fetch(`/api/plans/${id}`, {
    method: "DELETE",
  });

  if (!response.ok) {
    throw new Error(await getApiErrorMessage(response, "Unable to delete plan."));
  }
}
