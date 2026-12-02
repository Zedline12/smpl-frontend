"use client";

import { useState } from "react";
import { ArrowDownRight, ArrowUpRight, ChevronDown } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { cn } from "@/lib/utils";
import { type as t } from "@/features/admin/components/type";
import { ChartCard, Legend, TooltipBox } from "@/features/admin/components/data-viz/parts";
import { GRID, SERIES, axisProps, cardClass } from "@/features/admin/components/data-viz/palette";
import { int, pct, usdDollars } from "@/features/admin/components/data-viz/format";
import { profitWaterfall, yearMonthOf, type WaterfallRow } from "../profit-waterfall";

interface ModelGeneration {
  totalGenerations: number;
  totalCost: number;
}
interface RevenueBySource {
  newMonthly: number;
  newYearly: number;
  renewalsMonthly: number;
  renewalsYearly: number;
  planChanges: number;
  creditPacks: number;
  refunds: number;
  gross: number;
}
interface MonthData {
  grossVolume: number;
  netVolume: number;
  netProfit: number;
  totalGenerationsCost: number;
  totalGenerations: number;
  disputes: number;
  refunds: number;
  stripeFees: number;
  transfers: number;
  generations: Record<string, ModelGeneration>;
  yearMonth?: string;
  revenueBySource?: RevenueBySource;
  grossMargin?: number | null;
  costPerGeneration?: number;
}

/** The revenue sources, in display order (colors from the shared palette). */
const SOURCES: { key: keyof RevenueBySource; label: string; color: string }[] = [
  { key: "newMonthly", label: "New · monthly", color: SERIES[0] },
  { key: "newYearly", label: "New · annual", color: "#86b6ef" },
  { key: "renewalsMonthly", label: "Renewals · monthly", color: SERIES[2] },
  { key: "renewalsYearly", label: "Renewals · annual", color: "#5fd0a8" },
  { key: "planChanges", label: "Plan changes", color: SERIES[3] },
  { key: "creditPacks", label: "Credit packs", color: SERIES[4] },
];

const money = (n: number | undefined) => usdDollars(n ?? 0);
const PROFIT = "#b89dff";

/** Green from 40% margin, amber from 15%, red below. */
function marginTone(m: number | null | undefined) {
  if (m == null) return "bg-white/[0.06] text-[#c9c9d4]";
  if (m >= 0.4) return "bg-emerald-500/15 text-emerald-300";
  if (m >= 0.15) return "bg-amber-500/15 text-amber-300";
  return "bg-red-500/15 text-red-300";
}

/** "+14% vs Nov" (green when it's good news). */
function Change({
  now,
  before,
  beforeLabel,
  goodWhenUp = true,
}: {
  now: number;
  before?: number;
  beforeLabel?: string;
  goodWhenUp?: boolean;
}) {
  if (before === undefined || (!before && !now)) return null;
  const diff = now - before;
  if (!diff) return <span>Same as {beforeLabel}</span>;
  const up = diff > 0;
  const Icon = up ? ArrowUpRight : ArrowDownRight;
  return (
    <span className="inline-flex items-center gap-1">
      <span className={cn("inline-flex items-center font-semibold", up === goodWhenUp ? "text-emerald-400" : "text-red-400")}>
        <Icon className="size-3.5" />
        {before ? `${Math.abs((diff / Math.abs(before)) * 100).toFixed(0)}%` : "new"}
      </span>
      vs {beforeLabel}
    </span>
  );
}

/** A secondary stat: uppercase label, 22px value, one footnote. */
function Stat({ label, value, children }: { label: string; value: string; children?: React.ReactNode }) {
  return (
    <div className={cn(cardClass, "min-w-0 px-5 py-4")}>
      <p className={cn("truncate", t.label)}>{label}</p>
      <p className={cn("mt-2 truncate", t.stat)}>{value}</p>
      {children && <p className={cn("mt-1", t.foot)}>{children}</p>}
    </div>
  );
}

const ROW_COLOR: Record<WaterfallRow["kind"], string> = {
  start: "#c9c9d4",
  fee: "#f2b54a",
  loss: "#f47171",
  cost: SERIES[1],
  subtotal: SERIES[2],
  total: PROFIT,
};

