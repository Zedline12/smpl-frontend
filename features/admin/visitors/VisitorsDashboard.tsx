"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Area, CartesianGrid, ComposedChart, Line, XAxis, YAxis } from "recharts";
import { BarChart3, CircleAlert, Unplug } from "lucide-react";
import { ChartContainer, ChartTooltip, type ChartConfig } from "@/components/ui/chart";
import { cn } from "@/lib/utils";
import { AdminPage, PageHeader, Panel } from "@/features/admin/components/kit";
import { type as t } from "@/features/admin/components/type";
import { GRID, SURFACE, axisProps, cardClass } from "@/features/admin/components/data-viz/palette";
import { Legend, TooltipBox } from "@/features/admin/components/data-viz/parts";
import { compactInt, int } from "@/features/admin/components/data-viz/format";
import {
  VISITOR_RANGES,
  type BreakdownKey,
  type BreakdownRow,
  type VisitorRange,
  type VisitorsReport,
  type VisitorsResult,
} from "./types";
import { AudienceSection } from "./AudienceSection";

/** The two series, as in the approved design: visitors purple (filled), page views sky (dashed). */
const VISITORS = "#8b6cff";
const VIEWS = "#7dd3fc";

const RANGE_TEXT: Record<VisitorRange, { chart: string; prev: string }> = {
  "24h": { chart: "Last 24 hours, by hour", prev: "vs previous 24h" },
  "7d": { chart: "Last 7 days, by day", prev: "vs previous 7 days" },
  "30d": { chart: "Last 30 days, by day", prev: "vs previous 30 days" },
  "90d": { chart: "Last 90 days, by day", prev: "vs previous 90 days" },
  "12m": { chart: "Last 12 months, by week", prev: "vs previous 12 months" },
};

const PANELS: { key: BreakdownKey; title: string; tint: string }[] = [
  { key: "pages", title: "Top pages", tint: "rgba(139,108,255,0.18)" },
  { key: "referrers", title: "Referrers", tint: "rgba(125,211,252,0.14)" },
  { key: "countries", title: "Countries", tint: "rgba(139,108,255,0.18)" },
  { key: "devices", title: "Devices", tint: "rgba(125,211,252,0.14)" },
  { key: "browsers", title: "Browsers", tint: "rgba(139,108,255,0.18)" },
  { key: "os", title: "Operating systems", tint: "rgba(125,211,252,0.14)" },
];

const regionNames = (() => {
  try {
    return new Intl.DisplayNames(["en"], { type: "region" });
  } catch {
    return null;
  }
})();

function rowLabel(panel: BreakdownKey, key: string) {
  if (panel === "countries" && /^[A-Z]{2}$/i.test(key)) return regionNames?.of(key.toUpperCase()) ?? key;
  if (panel === "devices") return key.charAt(0).toUpperCase() + key.slice(1);
  return key;
}

function xLabel(iso: string, granularity: VisitorsReport["granularity"]) {
  const d = new Date(iso);
  if (granularity === "hour") return d.toLocaleTimeString("en-US", { hour: "numeric", timeZone: "UTC" });
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
}

/** Green pill when up, orange when down (as in the design); nothing without an earlier number. */
function DeltaPill({ now, before }: { now: number; before: number | null | undefined }) {
  if (!before) return <span className="text-[#9a9aa8]">No earlier data</span>;
  const d = ((now - before) / before) * 100;
  const up = d >= 0;
  return (
    <span
      className={cn(
        "rounded-full px-2 py-0.5 font-semibold tabular-nums",
        up ? "bg-emerald-400/[0.12] text-emerald-300" : "bg-orange-400/[0.12] text-orange-300",
      )}
    >
      {up ? "▲" : "▼"} {Math.abs(d).toFixed(1)}%
    </span>
  );
}

function StatCard({ label, value, now, before, foot }: { label: string; value: string; now: number; before?: number | null; foot: string }) {
  return (
    <div className={cn(cardClass, "flex min-w-0 flex-col gap-2 px-5 py-[18px]")}>
      <p className="text-[13px] text-[#c9c9d4]">{label}</p>
      <p className="truncate text-[30px] leading-none font-bold tracking-[-0.02em] text-[#f4f4f6] tabular-nums">{value}</p>
      <div className="flex flex-wrap items-center gap-2 text-[12px]">
        <DeltaPill now={now} before={before} />
        <span className="text-[#9a9aa8]">{foot}</span>
      </div>
    </div>
  );
}

function RangeSwitch({ value }: { value: VisitorRange }) {
  return (
    <nav aria-label="Date range" className="inline-flex gap-1 rounded-xl border border-white/[0.08] bg-[#131318] p-1">
      {VISITOR_RANGES.map((r) => (
        <Link
          key={r}
          href={`/admin/visitors?range=${r}`}
          scroll={false}
          aria-current={r === value ? "page" : undefined}
          className={cn(
            "rounded-lg px-3 py-1.5 text-[13px] font-medium transition-colors",
            r === value ? "bg-white/[0.09] text-[#f4f4f6]" : "text-[#c9c9d4] hover:text-[#f4f4f6]",
          )}
        >
          {r}
        </Link>
      ))}
    </nav>
  );
}

