import { redirectToAnalyticsTab } from "@/features/admin/analytics/tabs";

/** Moved into Admin → Analytics (the "generations" tab). */
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return redirectToAnalyticsTab("generations", searchParams);
}
