"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  useInfiniteQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { format, isToday, isYesterday } from "date-fns";
import { CheckCheck } from "lucide-react";
import {
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  notificationKeys,
  type AdminNotification,
  type NotificationLevel,
} from "../api";
import { NotificationItem } from "./NotificationItem";
import { cn } from "@/lib/utils";
import { cardClass } from "@/features/admin/components/data-viz/palette";
import { type as t } from "@/features/admin/components/type";
import { SegmentedTabs } from "@/features/admin/components/kit";

const FILTERS: { value: NotificationLevel | "all"; label: string }[] = [
  { value: "all", label: "All levels" },
  { value: "critical", label: "Critical" },
  { value: "important", label: "Important" },
  { value: "ordinary", label: "Ordinary" },
];

/** Same ids as the backend's NOTIFICATION_CATEGORIES. push: sent to admin browsers and phones. */
const CATEGORIES: {
  id: string;
  label: string;
  dot: string;
  kinds: string[];
  push?: boolean;
}[] = [
  {
    id: "new_subscribers",
    label: "New subscribers",
    dot: "bg-emerald-400",
    kinds: ["new_subscriber"],
    push: true,
  },
  {
    id: "renewals",
    label: "Renewals & payments",
    dot: "bg-blue-400",
    kinds: ["payment_received"],
  },
  {
    id: "refunds",
    label: "Refunds",
    dot: "bg-amber-400",
    kinds: ["refund"],
    push: true,
  },
  {
    id: "cancellations",
    label: "Cancellations",
    dot: "bg-red-400",
    kinds: ["subscription_canceled"],
  },
  {
    id: "failed_payments",
    label: "Failed payments",
    dot: "bg-orange-400",
    kinds: ["payment_failed"],
  },
  {
    id: "disputes",
    label: "Disputes & fraud",
    dot: "bg-rose-500",
    kinds: ["payment_disputed", "dispute_closed", "fraud_warning"],
  },
  {
    id: "security",
    label: "Security",
    dot: "bg-violet-400",
    kinds: ["blocked_ip_attempt", "threat_user", "risky_user"],
  },
  {
    id: "support",
    label: "Support",
    dot: "bg-sky-400",
    kinds: ["support_ticket"],
  },
  {
    id: "reports",
    label: "Content reports",
    dot: "bg-fuchsia-400",
    kinds: ["content_report"],
  },
];

const DATE_RANGES: { id: string; label: string; days: number | null }[] = [
  { id: "all", label: "Any time", days: null },
  { id: "today", label: "Today", days: 0 },
  { id: "7d", label: "Last 7 days", days: 7 },
  { id: "30d", label: "Last 30 days", days: 30 },
  { id: "90d", label: "Last 90 days", days: 90 },
  { id: "custom", label: "Pick dates…", days: null },
];

/** Inputs and selects in the toolbar (admin kit). */
const ctl =
  "h-10 rounded-xl border border-white/10 bg-[#131318] px-3 text-[14px] text-[#f4f4f6] focus:border-white/25 focus:outline-none [color-scheme:dark]";

function dayLabel(date: Date) {
  if (isToday(date)) return "Today";
  if (isYesterday(date)) return "Yesterday";
  return format(date, "EEEE, MMMM d, yyyy");
}

