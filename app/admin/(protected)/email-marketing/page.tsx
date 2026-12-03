import EmailMarketingPageClient from "@/features/admin/email-marketing/components/EmailMarketingPageClient";
import { AdminPage, PageHeader } from "@/features/admin/components/kit";

export default function EmailMarketingPage() {
  return (
    <AdminPage>
      <PageHeader title="Email Marketing" subtitle="Target unpaid users with campaigns to convert them to paid subscribers." />
      <EmailMarketingPageClient />
    </AdminPage>
  );
}
