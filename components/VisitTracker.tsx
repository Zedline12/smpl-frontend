"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { track } from "@vercel/analytics";
import { useAuth } from "@/providers/AuthProvider";
import { nextVisit } from "@/lib/analytics/visit-labels";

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
  const skip = !pathname || pathname.startsWith("/admin");

  useEffect(() => {
    if (skip) return;
    try {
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
