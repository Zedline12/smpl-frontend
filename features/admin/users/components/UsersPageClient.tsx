"use client";

import { useState, useCallback, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Map, Search, X } from "lucide-react";
import { SubscribedUser } from "@/features/admin/users/types/types";
import { UsersTable } from "./UsersTable";
import dynamic from "next/dynamic";
import { cn } from "@/lib/utils";
import { cardClass } from "@/features/admin/components/data-viz/palette";
import { type as t } from "@/features/admin/components/type";
import { StatGrid } from "@/features/admin/components/kit";

const LocationHeatMap = dynamic(() => import("./LocationHeatMap"), { ssr: false });

type SortBy = "" | "date" | "subscriptionPlan";
type SubscriptionFilter = "paid" | "unpaid" | "lapsed" | "past_due" | "canceling" | "ever_paid";

/** Paying now / not paying, then billing-history filters. */
const FILTERS: { label: string; value: SubscriptionFilter }[] = [
  { label: "Paid", value: "paid" },
  { label: "Unpaid", value: "unpaid" },
  { label: "Lapsed", value: "lapsed" },
  { label: "Past due", value: "past_due" },
  { label: "Canceling", value: "canceling" },
  { label: "Ever paid", value: "ever_paid" },
];
const BILLING_FILTERS: SubscriptionFilter[] = ["lapsed", "past_due", "canceling", "ever_paid"];

const SORT_OPTIONS: { label: string; value: SortBy }[] = [
  { label: "Default", value: "" },
  { label: "Newest", value: "date" },
  { label: "Highest Plan", value: "subscriptionPlan" },
];

/** The status tiles on top: how many users each filter holds (one tiny request each). */
const COUNTS: { value: SubscriptionFilter; label: string; foot: string }[] = [
  { value: "paid", label: "Paying", foot: "active and trialing" },
  { value: "past_due", label: "Past due", foot: "card retries running" },
  { value: "canceling", label: "Canceling", foot: "ends at period end" },
  { value: "lapsed", label: "Lapsed", foot: "paid before, not now" },
];

async function countUsers(filter: SubscriptionFilter): Promise<number | null> {
  const params = new URLSearchParams({ isSubscribed: filter === "paid" ? "true" : "all", page: "1", limit: "1" });
  if (filter !== "paid") params.set("billing", filter);
  const res = await fetch(`/api/admin/users?${params}`);
  if (!res.ok) return null;
  const json = await res.json();
  const page = json.data ?? json;
  return typeof page?.totalCount === "number" ? page.totalCount : null;
}

function CountTile({ filter, label, foot, active, onPick }: { filter: SubscriptionFilter; label: string; foot: string; active: boolean; onPick: () => void }) {
  const { data, isLoading } = useQuery({ queryKey: ["admin-users-count", filter], queryFn: () => countUsers(filter), staleTime: 60_000 });
  return (
    <button
      type="button"
      onClick={onPick}
      aria-pressed={active}
      className={cn(cardClass, "min-w-0 px-5 py-4 text-left transition-colors hover:border-white/20", active && "border-white/25")}
    >
      <p className={cn("truncate", t.label)}>{label}</p>
      <p className={cn("mt-2 truncate", t.stat)}>{isLoading ? "…" : data === null || data === undefined ? "—" : data.toLocaleString("en-US")}</p>
      <p className={cn("mt-1", t.foot)}>{foot}</p>
    </button>
  );
}

interface PageResult {
  data: SubscribedUser[];
  totalCount: number;
  page: number;
  hasMore: boolean;
}

async function fetchUsers(
  sortBy: SortBy,
  subscriptionFilter: SubscriptionFilter,
  page: number,
  search: string,
): Promise<PageResult> {
  const isBillingFilter = BILLING_FILTERS.includes(subscriptionFilter);
  // A search looks through every user, whatever filter is picked.
  const params = new URLSearchParams({
    isSubscribed: search ? "all" : isBillingFilter ? "all" : subscriptionFilter === "paid" ? "true" : "false",
    page: String(page),
    limit: "10",
  });
  if (search) params.set("search", search);
  else if (isBillingFilter) params.set("billing", subscriptionFilter);
  if (sortBy) params.set("sortBy", sortBy);
  const res = await fetch(`/api/admin/users?${params.toString()}`);
  if (!res.ok) throw new Error("Failed to fetch users");
  const json = await res.json();
  return json.data ?? json;
}

