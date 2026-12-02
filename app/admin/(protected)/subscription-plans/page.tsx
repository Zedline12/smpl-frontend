import { fetchWithToken } from "@/lib/fetcher";
import { SubscriptionPlan } from "@/lib/types/subscription-plan.type";
import { SubscriptionPlansTable } from "@/features/admin/subscriptions/components/SubscriptionPlansTable";
import { AccountDefaultsCard } from "@/features/admin/subscriptions/components/AccountDefaultsCard";
import { type as adminType } from "@/features/admin/components/type";

export default async function SubscriptionsPage() {
  const json = await fetchWithToken("/subscription-plans?includeHidden=true").then((res) =>
    res.json(),
  );
  
  const plans: SubscriptionPlan[] = json.data;

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className={adminType.pageTitle}>Subscription Plans</h1>
      </div>
      <AccountDefaultsCard />
      <SubscriptionPlansTable plans={plans} />
    </div>
  );
}