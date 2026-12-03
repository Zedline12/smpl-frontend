import DiscountsPageClient from "@/features/admin/discounts/components/DiscountsPageClient";
import { AdminPage, PageHeader } from "@/features/admin/components/kit";

export default function DiscountsPage() {
  return (
    <AdminPage>
      <PageHeader
        title="Discounts"
        subtitle="Coupons and codes for subscriptions: who used them, what they cost, and whether those customers stayed."
      />
      <DiscountsPageClient />
    </AdminPage>
  );
}