export default function UsersPageClient() {
  const searchParams = useSearchParams();
  const [sortBy, setSortBy] = useState<SortBy>("");
  const [subscriptionFilter, setSubscriptionFilter] = useState<SubscriptionFilter>(() => {
    const fromUrl = searchParams.get("billing") as SubscriptionFilter | null;
    return fromUrl && FILTERS.some((f) => f.value === fromUrl) ? fromUrl : "paid";
  });
  const [page, setPage] = useState(1);
  const [accumulated, setAccumulated] = useState<SubscribedUser[]>([]);
  const [mapOpen, setMapOpen] = useState(false);
  // The navbar search opens this page with ?search=.
  const [searchInput, setSearchInput] = useState(() => searchParams.get("search") ?? "");
  const [search, setSearch] = useState(() => (searchParams.get("search") ?? "").trim());

  // Search 300 ms after typing stops, from the first page.
  useEffect(() => {
    const next = searchInput.trim();
    if (next === search) return;
    const t = setTimeout(() => {
      setSearch(next);
      setPage(1);
      setAccumulated([]);
    }, 300);
    return () => clearTimeout(t);
  }, [searchInput, search]);

  const { data, isLoading, isError, isFetching } = useQuery({
    queryKey: ["admin-users", sortBy, subscriptionFilter, page, search],
    queryFn: () => fetchUsers(sortBy, subscriptionFilter, page, search),
    placeholderData: (prev) => prev,
  });

  const displayedUsers = useCallback(() => {
    if (!data?.data) return accumulated;
    if (page === 1) return data.data;
    return accumulated;
  }, [data, page, accumulated]);

  const handleFilterChange = (newFilter: SubscriptionFilter) => {
    // Picking a filter leaves the search.
    setSearchInput("");
    setSearch("");
    setSubscriptionFilter(newFilter);
    setPage(1);
    setAccumulated([]);
  };

  const handleSortChange = (newSort: SortBy) => {
    setSortBy(newSort);
    setPage(1);
    setAccumulated([]);
  };

  const handleSeeMore = () => {
    const nextPage = page + 1;
    const currentData = data?.data ?? [];
    setAccumulated((prev) => (page === 1 ? currentData : [...prev, ...currentData]));
    setPage(nextPage);
  };

  const users = page === 1 ? (data?.data ?? []) : accumulated;
  const hasMore = data?.hasMore ?? false;

  return (
    <div className="flex flex-col gap-6">
      <StatGrid>
        {COUNTS.map((c) => (
          <CountTile
            key={c.value}
            filter={c.value}
            label={c.label}
            foot={c.foot}
            active={!search && subscriptionFilter === c.value}
            onPick={() => handleFilterChange(c.value)}
          />
        ))}
      </StatGrid>

      <section className={cn(cardClass, "min-w-0 overflow-hidden")}>
      <div className="flex flex-wrap items-center gap-3 border-b border-white/[0.08] px-5 py-4">
        {/* Search by email (searches every user, ignoring the filter) */}
        <div className="relative w-full flex-1 sm:min-w-[260px]">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search by email"
            aria-label="Search users by email"
            className="h-10 w-full rounded-xl border border-white/10 bg-white/[0.03] pr-8 pl-8 text-[14px] text-[#f4f4f6] placeholder:text-[#9a9aa8] focus:border-white/25 focus:outline-none [&::-webkit-search-cancel-button]:hidden"
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => setSearchInput("")}
              aria-label="Clear search"
              className="absolute top-1/2 right-2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Heat map button */}
        <button
          onClick={() => setMapOpen(true)}
          className="flex h-10 items-center gap-1.5 rounded-xl border border-white/10 px-3.5 text-[14px] font-medium text-[#c9c9d4] transition-colors hover:text-[#f4f4f6]"
        >
          <Map className="h-3.5 w-3.5" />
          Heat Map
        </button>

        {/* Subscription filter */}
        <div className="flex flex-wrap items-center gap-1 rounded-xl border border-white/[0.08] p-1">
          {FILTERS.map((f) => (
            <button
              key={f.value}
              onClick={() => handleFilterChange(f.value)}
              className={`rounded-lg px-3 py-1.5 text-[14px] font-medium transition-colors ${
                !search && subscriptionFilter === f.value
                  ? "bg-white/[0.08] text-[#f4f4f6]"
                  : "text-[#c9c9d4] hover:text-[#f4f4f6]"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* Sort filter */}
        <div className="flex items-center gap-3">
          <label className="text-[13px] text-[#9a9aa8]">Sort</label>
          <select
            value={sortBy}
            onChange={(e) => handleSortChange(e.target.value as SortBy)}
            className="h-10 rounded-xl border border-white/10 bg-[#131318] px-3 text-[14px] text-[#f4f4f6] focus:outline-none"
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

      </div>

      {isError && (
        <p className="px-5 pt-4 text-sm text-red-300">Failed to load users. Please try again.</p>
      )}

      <div className="overflow-x-auto">
        <UsersTable users={users} isLoading={isLoading} />
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-white/[0.08] px-5 py-3.5">
        <span className={t.foot}>
          {data?.totalCount !== undefined
            ? `Showing ${users.length.toLocaleString("en-US")} of ${data.totalCount.toLocaleString("en-US")} user${data.totalCount !== 1 ? "s" : ""}`
            : ""}
        </span>
        {hasMore && (
          <button
            onClick={handleSeeMore}
            disabled={isFetching}
            className="h-10 rounded-xl border border-white/10 px-4 text-[14px] font-semibold text-[#f4f4f6] transition-colors hover:bg-white/[0.06] disabled:opacity-50"
          >
            {isFetching ? "Loading…" : "See more"}
          </button>
        )}
      </div>
      </section>

      {mapOpen && (
        <LocationHeatMap
          isSubscribed={
            search ? undefined : subscriptionFilter === "paid" ? true : subscriptionFilter === "unpaid" ? false : undefined
          }
          onClose={() => setMapOpen(false)}
        />
      )}
    </div>
  );
}