const chartConfig = {
  visitors: { label: "Visitors", color: VISITORS },
  pageviews: { label: "Page views", color: VIEWS },
} satisfies ChartConfig;

function TrafficChart({ report }: { report: VisitorsReport }) {
  return (
    <Panel
      title="Traffic"
      subtitle={RANGE_TEXT[report.range].chart}
      action={<Legend items={[{ label: "Visitors", color: VISITORS }, { label: "Page views", color: VIEWS, line: true }]} />}
    >
      {report.errors.series ? (
        <PanelError message={report.errors.series} />
      ) : (
        <ChartContainer config={chartConfig} className="aspect-auto h-[260px] w-full">
          <ComposedChart data={report.series} margin={{ left: 0, right: 8, top: 4 }}>
            <defs>
              <linearGradient id="visitors-fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={VISITORS} stopOpacity={0.38} />
                <stop offset="100%" stopColor={VISITORS} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke={GRID} />
            <XAxis dataKey="t" tickFormatter={(v) => xLabel(v, report.granularity)} minTickGap={28} {...axisProps} />
            <YAxis width={44} tickFormatter={(v) => compactInt(v)} allowDecimals={false} {...axisProps} />
            <ChartTooltip
              cursor={{ stroke: "rgba(255,255,255,0.2)" }}
              content={({ active, payload, label }) => {
                const row = payload?.[0]?.payload as VisitorsReport["series"][number] | undefined;
                if (!row) return null;
                const when = new Date(String(label));
                return (
                  <TooltipBox
                    active={active}
                    label={
                      report.granularity === "hour"
                        ? when.toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", timeZone: "UTC" }) + " UTC"
                        : (report.granularity === "week" ? "Week of " : "") +
                          when.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" })
                    }
                    rows={[
                      { label: "Visitors", value: int(row.visitors), color: VISITORS },
                      { label: "Page views", value: int(row.pageviews), color: VIEWS },
                    ]}
                  />
                );
              }}
            />
            <Area dataKey="visitors" type="monotone" stroke={VISITORS} strokeWidth={2.5} fill="url(#visitors-fill)" dot={false} activeDot={{ r: 4, stroke: SURFACE, strokeWidth: 2 }} />
            <Line dataKey="pageviews" type="monotone" stroke={VIEWS} strokeWidth={1.75} strokeDasharray="5 4" dot={false} activeDot={{ r: 4, stroke: SURFACE, strokeWidth: 2 }} />
          </ComposedChart>
        </ChartContainer>
      )}
    </Panel>
  );
}

/** Loads the page again (the server re-asks the backend). */
function RetryButton({ children, className }: { children: React.ReactNode; className?: string }) {
  const router = useRouter();
  return (
    <button type="button" onClick={() => router.refresh()} className={cn("font-semibold text-[#b9a8ff] hover:text-[#d6ccff]", className)}>
      {children}
    </button>
  );
}

function PanelError({ message }: { message: string }) {
  return (
    <div className="flex flex-col items-start gap-1.5">
      <p className={t.body}>This didn&apos;t load. The rest of the page is up to date.</p>
      <p className={cn(t.foot, "break-words")}>{message}</p>
      <RetryButton className="py-1.5 text-[13px]">Retry</RetryButton>
    </div>
  );
}

