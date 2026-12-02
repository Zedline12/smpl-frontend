import EmailMarketingPageClient from "@/features/admin/email-marketing/components/EmailMarketingPageClient";
import { type as adminType } from "@/features/admin/components/type";

export default function EmailMarketingPage() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className={adminType.pageTitle}>Email Marketing</h2>
        <p className="text-muted-foreground">Target unpaid users with campaigns to convert them to paid subscribers.</p>
      </div>
      <EmailMarketingPageClient />
    </div>
  );
}
