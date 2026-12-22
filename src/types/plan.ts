export type Plan = {
  id: number;
  name: string;
  monthlyPrice: number;
  activeSubscriptions: number;
  hasSubscriptionHistory: boolean;
};

export type PlanInput = {
  name: string;
  monthlyPrice: number;
};
