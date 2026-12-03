import { NotificationsHistory } from "@/features/admin/notifications/components/NotificationsHistory";
import { MobileDevicesCard } from "@/features/admin/notifications/components/MobileDevicesCard";
import { AdminPage, PageHeader } from "@/features/admin/components/kit";

export default function NotificationsPage() {
  return (
    <AdminPage>
      <PageHeader title="Notifications" subtitle="Everything that happened, by category. Only new subscribers and refunds reach your browser and phone." />
      <NotificationsHistory />
      <MobileDevicesCard />
    </AdminPage>
  );
}
