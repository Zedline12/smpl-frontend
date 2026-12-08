"use client";

import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { UserCheck } from "lucide-react";
import { ChartContainer, ChartTooltip, type ChartConfig } from "@/components/ui/chart";
import { cn } from "@/lib/utils";
import { Panel } from "@/features/admin/components/kit";
import { type as t } from "@/features/admin/components/type";
import { GRID, SURFACE, axisProps } from "@/features/admin/components/data-viz/palette";
import { Legend, TooltipBox } from "@/features/admin/components/data-viz/parts";
import { compactInt, int } from "@/features/admin/components/data-viz/format";
import type { AudienceReport, AudienceStatus, VisitorsReport } from "./types";

/** Subscribers keep the page's purple; free members sky; guests a quiet grey. */
const STATUS: { key: AudienceStatus; label: string; color: string }[] = [
  { key: "subscriber", label: "Subscribers", color: "#8b6cff" },
  { key: "free", label: "Free members", color: "#7dd3fc" },
  { key: "guest", label: "Guests", color: "#5c5c6e" },
];
const NEW = "#6ee7b7";
const RETURNING = "#7dd3fc";
const OLDER = "#5c5c6e";

const pct = (n: number, total: number) => (total ? Math.round((n / total) * 1000) / 10 : 0);

interface Part {
  label: string;
  value: number;
  color: string;
}

