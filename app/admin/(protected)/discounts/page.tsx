import DiscountsPageClient from "@/features/admin/discounts/components/DiscountsPageClient";
import { type as adminType } from "@/features/admin/components/type";

export default function DiscountsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className={adminType.pageTitle}>Discounts</h2>
        <p className="text-muted-foreground">
          Coupons and codes for subscriptions: who used them, what they cost, and whether those customers stayed.
        </p>
      </div>
      <DiscountsPageClient />
    </div>
  );
}
