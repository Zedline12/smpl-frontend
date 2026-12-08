"use client";

import { useQuery } from "@tanstack/react-query";
import { Loader2, Monitor, Smartphone, Tablet } from "lucide-react";
import { cn } from "@/lib/utils";

interface VisitDay {
  day: string;
  firstAt: string;
  lastAt: string;
  pageviews: number;
  paths: string[];
  device: string | null;
  browser: string | null;
  os: string | null;
  country: string | null;
  countryCode: string | null;
  status: "free" | "subscriber";
}

interface Visits {
  firstSeenAt: string | null;
  lastSeenAt: string | null;
  visitDays: number;
  activeDays: { d7: number; d30: number; d90: number };
  avgPagesPerDay: number;
  days: VisitDay[];
}

const SPAN = 90;
const DAY_MS = 24 * 3600_000;

async function fetchVisits(userId: string): Promise<Visits> {
  const res = await fetch(`/api/admin/users/${encodeURIComponent(userId)}/visits?days=${SPAN}`);
  const json = await res.json().catch(() => null);
  if (!res.ok) throw new Error(json?.message ?? "Couldn't load the visits.");
  return json as Visits;
}

/** "3 min ago", "2 days ago", or a date. */
function ago(iso: string | null, now = Date.now()): string {
  if (!iso) return "Never";
  const s = Math.max(0, (now - new Date(iso).getTime()) / 1000);
  if (s < 60) return "Just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  if (s < 30 * 86400) return `${Math.floor(s / 86400)} days ago`;
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

const time = (iso: string) => new Date(iso).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });

function DeviceIcon({ type }: { type: string | null }) {
  const Icon = type === "mobile" ? Smartphone : type === "tablet" ? Tablet : Monitor;
  return <Icon className="size-3.5 shrink-0 text-[#9a9aa8]" />;
}

function Stat({ label, value, foot }: { label: string; value: string; foot?: string }) {
  return (
    <div className="min-w-0 rounded-xl border border-white/[0.06] bg-white/[0.02] px-4 py-3">
      <p className="text-[11px] font-semibold tracking-[0.08em] text-[#8a8a99] uppercase">{label}</p>
      <p className="mt-1 truncate text-[20px] font-semibold text-[#f4f4f6] tabular-nums">{value}</p>
      {foot && <p className="mt-0.5 truncate text-[12px] text-[#9a9aa8]">{foot}</p>}
    </div>
  );
}

/** 90 squares, oldest first; shade = pages that day, ring = subscribed that day. */
function DayStrip({ days }: { days: VisitDay[] }) {
  const byDay = new Map(days.map((d) => [d.day, d]));
  const max = Math.max(1, ...days.map((d) => d.pageviews));
  const today = Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), new Date().getUTCDate());
  const cells = Array.from({ length: SPAN }, (_, i) => {
    const key = new Date(today - (SPAN - 1 - i) * DAY_MS).toISOString().slice(0, 10);
    return { key, visit: byDay.get(key) };
  });
  return (
    <div>
      <div className="grid grid-cols-[repeat(30,minmax(0,1fr))] gap-[3px] sm:grid-cols-[repeat(90,minmax(0,1fr))]">
        {cells.map(({ key, visit }) => (
          <span
            key={key}
            title={visit ? `${key}: ${visit.pageviews} pages` : `${key}: no visit`}
            className={cn("h-5 rounded-[3px]", visit?.status === "subscriber" && "ring-1 ring-[#b9a8ff]/60")}
            style={{
              background: visit
                ? `rgba(139,108,255,${0.25 + 0.75 * Math.min(1, visit.pageviews / max)})`
                : "rgba(255,255,255,0.05)",
            }}
          />
        ))}
      </div>
      <div className="mt-1.5 flex justify-between text-[11px] text-[#9a9aa8]">
        <span>90 days ago</span>
        <span>Today</span>
      </div>
    </div>
  );
}