/** A headline share, one stacked bar, and the parts with counts and shares. */
function SplitPanel({
  title,
  subtitle,
  headline,
  headlineLabel,
  parts,
  empty,
}: {
  title: string;
  subtitle: string;
  headline: string;
  headlineLabel: string;
  parts: Part[];
  empty?: string;
}) {
  const total = parts.reduce((s, p) => s + p.value, 0);
  return (
    <Panel title={title} subtitle={subtitle}>
      {!total ? (
        <p className={t.helper}>{empty ?? "No labelled visits in this range yet."}</p>
      ) : (
        <div className="flex flex-col gap-4">
          <p className="flex items-baseline gap-2">
            <span className="text-[30px] leading-none font-bold tracking-[-0.02em] text-[#f4f4f6] tabular-nums">
              {headline}
            </span>
            <span className={t.helper}>{headlineLabel}</span>
          </p>
          <div
            className="flex h-2.5 w-full overflow-hidden rounded-full bg-white/[0.06]"
            role="img"
            aria-label={parts.map((p) => `${p.label} ${pct(p.value, total)}%`).join(", ")}
          >
            {parts.map((p) =>
              p.value ? (
                <span key={p.label} style={{ width: `${(p.value / total) * 100}%`, background: p.color }} className="h-full" />
              ) : null,
            )}
          </div>
          <ul className="flex flex-col gap-2">
            {parts.map((p) => (
              <li key={p.label} className="flex items-center gap-2.5 text-[13px]">
                <span className="size-2 shrink-0 rounded-full" style={{ background: p.color }} />
                <span className="min-w-0 flex-1 truncate text-[#c9c9d4]">{p.label}</span>
                <span className="w-14 text-right text-[14px] font-bold text-white tabular-nums">{pct(p.value, total)}%</span>
                <span className="w-14 text-right text-[11px] text-[#8a8a99] tabular-nums">{int(p.value)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Panel>
  );
}

const chartConfig = Object.fromEntries(STATUS.map((s) => [s.key, { label: s.label, color: s.color }])) satisfies ChartConfig;

function xLabel(iso: string, granularity: VisitorsReport["granularity"]) {
  const d = new Date(iso);
  if (granularity === "hour") return d.toLocaleTimeString("en-US", { hour: "numeric", timeZone: "UTC" });
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
}

function StatusChart({ a, granularity }: { a: AudienceReport; granularity: VisitorsReport["granularity"] }) {
  const signed = a.signedIn;
  return (
    <Panel
      title="Visits by status"
      subtitle={`Guests, free members and subscribers, per ${granularity}`}
      action={<Legend items={[...STATUS].reverse().map((s) => ({ label: s.label, color: s.color }))} />}
    >
      <ChartContainer config={chartConfig} className="aspect-auto h-[220px] w-full">
        <AreaChart data={a.series} margin={{ left: 0, right: 8, top: 4 }}>
          <CartesianGrid vertical={false} stroke={GRID} />
          <XAxis dataKey="t" tickFormatter={(v) => xLabel(v, granularity)} minTickGap={28} {...axisProps} />
          <YAxis width={44} tickFormatter={(v) => compactInt(v)} allowDecimals={false} {...axisProps} />
          <ChartTooltip
            cursor={{ stroke: "rgba(255,255,255,0.2)" }}
            content={({ active, payload, label }) => {
              const row = payload?.[0]?.payload as AudienceReport["series"][number] | undefined;
              if (!row) return null;
              return (
                <TooltipBox
                  active={active}
                  label={new Date(String(label)).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                    ...(granularity === "hour" ? { hour: "numeric" } : {}),
                    timeZone: "UTC",
                  })}
                  rows={STATUS.map((s) => ({ label: s.label, value: int(row[s.key]), color: s.color }))}
                />
              );
            }}
          />
          {[...STATUS].reverse().map((s) => (
            <Area
              key={s.key}
              dataKey={s.key}
              stackId="status"
              type="monotone"
              stroke={s.color}
              strokeWidth={1.75}
              fill={s.color}
              fillOpacity={s.key === "guest" ? 0.25 : 0.35}
              dot={false}
              activeDot={{ r: 3.5, stroke: SURFACE, strokeWidth: 2 }}
            />
          ))}
        </AreaChart>
      </ChartContainer>
      {signed && (
        <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-white/[0.06] pt-3.5 text-[13px]">
          <UserCheck className="size-4 text-[#b9a8ff]" />
          <span className="text-[#c9c9d4]">Signed-in people active in this range:</span>
          <span className="font-semibold text-[#f4f4f6] tabular-nums">{int(signed.people)}</span>
          <span className="text-[#9a9aa8]">
            ({int(signed.subscribers)} subscribers) · exact, from smpl&apos;s own records
          </span>
        </div>
      )}
    </Panel>
  );
}

/**
 * "Who visits": first-time vs returning, guest / free / subscriber, account age, and the
 * status mix over time. From the daily "visit" event the site sends (one per browser per day).
 */
export function AudienceSection({ report }: { report: VisitorsReport }) {
  const a = report.audience;
  const error = report.errors.audience;

  if (!a || !a.total) {
    return (
      <section aria-label="Who visits">
        <Panel title="Who visits" subtitle="First-time or returning, and guest, free member or subscriber">
          {error && !a ? (
            <div className="flex flex-col gap-1">
              <p className={t.body}>This didn&apos;t load. The rest of the page is up to date.</p>
              <p className={cn(t.foot, "break-words")}>{error}</p>
            </div>
          ) : (
            <p className={t.helper}>
              Collecting. Each browser is labelled on its first page of the day, so numbers appear after the first visits
              come in.
            </p>
          )}
        </Panel>
      </section>
    );
  }

  const signedInVisits = a.status.free + a.status.subscriber;
  return (
    <section aria-label="Who visits" className="flex flex-col gap-3">
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
        <SplitPanel
          title="Status"
          subtitle="Signed out, signed in without a plan, or subscribed"
          headline={`${pct(a.status.subscriber, a.total)}%`}
          headlineLabel="of visits are subscribers"
          parts={STATUS.map((s) => ({ label: s.label, value: a.status[s.key], color: s.color }))}
        />
        <SplitPanel
          title="First-time or returning"
          subtitle="Has this browser been to smpl before?"
          headline={`${pct(a.visitor.returning, a.visitor.new + a.visitor.returning)}%`}
          headlineLabel="come back"
          parts={[
            { label: "Returning", value: a.visitor.returning, color: RETURNING },
            { label: "First visit", value: a.visitor.new, color: NEW },
          ]}
        />
        <SplitPanel
          title="Account age"
          subtitle="Signed-in visits: joined in the last 30 days, or earlier"
          headline={`${pct(a.accountAge.new, signedInVisits)}%`}
          headlineLabel="from new accounts"
          parts={[
            { label: "New (under 30 days)", value: a.accountAge.new, color: NEW },
            { label: "Older", value: a.accountAge.old, color: OLDER },
          ]}
          empty="No signed-in visits in this range yet."
        />
      </div>
      <StatusChart a={a} granularity={report.granularity} />
    </section>
  );
}
