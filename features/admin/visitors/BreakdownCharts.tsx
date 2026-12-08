"use client";

import { useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import {
  Bar,
  BarChart,
  Cell,
  LabelList,
  Pie,
  PieChart,
  XAxis,
  YAxis,
} from "recharts";
import { Ellipsis } from "lucide-react";
import {
  ChartContainer,
  ChartTooltip,
  type ChartConfig,
} from "@/components/ui/chart";
import { cn } from "@/lib/utils";
import { Panel } from "@/features/admin/components/kit";
import { type as t } from "@/features/admin/components/type";
import {
  OTHER,
  SERIES,
  SURFACE,
} from "@/features/admin/components/data-viz/palette";
import { TooltipBox } from "@/features/admin/components/data-viz/parts";
import { compactInt, int } from "@/features/admin/components/data-viz/format";
import { RowIcon } from "./brand-icons";
import { MAP_RAMP, bucketFloors, bucketOf } from "./CountriesMap";
import type { BreakdownKey, BreakdownRow } from "./types";

// The map needs the browser (it loads the world shapes), so it renders on the client only.
const CountriesMap = dynamic(() => import("./CountriesMap"), {
  ssr: false,
  loading: () => (
    <div className="aspect-[2/1] w-full animate-pulse rounded-xl bg-white/[0.03]" />
  ),
});

/** Page accent for single-series charts (top pages). */
const ACCENT = "#8b6cff";

const regionNames = (() => {
  try {
    return new Intl.DisplayNames(["en"], { type: "region" });
  } catch {
    return null;
  }
})();

export function rowLabel(panel: BreakdownKey, key: string) {
  if (panel === "countries" && /^[A-Z]{2}$/i.test(key))
    return regionNames?.of(key.toUpperCase()) ?? key;
  if (panel === "devices") return key.charAt(0).toUpperCase() + key.slice(1);
  return key;
}

const share = (n: number, total: number) =>
  total ? `${Math.round((n / total) * 1000) / 10}%` : "–";

function Body({
  error,
  rows,
  children,
  onRetry,
}: {
  error?: string;
  rows?: BreakdownRow[];
  children: React.ReactNode;
  onRetry: React.ReactNode;
}) {
  if (error)
    return (
      <div className="flex flex-col items-start gap-1.5">
        <p className={t.body}>
          This didn&apos;t load. The rest of the page is up to date.
        </p>
        <p className={cn(t.foot, "break-words")}>{error}</p>
        {onRetry}
      </div>
    );
  if (!rows?.length)
    return <p className={t.helper}>No visits in this range yet.</p>;
  return <>{children}</>;
}

/* ───────────────────────── Countries: world heat map ───────────────────────── */

export function CountriesPanel({
  rows,
  total,
  error,
  retry,
}: {
  rows?: BreakdownRow[];
  total: number;
  error?: string;
  retry: React.ReactNode;
}) {
  const max = Math.max(0, ...(rows ?? []).map((r) => r.visitors));
  const floors = bucketFloors(max);
  const top = (rows ?? []).slice(0, 8);
  return (
    <Panel
      title="Countries"
      subtitle="Visitors by country. Hover the map for a number."
    >
      <Body error={error} rows={rows} onRetry={retry}>
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_300px]">
          <div className="min-w-0">
            <CountriesMap
              rows={rows!}
              total={total}
              nameOf={(c) => rowLabel("countries", c)}
            />
            <div
              className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[12px] text-[#9a9aa8]"
              aria-label="Map key"
            >
              <span>Fewer</span>
              <div className="flex gap-[2px]">
                {MAP_RAMP.map((c, i) => (
                  <span key={c} className="flex flex-col items-start gap-1">
                    <span
                      className="h-2.5 w-10 rounded-[3px]"
                      style={{ background: c }}
                    />
                    <span className="tabular-nums">
                      {compactInt(floors[i])}+
                    </span>
                  </span>
                ))}
              </div>
              <span>More</span>
            </div>
          </div>
          <ol
            className="grid grid-cols-1 gap-x-6 gap-y-1 self-start sm:grid-cols-2 xl:grid-cols-1"
            aria-label="Top countries"
          >
            {top.map((r, i) => (
              <li
                key={r.key}
                className="flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-[13px]"
              >
                <span className="w-4 text-right text-[12px] text-[#9a9aa8] tabular-nums">
                  {i + 1}
                </span>
                <span
                  className="size-2.5 shrink-0 rounded-[3px]"
                  style={{ background: MAP_RAMP[bucketOf(r.visitors, max)] }}
                />
                <span className="min-w-0 flex-1 truncate text-[#f4f4f6]">
                  {rowLabel("countries", r.key)}
                </span>
                <span className="w-14 text-right text-[14px] font-bold text-white tabular-nums">
                  {share(r.visitors, total)}
                </span>
                <span className="w-12 text-right text-[11px] text-[#8a8a99] tabular-nums">
                  {compactInt(r.visitors)}
                </span>
              </li>
            ))}
          </ol>
        </div>
      </Body>
    </Panel>
  );
}

/* ───────────────────────── Top pages: horizontal bars ───────────────────────── */

const pagesConfig = {
  visitors: { label: "Visitors", color: ACCENT },
} satisfies ChartConfig;

/** True on screens at least 640px wide (the page-label column gets narrower on phones). */
function useWide() {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia("(min-width: 640px)");
      m.addEventListener("change", cb);
      return () => m.removeEventListener("change", cb);
    },
    () => window.matchMedia("(min-width: 640px)").matches,
    () => true,
  );
}

