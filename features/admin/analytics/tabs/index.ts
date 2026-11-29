import { redirect } from "next/navigation";

/** The Analytics page's tabs, in order (the first is the default). */
export const ANALYTICS_TABS = [
  { id: "billing", label: "Billing" },
  { id: "profit", label: "Profit" },
  { id: "generations", label: "Generations" },
  { id: "subscriptions", label: "Subscriptions" },
] as const;

export type AnalyticsTabId = (typeof ANALYTICS_TABS)[number]["id"];

export function analyticsTab(value?: string | null): AnalyticsTabId {
  return ANALYTICS_TABS.some((t) => t.id === value) ? (value as AnalyticsTabId) : "billing";
}

/**
 * For the old pages (/admin/profit, /admin/generations…): send them to their tab,
 * keeping any other query parameters.
 */
export async function redirectToAnalyticsTab(
  tab: AnalyticsTabId,
  searchParams: Promise<Record<string, string | string[] | undefined>>,
): Promise<never> {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(await searchParams)) {
    if (key === "tab" || value === undefined) continue;
    for (const v of Array.isArray(value) ? value : [value]) params.append(key, v);
  }
  params.set("tab", tab);
  redirect(`/admin/analytics?${params.toString()}`);
}
