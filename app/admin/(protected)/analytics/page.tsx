import { Suspense } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { type as t } from "@/features/admin/components/type";
import { AdminPage, PageHeader } from "@/features/admin/components/kit";
import { BillingAnalyticsDashboard } from "@/features/admin/billing-analytics/BillingAnalyticsDashboard";
import { GenerationsDashboard } from "@/features/admin/generations/GenerationsDashboard";
import { ProfitTab } from "@/features/admin/analytics/tabs/ProfitTab";
import { SubscriptionsTab } from "@/features/admin/analytics/tabs/SubscriptionsTab";
import { ANALYTICS_TABS, analyticsTab } from "@/features/admin/analytics/tabs";

/**
 * Admin → Analytics: billing, profit, generations and subscriptions in one page.
 * The tab lives in the URL (?tab=profit), so refresh, back and shared links keep it.
 * Only the selected tab is rendered, so only its data is fetched.
 */
export default async function AnalyticsPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const tab = analyticsTab((await searchParams).tab);

  return (
    <AdminPage>
      <PageHeader title="Analytics" subtitle="Revenue, profit, generations and subscriptions in one place." />

      <nav aria-label="Analytics sections" className="-mx-4 overflow-x-auto px-4 md:mx-0 md:px-0">
        <div className="inline-flex items-center gap-1 rounded-xl border border-white/[0.08] bg-[#131318] p-1">
          {ANALYTICS_TABS.map((tabItem) => (
            <Link
              key={tabItem.id}
              href={`/admin/analytics?tab=${tabItem.id}`}
              scroll={false}
              aria-current={tabItem.id === tab ? "page" : undefined}
              className={cn(
                "rounded-lg px-3 py-1.5 text-[14px] font-medium whitespace-nowrap transition-colors",
                tabItem.id === tab ? "bg-white/[0.08] text-[#f4f4f6]" : "text-[#c9c9d4] hover:text-[#f4f4f6]",
              )}
            >
              {tabItem.label}
            </Link>
          ))}
        </div>
      </nav>

      <Suspense key={tab} fallback={<TabSkeleton />}>
        {tab === "billing" && <BillingAnalyticsDashboard />}
        {tab === "profit" && <ProfitTab />}
        {tab === "generations" && <GenerationsDashboard />}
        {tab === "subscriptions" && <SubscriptionsTab />}
      </Suspense>
    </AdminPage>
  );
}

function TabSkeleton() {
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-24 animate-pulse rounded-xl bg-white/[0.04]" />
        ))}
      </div>
      <div className="h-80 animate-pulse rounded-xl bg-white/[0.04]" />
    </div>
  );
}