/** Admin › user page: when this person uses smpl (signed-in page views, one row per day). */
export function UserVisitsCard({ userId }: { userId: string }) {
  const { data, isLoading, isError, error, isFetching } = useQuery({
    queryKey: ["admin", "user-visits", userId],
    queryFn: () => fetchVisits(userId),
  });

  return (
    <section className="space-y-4">
      <div>
        <h2 className="flex items-center gap-2 text-base font-semibold">
          Visits {isFetching && <Loader2 className="size-3.5 animate-spin text-[#9a9aa8]" />}
        </h2>
        <p className="text-xs text-[#9a9aa8]">
          Pages opened while signed in, one row per day (UTC). Kept 13 months.
        </p>
      </div>

      {isLoading && <p className="text-[13px] text-[#9a9aa8]">Loading…</p>}
      {isError && <p className="text-[13px] text-red-300">{(error as Error).message}</p>}

      {data && (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Stat
              label="Last seen"
              value={ago(data.lastSeenAt)}
              foot={data.firstSeenAt ? `First seen ${ago(data.firstSeenAt)}` : undefined}
            />
            <Stat label="Active days (7d)" value={`${data.activeDays.d7} / 7`} />
            <Stat label="Active days (30d)" value={`${data.activeDays.d30} / 30`} foot={`${data.activeDays.d90} in 90 days`} />
            <Stat
              label="Pages per day"
              value={String(data.avgPagesPerDay)}
              foot={`${data.visitDays} active ${data.visitDays === 1 ? "day" : "days"} in total`}
            />
          </div>

          <DayStrip days={data.days} />

          <div className="overflow-x-auto rounded-xl border border-white/[0.06]">
            <table className="w-full min-w-[760px] text-left text-[13px]">
              <thead className="bg-white/[0.02] text-[11px] tracking-wide text-[#9a9aa8] uppercase">
                <tr>
                  <th className="px-3 py-2 font-medium">Day</th>
                  <th className="px-3 py-2 font-medium">Pages</th>
                  <th className="px-3 py-2 font-medium">Where they went</th>
                  <th className="px-3 py-2 font-medium">Device · location</th>
                  <th className="px-3 py-2 font-medium">Plan that day</th>
                </tr>
              </thead>
              <tbody>
                {data.days.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-3 py-6 text-center text-[#9a9aa8]">
                      No signed-in visits recorded yet.
                    </td>
                  </tr>
                )}
                {data.days.slice(0, 30).map((d) => (
                  <tr key={d.day} className="border-t border-white/[0.05] align-top">
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      <p className="text-[#f4f4f6]">
                        {new Date(`${d.day}T00:00:00Z`).toLocaleDateString("en-US", {
                          weekday: "short",
                          month: "short",
                          day: "numeric",
                          timeZone: "UTC",
                        })}
                      </p>
                      <p className="text-[12px] text-[#9a9aa8]">
                        {time(d.firstAt)} – {time(d.lastAt)}
                      </p>
                    </td>
                    <td className="px-3 py-2.5 font-semibold text-[#f4f4f6] tabular-nums">{d.pageviews}</td>
                    <td className="max-w-[340px] px-3 py-2.5">
                      <p className="truncate text-[#c9c9d4]" title={d.paths.join("  ")}>
                        {d.paths.slice(0, 4).join("  ·  ") || "—"}
                      </p>
                      {d.paths.length > 4 && <p className="text-[12px] text-[#9a9aa8]">+{d.paths.length - 4} more</p>}
                    </td>
                    <td className="px-3 py-2.5">
                      <p className="flex items-center gap-1.5 text-[#c9c9d4]">
                        <DeviceIcon type={d.device} />
                        {[d.browser, d.os].filter(Boolean).join(" · ") || "Unknown"}
                      </p>
                      <p className="text-[12px] text-[#9a9aa8]">{d.country ?? "Unknown location"}</p>
                    </td>
                    <td className="px-3 py-2.5">
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 text-[12px] font-semibold",
                          d.status === "subscriber" ? "bg-[#8b6cff]/15 text-[#d8cfff]" : "bg-white/[0.06] text-[#c9c9d4]",
                        )}
                      >
                        {d.status === "subscriber" ? "Subscriber" : "Free"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
