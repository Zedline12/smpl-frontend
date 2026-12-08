"use client";

import { useState, useSyncExternalStore } from "react";
import { ShieldCheck } from "lucide-react";
import { SIGNED_IN_AS_COOKIE } from "@/lib/auth-tokens";

function readCookie(name: string): string | null {
  const hit = document.cookie.split("; ").find((c) => c.startsWith(`${name}=`));
  return hit ? decodeURIComponent(hit.slice(name.length + 1)) : null;
}

/** While an admin uses the site as a user (Admin › Users › Sign in as user): who, and the way back. */
export function SignedInAsBar() {
  // The cookie only changes with a full page load, so there's nothing to subscribe to.
  const value = useSyncExternalStore(
    () => () => {},
    () => readCookie(SIGNED_IN_AS_COOKIE),
    () => null,
  );
  const email = value ? value.split("|")[1] || "a user" : null;
  const [busy, setBusy] = useState(false);

  if (!email) return null;

  async function back() {
    setBusy(true);
    try {
      const res = await fetch("/api/auth/back-to-admin", { method: "POST" });
      const json = await res.json().catch(() => null);
      window.location.assign(json?.redirectTo ?? "/admin");
    } catch {
      setBusy(false);
    }
  }

  return (
    <div
      role="status"
      className="fixed bottom-4 left-1/2 z-[300] flex max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-3 rounded-full border border-violet-400/40 bg-[#1a1530]/95 py-1.5 pr-1.5 pl-4 text-[13px] text-white shadow-[0_12px_40px_rgba(0,0,0,0.55)] backdrop-blur"
    >
      <ShieldCheck
        className="size-4 shrink-0 text-violet-300"
        aria-hidden="true"
      />
      <span className="min-w-0 truncate">
        Admin · signed in as <span className="font-semibold">{email}</span>
      </span>
      <button
        type="button"
        onClick={back}
        disabled={busy}
        className="shrink-0 rounded-full bg-violet-500 px-3.5 py-1.5 font-semibold text-white transition-colors hover:bg-violet-400 disabled:opacity-60"
      >
        {busy ? "Switching…" : "Back to admin"}
      </button>
    </div>
  );
}
