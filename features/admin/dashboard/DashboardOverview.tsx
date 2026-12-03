"use client";

import Link from "next/link";
import { ArrowDownRight, ArrowUpRight, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { type as t } from "@/features/admin/components/type";
import { Panel, StatGrid, StatTile } from "@/features/admin/components/kit";
import { cardClass } from "@/features/admin/components/data-viz/palette";
import { formatValue } from "@/features/admin/brain/components/blocks/format";
import type { ValueFormat } from "@/features/admin/brain/types";
import { useMetric } from "./api";
import { MetricChart } from "./MetricChart";
import type { DashboardRange, KpiPayload, MetricPayload } from "./types";

const RANGES: { id: DashboardRange; label: string }[] = [
  { id: "7d", label: "7 days" },
  { id: "30d", label: "30 days" },
  { id: "90d", label: "90 days" },
];
const RANGE_WORD: Record<string, string> = { "7d": "the 7 days before", "30d": "the 30 days before", "90d": "the 90 days before" };

const fmt = (f: string): ValueFormat => (f === "usd" ? "usd" : f === "pct" ? "pct" : f === "credits" ? "credits" : "int");
const kpi = (p: MetricPayload | undefined) => (p?.kind === "kpi" ? (p as KpiPayload) : null);
const value = (p: KpiPayload | null, loading: boolean) => (loading ? "…" : p ? formatValue(p.value, fmt(p.format)) : "—");

/** "+12% vs the 30 days before", green when it's good news. */
function Change({ p, range }: { p: KpiPayload | null; range: DashboardRange }) {
  if (!p || p.value === null || p.previous === null || p.previous === undefined) return null;
  const diff = p.value - p.previous;
  if (!diff) return <span>Same as {RANGE_WORD[range]}</span>;
  const up = diff > 0;
  const good = p.invert ? !up : up;
  const Icon = up ? ArrowUpRight : ArrowDownRight;
  return (
    <span className="inline-flex items-center gap-1">
      <span className={cn("inline-flex items-center font-semibold", good ? "text-emerald-400" : "text-red-400")}>
        <Icon className="size-3.5" />
        {p.previous ? `${Math.abs((diff / Math.abs(p.previous)) * 100).toFixed(0)}%` : "new"}
      </span>
      vs {RANGE_WORD[range]}
    </span>
  );
}

function Stat({ metric, label, range, foot }: { metric: string; label: string; range: DashboardRange; foot?: string }) {
  const q = useMetric(metric, range);
  const p = kpi(q.data);
  return <StatTile label={label} value={value(p, q.isLoading)} foot={p && p.previous !== null && p.previous !== undefined ? <Change p={p} range={range} /> : foot} />;
}

/** The top of the dashboard: revenue first, the main counts, the trend, what needs a look. */
export function DashboardOverview({ range, onRange }: { range: DashboardRange; onRange: (r: DashboardRange) => void }) {
  const revenue = useMetric("revenue.total", range);
  const profit = useMetric("revenue.profit", range);
  const trend = useMetric("revenue.over_time", range);
  const tickets = useMetric("support.open", range);
  const failures = useMetric("generations.failure_rate", range);
  const rev = kpi(revenue.data);
  const prof = kpi(profit.data);

  const attention = [
    { label: "Open support tickets", value: value(kpi(tickets.data), tickets.isLoading), href: "/admin/support" },
    { label: "Generation failure rate", value: value(kpi(failures.data), failures.isLoading), href: "/admin/analytics?tab=generations" },
    { label: "Disputes", value: "Review", href: "/admin/billing/disputes" },
    { label: "Content reports (48h)", value: "Review", href: "/admin/reports" },
  ];

  return (
    <>
      <section className={cn(cardClass, "flex flex-wrap items-end justify-between gap-6 p-6 sm:p-8")}>
        <div className="min-w-0">
          <span className={t.label}>Revenue</span>
          <p className={cn("mt-4", t.hero)}>{value(rev, revenue.isLoading)}</p>
          <p className={cn("mt-3", t.foot)}>
            {prof && <>Profit {formatValue(prof.value, fmt(prof.format))} · </>}
            <Change p={rev} range={range} />
          </p>
        </div>
        <div className="inline-flex items-center gap-1 rounded-xl border border-white/[0.08] p-1" role="group" aria-label="Period">
          {RANGES.map((r) => (
            <button
              key={r.id}
              type="button"
              aria-pressed={r.id === range}
              onClick={() => onRange(r.id)}
              className={cn(
                "rounded-lg px-3 py-1.5 text-[13px] font-semibold transition-colors",
                r.id === range ? "bg-white/[0.08] text-[#f4f4f6]" : "text-[#c9c9d4] hover:text-[#f4f4f6]",
              )}
            >
              {r.label}
            </button>
          ))}
        </div>
      </section>

      <StatGrid>
        <Stat metric="users.new" label="New users" range={range} />
        <Stat metric="users.paying_now" label="Paying users" range={range} foot="paying now" />
        <Stat metric="generations.count" label="Generations" range={range} />
        <Stat metric="credits.used" label="Credits used" range={range} />
      </StatGrid>

      <div className="grid items-start gap-4 xl:grid-cols-3">
        <Panel title="Revenue, cost and profit" subtitle="Over the period" className="xl:col-span-2">
          <div className="h-64">
            {trend.data ? (
              <MetricChart metric="revenue.over_time" payload={trend.data} chart="line" />
            ) : (
              <div className="h-full animate-pulse rounded-xl bg-white/[0.03]" />
            )}
          </div>
        </Panel>
        <Panel title="Needs attention" subtitle="What to look at first">
          <ul className="flex flex-col">
            {attention.map((a) => (
              <li key={a.label} className="border-t border-white/[0.05] first:border-0">
                <Link href={a.href} className="flex items-center justify-between gap-3 py-2.5 hover:text-white">
                  <span className={t.body}>{a.label}</span>
                  <span className="flex items-center gap-1">
                    <span className={t.rowValue}>{a.value}</span>
                    <ChevronRight className="size-3.5 text-[#9a9aa8]" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </>
  );
}
