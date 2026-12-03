import { fetchWithToken } from "@/lib/fetcher";
import { SubscriptionPlan } from "@/lib/types/subscription-plan.type";
import { PlansBoard } from "@/features/admin/subscriptions/components/PlansBoard";
import { AccountDefaultsCard } from "@/features/admin/subscriptions/components/AccountDefaultsCard";
import { AdminPage, PageHeader } from "@/features/admin/components/kit";

export default async function SubscriptionsPage() {
  const json = await fetchWithToken("/subscription-plans?includeHidden=true").then((res) =>
    res.json(),
  );
  
  const plans: SubscriptionPlan[] = json.data;

  return (
    <AdminPage>
      <PageHeader title="Subscription Plans" subtitle="What each plan costs, its credits, and which ones new customers can pick." />
      <PlansBoard plans={plans} />
      <AccountDefaultsCard />

    </AdminPage>
  );
}