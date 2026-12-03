import SecurityDashboard from "@/features/admin/security/components/SecurityDashboard";
import { AdminPage, PageHeader } from "@/features/admin/components/kit";

export default function SecurityPage() {
  return (
    <AdminPage>
      <PageHeader title="Security" subtitle="Monitor flagged users, manage suspensions, and review IP and threat data." />
      <SecurityDashboard />
    </AdminPage>
  );
}