function BreakdownPanel({ panel, rows, total, error }: { panel: (typeof PANELS)[number]; rows?: BreakdownRow[]; total: number; error?: string }) {
  const top = rows?.[0]?.visitors || 1;
  return (
    <Panel title={panel.title} action={<span className={t.label}>Visitors</span>}>
      {error ? (
        <PanelError message={error} />
      ) : !rows?.length ? (
        <p className={t.helper}>No visits in this range yet.</p>
      ) : (
        <ul className="flex flex-col gap-1.5">
          {rows.map((r) => (
            <li key={r.key} className="relative flex min-h-8 items-center overflow-hidden rounded-lg">
              <span
                aria-hidden="true"
                className="absolute inset-y-0 left-0 rounded-lg"
                style={{ width: `${(r.visitors / top) * 100}%`, background: panel.tint }}
              />
              <span className="relative flex min-w-0 flex-1 items-center gap-2 px-2.5 text-[13px]">
                <span className="min-w-0 flex-1 truncate text-[#f4f4f6]" title={r.key}>
                  {rowLabel(panel.key, r.key)}
                </span>
                <span className="font-semibold text-[#f4f4f6] tabular-nums">{compactInt(r.visitors)}</span>
                <span className="w-[38px] text-right text-[#9a9aa8] tabular-nums">
                  {total ? `${Math.round((r.visitors / total) * 100)}%` : "–"}
                </span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

function StateCard({ icon: Icon, tone, eyebrow, title, children }: { icon: typeof Unplug; tone: string; eyebrow: string; title: string; children: React.ReactNode }) {
  return (
    <section className={cn(cardClass, "flex max-w-2xl flex-col items-start gap-3 p-8")}>
      <p className={t.label}>{eyebrow}</p>
      <Icon aria-hidden="true" className="size-10" style={{ color: tone }} strokeWidth={1.6} />
      <h2 className="text-[18px] font-semibold text-[#f4f4f6]">{title}</h2>
      <div className="text-[14px] leading-[1.55] text-[#c9c9d4]">{children}</div>
    </section>
  );
}

export function VisitorsDashboard({ range, result, updated }: { range: VisitorRange; result: VisitorsResult; updated?: string }) {
  const header = (
    <PageHeader
      title="Visitors"
      subtitle="Who visits smplsocial.io, from where, and which pages they read. From Vercel Web Analytics, production only."
      actions={
        <>
          {updated && <span className={t.foot}>{updated}</span>}
          <RangeSwitch value={range} />
        </>
      }
    />
  );

  if (result.kind === "not-connected")
    return (
      <AdminPage>
        {header}
        <StateCard icon={Unplug} tone="#fdba74" eyebrow="Not connected" title="Vercel isn't connected">
          The backend needs VERCEL_TOKEN and VERCEL_PROJECT_ID (and VERCEL_TEAM_ID for a team project) in Render&apos;s
          environment. They&apos;re the same keys Releases uses.
        </StateCard>
      </AdminPage>
    );
  if (result.kind === "error")
    return (
      <AdminPage>
        {header}
        <StateCard icon={CircleAlert} tone="#fdba74" eyebrow="Vercel error" title="Couldn't load visitors">
          <p>Vercel answered: “{result.message}”. Check the token belongs to the team that owns the project.</p>
          <RetryButton className="mt-2 py-2">Try again</RetryButton>
        </StateCard>
      </AdminPage>
    );

  const r = result.report;
  const totals = r.totals ?? { visitors: 0, pageviews: 0 };
  const noData = !r.errors.totals && totals.pageviews === 0 && r.series.every((s) => s.pageviews === 0);
  if (noData)
    return (
      <AdminPage>
        {header}
        <StateCard icon={BarChart3} tone={VISITORS} eyebrow="No data yet" title="Web Analytics isn't collecting yet">
          <p>
            Turn on Web Analytics for the smpl project in Vercel, then deploy. The first visitors show here within a few
            minutes.
          </p>
          <a
            href="https://vercel.com/docs/analytics/quickstart"
            target="_blank"
            rel="noreferrer"
            className="mt-2 inline-block py-2 font-semibold text-[#b9a8ff] hover:text-[#d6ccff]"
          >
            Open Vercel Analytics settings →
          </a>
        </StateCard>
      </AdminPage>
    );

  const prev = RANGE_TEXT[r.range].prev;
  const perVisitor = totals.visitors ? totals.pageviews / totals.visitors : 0;
  const prevPerVisitor = r.previous?.visitors ? r.previous.pageviews / r.previous.visitors : null;
  const today = r.today?.visitors ?? 0;
  const yesterday = r.yesterday?.visitors ?? null;

  return (
    <AdminPage>
      {header}

      <section aria-label="Totals" className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Visitors" value={int(totals.visitors)} now={totals.visitors} before={r.previous?.visitors} foot={prev} />
        <StatCard label="Page views" value={int(totals.pageviews)} now={totals.pageviews} before={r.previous?.pageviews} foot={prev} />
        <StatCard label="Views per visitor" value={perVisitor.toFixed(2)} now={perVisitor} before={prevPerVisitor} foot={prev} />
        <StatCard
          label="Visitors today"
          value={int(today)}
          now={today}
          before={yesterday}
          foot={yesterday != null ? `vs yesterday (${int(yesterday)})` : "vs yesterday"}
        />
      </section>

      <TrafficChart report={r} />

      <AudienceSection report={r} />

      <section aria-label="Breakdowns" className="grid grid-cols-1 gap-3 lg:grid-cols-2 2xl:grid-cols-3">
        {PANELS.map((p) => (
          <BreakdownPanel key={p.key} panel={p} rows={r.breakdowns[p.key]} total={totals.visitors} error={r.errors[p.key]} />
        ))}
      </section>

      <p className={t.foot}>
        Visitors are counted once per day per device, without cookies. Admin pages are not tracked. Bounce rate isn&apos;t
        available from Vercel&apos;s API. Times are UTC. Who visits: each browser is labelled once a day on its first page
        (a guest who signs up later that day stays a guest); &ldquo;first visit&rdquo; means this browser hasn&apos;t been here before.
      </p>
    </AdminPage>
  );
}