/** Long paths are cut in the middle so the start and the end both stay readable. */
function shortPath(p: string, max = 30) {
  return p.length <= max
    ? p
    : `${p.slice(0, Math.ceil(max / 2) - 1)}…${p.slice(-Math.floor(max / 2))}`;
}

export function PagesPanel({
  rows,
  total,
  error,
  retry,
}: {
  rows?: BreakdownRow[];
  total: number;
  error?: string;
  retry: React.ReactNode;
}) {
  const wide = useWide();
  const data = (rows ?? [])
    .slice(0, 10)
    .map((r) => ({ ...r, label: shortPath(r.key, wide ? 30 : 18) }));
  return (
    <Panel title="Top pages" subtitle="Most visited pages, by visitors">
      <Body error={error} rows={rows} onRetry={retry}>
        <ChartContainer
          config={pagesConfig}
          className="aspect-auto w-full"
          style={{ height: data.length * 34 + 8 }}
        >
          <BarChart
            data={data}
            layout="vertical"
            margin={{ left: 0, right: wide ? 96 : 84, top: 0, bottom: 0 }}
            barCategoryGap={8}
          >
            <XAxis type="number" hide domain={[0, "dataMax"]} />
            <YAxis
              type="category"
              dataKey="label"
              width={wide ? 190 : 112}
              tickLine={false}
              axisLine={false}
              tick={{ fill: "#e4e4ea", fontSize: 12 }}
              interval={0}
            />
            <ChartTooltip
              cursor={{ fill: "rgba(255,255,255,0.04)" }}
              content={({ active, payload }) => {
                const row = payload?.[0]?.payload as
                  (BreakdownRow & { label: string }) | undefined;
                if (!row) return null;
                return (
                  <TooltipBox
                    active={active}
                    label={row.key}
                    rows={[
                      {
                        label: "Visitors",
                        value: `${share(row.visitors, total)} · ${int(row.visitors)}`,
                        color: ACCENT,
                      },
                      { label: "Page views", value: int(row.pageviews) },
                    ]}
                  />
                );
              }}
            />
            <Bar
              dataKey="visitors"
              fill={ACCENT}
              radius={[0, 4, 4, 0]}
              maxBarSize={22}
              isAnimationActive={false}
            >
              <LabelList
                dataKey="visitors"
                position="right"
                offset={8}
                content={(props) => {
                  const { x, y, width, height, value } = props as {
                    x: number;
                    y: number;
                    width: number;
                    height: number;
                    value: number;
                  };
                  return (
                    <text
                      x={Number(x) + Number(width) + 8}
                      y={Number(y) + Number(height) / 2}
                      dominantBaseline="central"
                      className="tabular-nums"
                    >
                      <tspan fill="#ffffff" fontSize={13} fontWeight={700}>
                        {share(Number(value), total)}
                      </tspan>
                      <tspan fill="#8a8a99" fontSize={11} dx={6}>
                        {compactInt(Number(value))}
                      </tspan>
                    </text>
                  );
                }}
              />
            </Bar>
          </BarChart>
        </ChartContainer>
      </Body>
    </Panel>
  );
}