/** Gross volume down to net profit, one row per step, bars to scale. */
function Waterfall({ rows }: { rows: WaterfallRow[] }) {
  const scale = Math.max(1, ...rows.map((r) => Math.abs(r.amount)));
  return (
    <div className="flex flex-col">
      {rows.map((r) => {
        const total = r.kind === "subtotal" || r.kind === "total";
        const deduction = r.amount < 0 && !total;
        return (
          <div
            key={r.label}
            className={cn("grid grid-cols-[minmax(0,9rem)_minmax(0,1fr)_auto] items-center gap-3 py-2 sm:grid-cols-[minmax(0,11rem)_minmax(0,1fr)_auto]", total && "mt-1 border-t border-white/[0.08] pt-3")}
          >
            <span className={cn("truncate", total ? "text-[14px] font-semibold text-[#f4f4f6]" : t.body)}>
              {deduction ? "− " : total ? "= " : ""}
              {r.label}
            </span>
            <div className="h-2 overflow-hidden rounded-full bg-white/[0.05]">
              <div
                className="h-full rounded-full"
                style={{ width: `${Math.max(1, (Math.abs(r.amount) / scale) * 100)}%`, background: ROW_COLOR[r.kind] }}
              />
            </div>
            <span
              className={cn(
                t.rowValue,
                "text-right",
                r.kind === "loss" && "text-red-300",
                r.kind === "fee" && r.amount < 0 && "text-amber-300",
                total && r.amount < 0 && "text-red-300",
              )}
            >
              {r.amount < 0 ? "−" : ""}
              {money(Math.abs(r.amount))}
            </span>
          </div>
        );
      })}
    </div>
  );
}

