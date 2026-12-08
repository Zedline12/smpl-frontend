"use client";

import { useState } from "react";
import { ComposableMap, Geographies, Geography } from "react-simple-maps";
import { isoNumeric } from "@/features/admin/users/components/iso-numeric";
import { int } from "@/features/admin/components/data-viz/format";
import type { BreakdownRow } from "./types";

const GEO_URL =
  "https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json";

/** Sequential purple, dim → bright (dark mode: more visitors = brighter). No visits stays near the card. */
export const MAP_RAMP = ["#30295f", "#463a91", "#5f4cc4", "#8b6cff", "#c4b5ff"];
const NONE = "#1d1d26";
const BORDER = "#131318";

/** Five buckets on a log scale, so one big country doesn't wash the rest out. */
export function bucketOf(v: number, max: number): number {
  if (v <= 0 || max <= 0) return -1;
  const t = Math.log1p(v) / Math.log1p(max);
  return Math.min(MAP_RAMP.length - 1, Math.floor(t * MAP_RAMP.length));
}

/** Lower bound of each bucket, for the legend. */
export function bucketFloors(max: number): number[] {
  return MAP_RAMP.map((_, i) =>
    i === 0
      ? 1
      : Math.max(
          1,
          Math.ceil(Math.expm1((i / MAP_RAMP.length) * Math.log1p(max))),
        ),
  );
}

export default function CountriesMap({
  rows,
  total,
  nameOf,
}: {
  rows: BreakdownRow[];
  total: number;
  nameOf: (code: string) => string;
}) {
  const [hover, setHover] = useState<{ name: string; visitors: number } | null>(
    null,
  );
  const byId = new Map<string, BreakdownRow>();
  for (const r of rows) {
    const id = isoNumeric(r.key);
    if (id) byId.set(id, r);
  }
  const max = Math.max(0, ...rows.map((r) => r.visitors));

  return (
    <div className="relative overflow-hidden rounded-xl bg-[#0f0f14]">
      <ComposableMap
        projectionConfig={{ scale: 150, center: [10, 14] }}
        width={800}
        height={350}
        style={{ width: "100%", height: "auto" }}
      >
        <Geographies geography={GEO_URL}>
          {({ geographies }) =>
            geographies
              // Antarctica takes space and never visits.
              .filter((geo) => String(geo.id) !== "010")
              .map((geo) => {
                const row = byId.get(String(geo.id ?? ""));
                const b = row ? bucketOf(row.visitors, max) : -1;
                const name = row
                  ? nameOf(row.key)
                  : ((geo.properties?.name as string) ?? "");
                return (
                  <Geography
                    key={geo.rsmKey}
                    geography={geo}
                    fill={b < 0 ? NONE : MAP_RAMP[b]}
                    stroke={BORDER}
                    strokeWidth={0.6}
                    tabIndex={-1}
                    // The library types style as plain CSS, but it takes one per state.
                    style={
                      {
                        default: { outline: "none" },
                        hover: {
                          outline: "none",
                          fill: b < 0 ? "#2a2a36" : "#e4dcff",
                          cursor: "default",
                        },
                        pressed: { outline: "none" },
                      } as never
                    }
                    onMouseEnter={() =>
                      setHover({ name, visitors: row?.visitors ?? 0 })
                    }
                    onMouseLeave={() => setHover(null)}
                  />
                );
              })
          }
        </Geographies>
      </ComposableMap>
      {hover && (
        <div className="pointer-events-none absolute top-3 left-3 rounded-xl border border-white/10 bg-[#1f1f1f] px-3 py-2 text-[12px] shadow-xl tabular-nums">
          <p className="text-[13px] font-semibold text-[#f4f4f6]">
            {hover.name}
          </p>
          <p className="text-[#c9c9d4]">
            {hover.visitors ? (
              <>
                {total ? (
                  <span className="mr-1.5 text-[15px] font-bold text-white">
                    {Math.round((hover.visitors / total) * 1000) / 10}%
                  </span>
                ) : null}
                <span className="text-[#8a8a99]">
                  {int(hover.visitors)} visitors
                </span>
              </>
            ) : (
              "No visitors in this range"
            )}
          </p>
        </div>
      )}
    </div>
  );
}