/* ───────────────────────── Donuts with icons ───────────────────────── */

/** Top five in the fixed series order; everything else folds into "Other" (never a sixth hue). */
function slices(rows: BreakdownRow[], whole: number) {
  const top = rows.slice(0, SERIES.length).map((r, i) => ({
    key: r.key,
    visitors: r.visitors,
    color: SERIES[i],
    other: false,
  }));
  const rest = Math.max(0, whole - top.reduce((s, r) => s + r.visitors, 0));
  return rest > 0
    ? [...top, { key: "Other", visitors: rest, color: OTHER, other: true }]
    : top;
}

export function DonutPanel({
  panel,
  title,
  subtitle,
  rows,
  total,
  error,
  retry,
}: {
  panel: BreakdownKey;
  title: string;
  subtitle: string;
  rows?: BreakdownRow[];
  total: number;
  error?: string;
  retry: React.ReactNode;
}) {
  const sum = (rows ?? []).reduce((s, r) => s + r.visitors, 0);
  // Vercel's dimension rows can add up to a little more than unique visitors; never show over 100%.
  const whole = Math.max(total, sum);
  const data = slices(rows ?? [], whole);
  const config = Object.fromEntries(
    data.map((d) => [d.key, { label: d.key, color: d.color }]),
  ) satisfies ChartConfig;

  return (
    <Panel title={title} subtitle={subtitle}>
      <Body error={error} rows={rows} onRetry={retry}>
        <div className="@container">
          <div className="flex flex-col items-center gap-5 @md:flex-row">
            <div className="relative size-[168px] shrink-0">
              <ChartContainer
                config={config}
                className="aspect-square size-full"
              >
                <PieChart>
                  <ChartTooltip
                    content={({ active, payload }) => {
                      const d = payload?.[0]?.payload as
                        (typeof data)[number] | undefined;
                      if (!d) return null;
                      return (
                        <TooltipBox
                          active={active}
                          label={d.other ? "Other" : rowLabel(panel, d.key)}
                          rows={[
                            {
                              label: "Visitors",
                              value: `${share(d.visitors, whole)} · ${int(d.visitors)}`,
                              color: d.color,
                            },
                          ]}
                        />
                      );
                    }}
                  />
                  <Pie
                    data={data}
                    dataKey="visitors"
                    nameKey="key"
                    innerRadius={56}
                    outerRadius={82}
                    startAngle={90}
                    endAngle={-270}
                    stroke={SURFACE}
                    strokeWidth={2}
                    isAnimationActive={false}
                  >
                    {data.map((d) => (
                      <Cell key={d.key} fill={d.color} />
                    ))}
                  </Pie>
                </PieChart>
              </ChartContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-[20px] leading-none font-bold text-[#f4f4f6] tabular-nums">
                  {compactInt(whole)}
                </span>
                <span className="mt-1 text-[11px] text-[#9a9aa8]">
                  visitors
                </span>
              </div>
            </div>
            <ul className="flex w-full min-w-0 flex-1 flex-col gap-1.5">
              {data.map((d) => (
                <li
                  key={d.key}
                  className="flex items-center gap-2.5 text-[13px]"
                >
                  <span
                    className="size-2.5 shrink-0 rounded-[3px]"
                    style={{ background: d.color }}
                  />
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-white/[0.05] text-[#e4e4ea]">
                    {d.other ? (
                      <Ellipsis aria-hidden="true" className="size-3.5" />
                    ) : (
                      <RowIcon
                        panel={panel}
                        value={d.key}
                        className="size-3.5"
                      />
                    )}
                  </span>
                  <span
                    className="min-w-0 flex-1 truncate text-[#f4f4f6]"
                    title={d.key}
                  >
                    {d.other ? "Other" : rowLabel(panel, d.key)}
                  </span>
                  <span className="w-14 text-right text-[14px] font-bold text-white tabular-nums">
                    {share(d.visitors, whole)}
                  </span>
                  <span className="w-12 text-right text-[11px] text-[#8a8a99] tabular-nums">
                    {compactInt(d.visitors)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Body>
    </Panel>
  );
}
