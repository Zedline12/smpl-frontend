"use client";

import { Analytics, type BeforeSendEvent } from "@vercel/analytics/next";

/** Admin pages aren't visitors: drop them so they don't inflate Admin › Visitors. */
function skipAdmin(event: BeforeSendEvent): BeforeSendEvent | null {
  try {
    if (new URL(event.url).pathname.startsWith("/admin")) return null;
  } catch {
    // Not a URL we can read: send it as it is.
  }
  return event;
}

/** Vercel Web Analytics (cookieless page views). Read back in Admin › Visitors. */
export function VercelAnalytics() {
  return <Analytics beforeSend={skipAdmin} />;
}
