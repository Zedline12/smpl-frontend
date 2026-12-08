"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { track } from "@vercel/analytics";
import { useAuth } from "@/providers/AuthProvider";
import { nextVisit } from "@/lib/analytics/visit-labels";
import { SIGNED_IN_AS_COOKIE } from "@/lib/auth-tokens";

type VaWindow = Window & {
  va?: (...params: unknown[]) => void;
  vaq?: unknown[][];
};

/**
 * `track()` only calls `window.va` if it already exists, and <Analytics/> (last in the root
 * layout) creates it in its own effect, which runs after ours. Without this the event was
 * dropped silently while the day was already marked as sent. Same queue the package makes:
 * the Vercel script sends what's queued once it loads.
 */
function ensureAnalyticsQueue() {
  const w = window as VaWindow;
  if (w.va) return;
  w.va = (...params: unknown[]) => {
    if (!w.vaq) w.vaq = [];
    w.vaq.push(params);
  };
}

/**
 * Who visits, for Admin › Visitors:
 * - once per browser per day, a Vercel "visit" event labelled first-time / returning and
 *   guest / free / subscriber (+ account age). Nothing personal is sent or stored: only
 *   a date and a "seen before" flag in this browser.
 * - for signed-in people, each page they open is added to their day in smpl's own records.
 * Never breaks a page: every step is best effort.
 */
export function VisitTracker() {
  const user = useAuth()?.user ?? null;
  const pathname = usePathname();
  const signedIn = Boolean(user);
  // An admin using the site as someone (Sign in as user) isn't that person visiting.
  const skip =
    !pathname ||
    pathname.startsWith("/admin") ||
    (typeof document !== "undefined" &&
      document.cookie.includes(`${SIGNED_IN_AS_COOKIE}=`));

  useEffect(() => {
    if (skip) return;
    try {
      ensureAnalyticsQueue();
      const visit = nextVisit(window.localStorage, user);
      if (visit) track("visit", visit);
    } catch {
      // Storage blocked (private mode) or analytics not loaded: skip.
    }
    // Once per page load is enough for the daily event; the user can't change within it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [skip]);

  useEffect(() => {
    if (skip || !signedIn) return;
    void fetch("/api/me/visit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ path: pathname }),
      keepalive: true,
    }).catch(() => {});
  }, [pathname, signedIn, skip]);

  return null;
}
