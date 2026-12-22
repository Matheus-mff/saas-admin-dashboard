import { Pencil, Trash2 } from "lucide-react";

import RowActionsMenu from "@/components/ui/RowActionsMenu/RowActionsMenu";

import { Plan } from "@/types/plan";

type PlanTableProps = {
  plans: Plan[];
  canManage: boolean;
  onEdit: (plan: Plan) => void;
  onDelete: (plan: Plan) => void;
};

export default function PlanTable({ plans, canManage, onEdit, onDelete }: PlanTableProps) {
  return (
    <div className="table-container">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[680px] table-fixed">
          <thead className="table-header">
            <tr>
              <th className={`px-6 py-3 text-left ${canManage ? "w-[35%]" : "w-[40%]"}`}>Plan</th>

              <th className={`px-6 py-3 text-left ${canManage ? "w-[25%]" : "w-[30%]"}`}>
                Monthly Price
              </th>

              <th className={`px-6 py-3 text-center ${canManage ? "w-[25%]" : "w-[30%]"}`}>
                Active Subscriptions
              </th>

              {canManage && <th className="w-[15%] px-6 py-3 text-center">Actions</th>}
            </tr>
          </thead>

          <tbody>
            {plans.map((plan) => (
              <tr key={plan.id} className="table-row">
                <td className="px-6 py-3.5 font-medium">
                  <p className="truncate" title={plan.name}>
                    {plan.name}
                  </p>
                </td>

                <td className="px-6 py-3.5 font-medium tabular-nums">
                  $
                  {plan.monthlyPrice.toLocaleString("en-US", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                  /month
                </td>

                <td className="px-6 py-3.5 text-center font-medium tabular-nums">
                  {plan.activeSubscriptions}
                </td>

                {canManage && (
                  <td className="px-6 py-3.5">
                    <div className="flex justify-center">
                      <RowActionsMenu
                        label={`Actions for ${plan.name}`}
                        actions={[
                          {
                            label: "Edit plan",
                            icon: Pencil,
                            onClick: () => onEdit(plan),
                          },
                          {
                            label: "Delete plan",
                            icon: Trash2,
                            tone: "danger",
                            disabled: plan.hasSubscriptionHistory,
                            title: plan.hasSubscriptionHistory
                              ? "Plans with subscription history cannot be deleted."
                              : undefined,
                            onClick: () => onDelete(plan),
                          },
                        ]}
                      />
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
