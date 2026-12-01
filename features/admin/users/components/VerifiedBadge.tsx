import { cn } from "@/lib/utils";

const PROVIDERS: Record<string, string> = { google: "Google", microsoft: "Microsoft" };

/** How the account's email was proven: Google, a code ("Verified"), or not at all. */
export function VerifiedBadge({ verified, provider }: { verified?: boolean; provider?: string | null }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
        verified
          ? "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300"
          : "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300",
      )}
    >
      {verified ? (PROVIDERS[provider ?? ""] ?? "Verified") : "Unverified"}
    </span>
  );
}
