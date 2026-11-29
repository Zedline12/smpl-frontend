import { redirectToAnalyticsTab } from "@/features/admin/analytics/tabs";

/** Moved into Admin → Analytics (the "subscriptions" tab). */
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return redirectToAnalyticsTab("subscriptions", searchParams);
}
