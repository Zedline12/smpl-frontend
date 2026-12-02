"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Search, UserRound, Users } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { ADMIN_SECTIONS, SETTINGS_SECTIONS } from "./admin-nav";

interface Result {
  key: string;
  icon: LucideIcon;
  label: string;
  hint: string;
  href: string;
}

/** Every admin page, once (App Settings repeats Catalog). */
const PAGES = [...ADMIN_SECTIONS, ...SETTINGS_SECTIONS]
  .flatMap((s) => s.links.filter((l) => !l.ownerOrDev).map((l) => ({ ...l, group: s.label })))
  .filter((l, i, all) => all.findIndex((x) => x.href === l.href) === i);

const USER_ID = /^[0-9a-f]{24}$/i;

/** What a query can open: matching pages, then users. */
export function searchResults(query: string): Result[] {
  const q = query.trim();
  if (!q) return [];
  const words = q.toLowerCase().split(/\s+/);
  const pages: Result[] = PAGES.filter((p) => {
    const text = `${p.label} ${p.group}`.toLowerCase();
    return words.every((w) => text.includes(w));
  })
    .slice(0, 6)
    .map((p) => ({ key: p.href, icon: p.icon, label: p.label, hint: p.group, href: p.href }));
  const users: Result[] = USER_ID.test(q)
    ? [{ key: "user-id", icon: UserRound, label: `Open user ${q}`, hint: "User", href: `/admin/users/${q.toLowerCase()}` }]
    : [];
  users.push({
    key: "users",
    icon: Users,
    label: `Find users matching “${q}”`,
    hint: "By email",
    href: `/admin/users?search=${encodeURIComponent(q)}`,
  });
  return [...pages, ...users];
}

/** The navbar search: jump to an admin page, or find users. Ctrl/⌘ K focuses it. */
export function AdminSearch() {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const results = useMemo(() => searchResults(query), [query]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        input.current?.focus();
        input.current?.select();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const go = (r: Result | undefined) => {
    if (!r) return;
    router.push(r.href);
    setOpen(false);
    setQuery("");
    input.current?.blur();
  };

  return (
    <div className="relative hidden md:block">
      <Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-[#9a9aa8]" />
      <input
        ref={input}
        type="search"
        value={query}
        role="combobox"
        aria-expanded={open && results.length > 0}
        aria-controls="admin-search-results"
        aria-label="Search pages and users"
        placeholder="Search pages and users…"
        onChange={(e) => {
          setQuery(e.target.value);
          setActive(0);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        // Leave time for a click on a result.
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            setActive((i) => Math.min(i + 1, results.length - 1));
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            setActive((i) => Math.max(i - 1, 0));
          } else if (e.key === "Enter") {
            e.preventDefault();
            go(results[active]);
          } else if (e.key === "Escape") {
            setOpen(false);
            input.current?.blur();
          }
        }}
        className="w-64 rounded-[10px] border border-white/[0.09] bg-white/[0.05] py-1.5 pr-12 pl-9 text-[13px] text-[#f4f4f6] transition-colors placeholder:text-[#9a9aa8] focus:border-[#6b41ff]/60 focus:bg-[#6b41ff]/[0.06] focus:outline-none [&::-webkit-search-cancel-button]:hidden"
      />
      <kbd className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 rounded border border-white/10 px-1.5 text-[11px] font-medium text-[#9a9aa8]">
        Ctrl K
      </kbd>
      {open && results.length > 0 && (
        <ul
          id="admin-search-results"
          role="listbox"
          className="absolute top-full right-0 z-[60] mt-2 w-80 overflow-hidden rounded-xl border border-white/10 bg-[#131318] p-1 shadow-2xl"
        >
          {results.map((r, i) => {
            const Icon = r.icon;
            return (
              <li key={r.key} role="option" aria-selected={i === active}>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onMouseEnter={() => setActive(i)}
                  onClick={() => go(r)}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left",
                    i === active ? "bg-white/[0.07]" : "hover:bg-white/[0.04]",
                  )}
                >
                  <Icon className="size-4 shrink-0 text-[#9a9aa8]" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-medium text-[#f4f4f6]">{r.label}</span>
                    <span className="block text-[12px] text-[#9a9aa8]">{r.hint}</span>
                  </span>
                  {i === active && <ArrowRight className="size-3.5 shrink-0 text-[#9a9aa8]" />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