/** Profit: the month's net profit first, how it was reached, where revenue came from, and trends. */
export function ProfitDashboard({ months }: { months: Record<string, MonthData> }) {
  const monthKeys = Object.keys(months);
  const [selected, setSelected] = useState(monthKeys[0] ?? "");
  const data = months[selected];
  const prevKey = monthKeys[monthKeys.indexOf(selected) + 1];
  const prev = prevKey ? months[prevKey] : undefined;
  const inProgress = !!data?.yearMonth && data.yearMonth === yearMonthOf(new Date());

  // Oldest → newest for the trend charts.
  const timeline = [...monthKeys].reverse().map((k) => ({
    month: k,
    revenue: months[k].netVolume,
    cost: months[k].totalGenerationsCost,
    profit: months[k].netProfit,
    generations: months[k].totalGenerations,
    ...Object.fromEntries(SOURCES.map((s) => [s.key, months[k].revenueBySource?.[s.key] ?? 0])),
  }));

  const sources = data?.revenueBySource;
  const sourceTotal = sources ? SOURCES.reduce((n, s) => n + (sources[s.key] ?? 0), 0) : 0;
  const modelRows = data
    ? Object.entries(data.generations)
        .map(([model, v]) => ({ model, ...v }))
        .sort((a, b) => b.totalCost - a.totalCost)
    : [];
  const feeRate = data?.grossVolume ? data.stripeFees / data.grossVolume : null;

  const picker = (
    <div className="relative">
      <select
        value={selected}
        onChange={(e) => setSelected(e.target.value)}
        aria-label="Month"
        className="h-10 w-44 cursor-pointer appearance-none rounded-xl border border-white/[0.1] bg-[#131318] pr-9 pl-4 text-[14px] font-medium text-[#f4f4f6] focus:outline-none"
      >
        {monthKeys.map((m) => (
          <option key={m} value={m}>
            {m}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-[#9a9aa8]" />
    </div>
  );

  if (!data) return <p className={t.helper}>No profit data yet.</p>;

  return (
    <div className="space-y-6">
      {/* Hero: the number people read first. */}
      <section className={cn(cardClass, "flex flex-wrap items-end justify-between gap-6 p-6 sm:p-8")}>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className={t.label}>Net profit</span>
            <span className={cn(t.pill, "bg-white/[0.06] text-[#c9c9d4]")}>{inProgress ? "Month to date" : "Full month"}</span>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-3">
            <span className={cn(t.hero, data.netProfit < 0 && "text-red-300")}>
              {data.netProfit < 0 ? "−" : ""}
              {money(Math.abs(data.netProfit))}
            </span>
            {data.grossMargin != null && (
              <span className={cn(t.pill, "text-[13px]", marginTone(data.grossMargin))}>{pct(data.grossMargin)} margin</span>
            )}
          </div>
          <p className={cn("mt-3", t.foot)}>
            {selected} · net revenue {money(data.netVolume)} minus generation cost {money(data.totalGenerationsCost)}
            {prev && (
              <>
                {" · "}
                <Change now={data.netProfit} before={prev.netProfit} beforeLabel={prevKey} />
              </>
            )}
          </p>
        </div>
        {picker}
      </section>

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Stat label="Net revenue" value={money(data.netVolume)}>
          gross {money(data.grossVolume)}
        </Stat>
        <Stat label="Generation cost" value={money(data.totalGenerationsCost)}>
          {int(data.totalGenerations)} generations · {money(data.costPerGeneration ?? 0)} each
        </Stat>
        <Stat label="Stripe fee rate" value={feeRate == null ? "—" : pct(feeRate)}>
          {money(data.stripeFees)} in fees
        </Stat>
        <Stat label="Refunds & disputes" value={money(data.refunds + data.disputes)}>
          {money(data.refunds)} refunds · {money(data.disputes)} disputes
        </Stat>
      </div>

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <ChartCard title="From gross to net profit" subtitle={`${selected} · what Stripe and generations took from the money paid`}>
          <Waterfall rows={profitWaterfall(data)} />
        </ChartCard>

        <ChartCard title="Where the money came from" subtitle={`${selected} · paid invoices, before refunds`}>
          {sources && sourceTotal > 0 ? (
            <div className="flex flex-col gap-3">
              {SOURCES.map((s) => {
                const v = sources[s.key] ?? 0;
                const share = sourceTotal ? v / sourceTotal : 0;
                return (
                  <div key={s.key}>
                    <div className="flex items-center justify-between gap-3">
                      <span className={cn("flex items-center gap-2", t.body)}>
                        <span className="inline-block size-2.5 rounded-[3px]" style={{ background: s.color }} />
                        {s.label}
                      </span>
                      <span className={t.rowValue}>
                        {money(v)} <span className="font-normal text-[#9a9aa8]">· {pct(share, 0)}</span>
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
                      <div className="h-full rounded-full" style={{ width: `${share * 100}%`, background: s.color }} />
                    </div>
                  </div>
                );
              })}
              <div className="mt-1 flex justify-between border-t border-white/[0.08] pt-3">
                <span className={t.body}>Refunded this month</span>
                <span className={cn(t.rowValue, "text-red-300")}>−{money(sources.refunds)}</span>
              </div>
              <div className={cn("grid grid-cols-2 gap-x-3 gap-y-1", t.foot)}>
                <span>
                  New customers <span className="font-semibold text-[#f4f4f6]">{money(sources.newMonthly + sources.newYearly)}</span>
                </span>
                <span>
                  Renewals <span className="font-semibold text-[#f4f4f6]">{money(sources.renewalsMonthly + sources.renewalsYearly)}</span>
                </span>
                <span>
                  Annual plans <span className="font-semibold text-[#f4f4f6]">{money(sources.newYearly + sources.renewalsYearly)}</span>
                </span>
                <span>
                  Credit packs <span className="font-semibold text-[#f4f4f6]">{money(sources.creditPacks)}</span>
                </span>
              </div>
            </div>
          ) : (
            <p className={cn("py-8 text-center", t.helper)}>No payments recorded for {selected}.</p>
          )}
        </ChartCard>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <ChartCard title="Revenue, cost and profit" subtitle="Net revenue (after Stripe), generation cost and net profit per month">
          <Legend
            items={[
              { label: "Net revenue", color: SERIES[2], line: true },
              { label: "Generation cost", color: SERIES[1], line: true },
              { label: "Net profit", color: PROFIT, line: true },
            ]}
          />
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={timeline} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid stroke={GRID} vertical={false} />
                <XAxis dataKey="month" {...axisProps} />
                <YAxis {...axisProps} width={56} tickFormatter={(v) => usdDollars(Number(v), true)} />
                <Tooltip
                  content={({ active, label, payload }) => (
                    <TooltipBox
                      active={active}
                      label={String(label ?? "")}
                      rows={(payload ?? []).map((x) => ({
                        label: x.dataKey === "revenue" ? "Net revenue" : x.dataKey === "cost" ? "Generation cost" : "Net profit",
                        value: money(Number(x.value)),
                        color: String(x.color),
                        bold: x.dataKey === "profit",
                      }))}
                    />
                  )}
                />
                <Line type="monotone" dataKey="revenue" stroke={SERIES[2]} strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="cost" stroke={SERIES[1]} strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="profit" stroke={PROFIT} strokeWidth={2.5} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard title="Revenue by source over time" subtitle="Each month's paid invoices">
          <Legend items={SOURCES.map((s) => ({ label: s.label, color: s.color }))} />
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={timeline} margin={{ top: 5, right: 5, left: 0, bottom: 0 }}>
                <CartesianGrid stroke={GRID} vertical={false} />
                <XAxis dataKey="month" {...axisProps} />
                <YAxis {...axisProps} width={56} tickFormatter={(v) => usdDollars(Number(v), true)} />
                <Tooltip
                  cursor={{ fill: "rgba(255,255,255,0.04)" }}
                  content={({ active, label, payload }) => (
                    <TooltipBox
                      active={active}
                      label={String(label ?? "")}
                      rows={(payload ?? []).filter((x) => Number(x.value) > 0).map((x) => ({
                        label: SOURCES.find((s) => s.key === x.dataKey)?.label ?? String(x.dataKey),
                        value: money(Number(x.value)),
                        color: String(x.color),
                      }))}
                    />
                  )}
                />
                {SOURCES.map((s, i) => (
                  <Bar key={s.key} dataKey={s.key} stackId="rev" fill={s.color} radius={i === SOURCES.length - 1 ? [3, 3, 0, 0] : 0} />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      <ChartCard title="Models" subtitle={`Generations and cost per model in ${selected}, most expensive first`}>
        {modelRows.length ? (
          <>
            <Legend items={[{ label: "Generations", color: SERIES[0] }, { label: "Cost ($)", color: SERIES[1] }]} />
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={modelRows.slice(0, 15)} margin={{ top: 5, right: 5, left: 0, bottom: 30 }}>
                  <CartesianGrid stroke={GRID} vertical={false} />
                  <XAxis dataKey="model" {...axisProps} interval={0} angle={-30} textAnchor="end" height={50} />
                  <YAxis yAxisId="n" {...axisProps} width={44} />
                  <YAxis yAxisId="c" orientation="right" {...axisProps} width={50} tickFormatter={(v) => usdDollars(Number(v), true)} />
                  <Tooltip
                    cursor={{ fill: "rgba(255,255,255,0.04)" }}
                    content={({ active, label, payload }) => (
                      <TooltipBox
                        active={active}
                        label={String(label ?? "")}
                        rows={(payload ?? []).map((x) => ({
                          label: x.dataKey === "totalCost" ? "Cost" : "Generations",
                          value: x.dataKey === "totalCost" ? money(Number(x.value)) : int(Number(x.value)),
                          color: String(x.color),
                        }))}
                      />
                    )}
                  />
                  <Bar yAxisId="n" dataKey="totalGenerations" fill={SERIES[0]} radius={[3, 3, 0, 0]} />
                  <Bar yAxisId="c" dataKey="totalCost" fill={SERIES[1]} radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[520px]">
                <thead className="text-left">
                  <tr className={t.label}>
                    <th className="py-2 font-semibold">Model</th>
                    <th className="py-2 text-right font-semibold">Generations</th>
                    <th className="py-2 text-right font-semibold">Cost</th>
                    <th className="py-2 text-right font-semibold">Share of cost</th>
                    <th className="py-2 text-right font-semibold">Per generation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05]">
                  {modelRows.map((r) => (
                    <tr key={r.model} className={t.body}>
                      <td className="py-2.5">{r.model}</td>
                      <td className="py-2.5 text-right tabular-nums">{int(r.totalGenerations)}</td>
                      <td className={cn("py-2.5 text-right", t.rowValue)}>{money(r.totalCost)}</td>
                      <td className="py-2.5 text-right tabular-nums">{pct(data.totalGenerationsCost ? r.totalCost / data.totalGenerationsCost : 0, 0)}</td>
                      <td className="py-2.5 text-right tabular-nums">{money(r.totalGenerations ? r.totalCost / r.totalGenerations : 0)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <p className={cn("py-10 text-center", t.helper)}>No generation data for {selected}.</p>
        )}
      </ChartCard>
    </div>
  );
}