export function NotificationsHistory() {
  const router = useRouter();
  const qc = useQueryClient();
  const [level, setLevel] = useState<NotificationLevel | "all">("all");
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [category, setCategory] = useState<string | null>("new_subscribers");
  const [range, setRange] = useState("all");
  const [fromDay, setFromDay] = useState("");
  const [toDay, setToDay] = useState("");

  // The date window as ISO times (undefined = open-ended).
  const window = useMemo(() => {
    const r = DATE_RANGES.find((d) => d.id === range);
    if (range === "custom") {
      return {
        from: fromDay
          ? new Date(`${fromDay}T00:00:00`).toISOString()
          : undefined,
        to: toDay ? new Date(`${toDay}T23:59:59.999`).toISOString() : undefined,
      };
    }
    if (!r || r.days === null) return { from: undefined, to: undefined };
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    start.setDate(start.getDate() - r.days);
    return { from: start.toISOString(), to: undefined };
  }, [range, fromDay, toDay]);

  const params = {
    level: level === "all" ? undefined : level,
    category: category ?? undefined,
    unread: unreadOnly,
    from: window.from,
    to: window.to,
  };
  const query = useInfiniteQuery({
    queryKey: notificationKeys.list({ history: true, ...params }),
    queryFn: ({ pageParam }) =>
      fetchNotifications({ ...params, page: pageParam, limit: 30 }),
    initialPageParam: 1,
    getNextPageParam: (last, pages) =>
      last.hasMore ? pages.length + 1 : undefined,
  });

  const invalidate = () =>
    qc.invalidateQueries({ queryKey: notificationKeys.all });
  const markAll = useMutation({
    mutationFn: markAllNotificationsRead,
    onSuccess: invalidate,
  });
  const markOne = useMutation({
    mutationFn: markNotificationRead,
    onSuccess: invalidate,
  });

  const kinds = CATEGORIES.find((c) => c.id === category)?.kinds;
  const items = useMemo(
    () =>
      (query.data?.pages.flatMap((p) => p.data ?? []) ?? []).filter(
        (n) =>
          (!kinds || kinds.includes(n.kind)) &&
          (!window.from || n.createdAt >= window.from) &&
          (!window.to || n.createdAt <= window.to),
      ),
    [query.data, kinds, window],
  );
  const totalCount = query.data?.pages[0]?.totalCount ?? 0;
  const unreadCount = query.data?.pages[0]?.unreadCount ?? 0;
  const unreadByCategory = query.data?.pages[0]?.unreadByCategory ?? {};
  const current = CATEGORIES.find((c) => c.id === category);

  // Group by calendar day, newest first.
  const groups = useMemo(() => {
    const map = new Map<string, AdminNotification[]>();
    for (const n of items) {
      const key = format(new Date(n.createdAt), "yyyy-MM-dd");
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(n);
    }
    return [...map.entries()];
  }, [items]);

  const open = (n: AdminNotification) => {
    if (!n.readAt) markOne.mutate(n.id);
    if (n.data?.link) router.push(n.data.link);
  };

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[280px_minmax(0,1fr)]">
      <nav
        aria-label="Categories"
        className={cn(cardClass, "flex flex-col gap-0.5 p-3")}
      >
        <p className={cn("px-3 pt-1 pb-2", t.label)}>Categories</p>
        {[
          { id: null as string | null, label: "All", dot: "", push: false },
          ...CATEGORIES,
        ].map((c) => {
          const unread = c.id ? (unreadByCategory[c.id] ?? 0) : unreadCount;
          return (
            <button
              key={c.id ?? "all"}
              type="button"
              aria-pressed={category === c.id}
              onClick={() => setCategory(c.id)}
              className={cn(
                "flex items-center gap-2.5 rounded-xl px-3 py-2 text-left text-[14px] font-medium transition-colors",
                category === c.id
                  ? "bg-white/[0.08] text-[#f4f4f6]"
                  : "text-[#c9c9d4] hover:text-[#f4f4f6]",
              )}
            >
              <span className={cn("size-2 shrink-0 rounded-full", c.dot)} />
              <span className="flex-1 truncate">{c.label}</span>
              {c.push && (
                <span
                  title="Pushed to your browser and phone"
                  className="text-[10px] font-semibold text-[#9a9aa8]"
                >
                  PUSH
                </span>
              )}
              {unread > 0 && (
                <span className="text-[12px] tabular-nums text-[#9a9aa8]">
                  {unread}
                </span>
              )}
            </button>
          );
        })}
        <p className={cn("px-3 pt-3", t.foot)}>
          PUSH: sent to your browser and phone. The rest is only listed here.
        </p>
      </nav>

      <section className={cn(cardClass, "min-w-0 overflow-hidden")}>
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-4">
          <div>
            <p className={t.cardTitle}>
              {current ? current.label : "All notifications"}
            </p>
            {!query.isLoading && (
              <p className={cn("mt-0.5", t.foot)}>
                {totalCount.toLocaleString("en-US")} notification
                {totalCount === 1 ? "" : "s"} ·{" "}
                {unreadCount.toLocaleString("en-US")} unread
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => markAll.mutate()}
            disabled={!unreadCount || markAll.isPending}
            className="flex h-10 items-center gap-1.5 rounded-xl border border-white/10 px-3.5 text-[14px] font-semibold text-[#f4f4f6] transition-colors hover:bg-white/[0.06] disabled:opacity-40"
          >
            <CheckCheck className="size-4" /> Mark all read
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3 border-b border-white/[0.08] px-5 py-4">
          <SegmentedTabs
            tabs={FILTERS.map((f) => ({ id: f.value, label: f.label }))}
            value={level}
            onChange={setLevel}
          />
          <select
            aria-label="Date"
            value={range}
            onChange={(e) => setRange(e.target.value)}
            className={ctl}
          >
            {DATE_RANGES.map((d) => (
              <option key={d.id} value={d.id}>
                {d.label}
              </option>
            ))}
          </select>
          {range === "custom" && (
            <span className={cn("inline-flex items-center gap-2", t.foot)}>
              <input
                type="date"
                aria-label="From"
                value={fromDay}
                max={toDay || undefined}
                onChange={(e) => setFromDay(e.target.value)}
                className={ctl}
              />
              to
              <input
                type="date"
                aria-label="To"
                value={toDay}
                min={fromDay || undefined}
                onChange={(e) => setToDay(e.target.value)}
                className={ctl}
              />
            </span>
          )}
          <button
            type="button"
            aria-pressed={unreadOnly}
            onClick={() => setUnreadOnly((v) => !v)}
            className={cn(
              "h-10 rounded-xl border px-3.5 text-[14px] font-medium transition-colors",
              unreadOnly
                ? "border-white/25 bg-white/[0.08] text-[#f4f4f6]"
                : "border-white/10 text-[#c9c9d4] hover:text-[#f4f4f6]",
            )}
          >
            Unread only
          </button>
        </div>

        {query.isLoading ? (
          <div className="flex justify-center py-16">
            <div className="size-5 animate-spin rounded-full border-2 border-white/20 border-t-white" />
          </div>
        ) : query.isError ? (
          <p className="py-12 text-center text-[14px] text-red-300">
            Couldn&apos;t load notifications.
          </p>
        ) : items.length === 0 ? (
          <p className={cn("py-16 text-center", t.helper)}>
            No notifications here.
          </p>
        ) : (
          groups.map(([day, list]) => (
            <div key={day}>
              <p
                className={cn(
                  "border-b border-white/[0.05] px-5 pt-4 pb-2",
                  t.label,
                )}
              >
                {dayLabel(new Date(list[0].createdAt))}
              </p>
              <div className="divide-y divide-white/[0.05]">
                {list.map((n) => (
                  <NotificationItem
                    key={n.id}
                    notification={n}
                    onClick={() => open(n)}
                  />
                ))}
              </div>
            </div>
          ))
        )}

        {query.hasNextPage && (
          <div className="flex justify-center border-t border-white/[0.08] px-5 py-3.5">
            <button
              type="button"
              onClick={() => query.fetchNextPage()}
              disabled={query.isFetchingNextPage}
              className="h-10 rounded-xl border border-white/10 px-4 text-[14px] font-semibold text-[#f4f4f6] transition-colors hover:bg-white/[0.06] disabled:opacity-50"
            >
              {query.isFetchingNextPage ? "Loading…" : "See more"}
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
