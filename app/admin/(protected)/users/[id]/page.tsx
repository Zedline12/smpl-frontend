import { VerifiedBadge } from "@/features/admin/users/components/VerifiedBadge";
import { fetchWithToken } from "@/lib/fetcher";
import { AdminUserDetail } from "@/features/admin/users/types/types";
import { MediaGrid } from "@/features/media/components/MediaGrid";
import { FailedStatCard } from "@/features/admin/users/components/FailedStatCard";
import { CreditsCard } from "@/features/admin/users/components/CreditsCard";
import { CreditLedgerCard } from "@/features/admin/users/components/CreditLedgerCard";
import { UserActivityCard } from "@/features/admin/users/components/UserActivityCard";
import { UserVisitsCard } from "@/features/admin/users/components/UserVisitsCard";
import { GenerationEconomicsCard } from "@/features/admin/users/components/GenerationEconomicsCard";
import UserActionsBar from "@/features/admin/users/components/UserActionsBar";
import {
  CreditsUsageCard,
  CreditsUsageData,
} from "@/features/admin/users/components/CreditsUsageCard";
import { BillingHistory } from "@/features/admin/users/components/BillingHistory";
import { AdminUserBilling } from "@/features/admin/users/types/billing";
import { cn } from "@/lib/utils";
import { notFound } from "next/navigation";
import { type as adminType } from "@/features/admin/components/type";

const STATUS_STYLES: Record<string, string> = {
  active: "bg-green-900/40 text-green-300 border border-green-700/40",
  trialing: "bg-sky-900/40 text-sky-300 border border-sky-700/40",
  past_due: "bg-yellow-900/40 text-yellow-300 border border-yellow-700/40",
  canceling: "bg-amber-900/40 text-amber-300 border border-amber-700/40",
  canceled: "bg-red-900/40 text-red-300 border border-red-700/40",
};

/** Plan prices are stored in dollars (e.g. 19), not cents. */
function formatPrice(dollars: number | null): string {
  if (!dollars) return "—";
  return `$${dollars % 1 === 0 ? dollars.toFixed(0) : dollars.toFixed(2)}`;
}

async function getUserBilling(userId: string): Promise<AdminUserBilling | null> {
  try {
    const res = await fetchWithToken(`/admin/billing/users/${userId}`);
    if (!res.ok) return null;
    const json = await res.json();
    return json?.data ?? json ?? null;
  } catch {
    return null;
  }
}

const SUSPENSION_SOURCE: Record<string, string> = {
  dispute: "Payment disputed",
  early_fraud_warning: "Stripe fraud warning",
  admin: "Suspended by an admin",
};

interface SuspensionFields {
  isSuspended?: boolean;
  suspendedAt?: string | null;
  suspensionReason?: string | null;
  suspensionSource?: string | null;
  suspensionRef?: string | null;
}

/** Why the account is suspended, with a link to the dispute or the fraud-warning refund. */
function SuspensionBanner({ user }: { user: SuspensionFields }) {
  if (!user.isSuspended || !user.suspensionSource) return null;
  const link =
    user.suspensionSource === "dispute" && user.suspensionRef
      ? { href: `/admin/billing/disputes?q=${encodeURIComponent(user.suspensionRef)}&status=`, label: "Open the dispute" }
      : user.suspensionSource === "early_fraud_warning" && user.suspensionRef
        ? { href: `/admin/billing/refunds?id=${encodeURIComponent(user.suspensionRef)}`, label: "Open the refund" }
        : null;
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-500/30 bg-red-500/[0.07] px-4 py-3 text-sm">
      <p className="text-red-200">
        <span className="font-semibold">{SUSPENSION_SOURCE[user.suspensionSource] ?? "Suspended"}</span>
        {user.suspendedAt ? ` · ${new Date(user.suspendedAt).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })}` : ""}
        {user.suspensionReason ? ` · ${user.suspensionReason}` : ""}
      </p>
      {link && (
        <a href={link.href} className="text-[13px] font-medium text-red-100 underline-offset-2 hover:underline">
          {link.label} →
        </a>
      )}
    </div>
  );
}

function formatName(u: AdminUserDetail): string {
  const name = [u.firstName, u.lastName].filter(Boolean).join(" ");
  return name || u.email;
}

const STAT_CARDS = [
  {
    key: "totalGenerations" as const,
    label: "Total Generations",
    color: "text-foreground",
    bg: "bg-neutral-800/50",
    icon: (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        className="w-5 h-5"
      >
        <path
          d="M12 3v4M12 17v4M4.22 4.22l2.83 2.83M16.95 16.95l2.83 2.83M3 12h4M17 12h4M4.22 19.78l2.83-2.83M16.95 7.05l2.83-2.83"
          strokeLinecap="round"
        />
      </svg>
    ),
  },
  {
    key: "successJobs" as const,
    label: "Successful",
    color: "text-green-400",
    bg: "bg-green-900/20",
    icon: (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        className="w-5 h-5"
      >
        <path
          d="M20 6L9 17l-5-5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
  {
    key: "processingJobs" as const,
    label: "Processing",
    color: "text-yellow-400",
    bg: "bg-yellow-900/20",
    icon: (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        className="w-5 h-5"
      >
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 3" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    key: "failureJobs" as const,
    label: "Failed",
    color: "text-red-400",
    bg: "bg-red-900/20",
    icon: (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        className="w-5 h-5"
      >
        <path d="M18 6L6 18M6 6l12 12" strokeLinecap="round" />
      </svg>
    ),
  },
];

async function getAdminCreditsUsage(
  userId: string,
): Promise<CreditsUsageData | null> {
  try {
    const res = await fetchWithToken(`/admin/users/${userId}/credits-usage`);
    const json = await res.json();
    return json?.data ?? null;
  } catch {
    return null;
  }
}

export default async function UserDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const [res, creditsUsage, billing] = await Promise.all([
    fetchWithToken(`/admin/users/${id}`),
    getAdminCreditsUsage(id),
    getUserBilling(id),
  ]);
  if (!res.ok) notFound();
  const json = await res.json();
  const user: AdminUserDetail & { stats: Record<string, number> } & {providerCustomerId:string} = json.data;
  const status = user.subscriptionStatus;
  const hasPaidPlan = !!status && ["active", "trialing", "past_due", "canceling"].includes(status);
  const statusStyle = status
    ? (STATUS_STYLES[status] ??
      "bg-neutral-800 text-neutral-400 border border-neutral-700")
    : "bg-neutral-800 text-neutral-400 border border-neutral-700";

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-6">
        <div className="space-y-2">
          <h1 className={adminType.pageTitle}>
            {formatName(user)}
          </h1>
          <p className="mt-1 max-w-3xl text-[13px] leading-[1.5] text-[#9a9aa8]">{user.email}</p>
          <div className="flex items-center gap-2 flex-wrap">
            <span
              className={cn(
                "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium capitalize",
                statusStyle,
              )}
            >
              {status ?? "No subscription"}
            </span>
            <VerifiedBadge verified={user.emailVerified} provider={user.provider} />
            {user.emailVerifiedAt && user.provider !== "google" && (
              <span className="text-xs text-muted-foreground">
                email verified {new Date(user.emailVerifiedAt).toLocaleDateString("en-US", { dateStyle: "medium" })}
              </span>
            )}
            {user.subscriptionPlanName && (
              <span className="text-sm text-muted-foreground">
                {user.subscriptionPlanName} ·{" "}
                {formatPrice(user.subscriptionPlanPriceAmount)}
              </span>
            )}
            {user.providerCustomerId && (
              <a
                href={`https://dashboard.stripe.com/customers/${user.providerCustomerId}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#635bff]/15 text-[#a3a0ff] border border-[#635bff]/30 hover:bg-[#635bff]/25 transition-colors"
              >
                View in Stripe
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-3 h-3">
                  <path d="M7 17 17 7M7 7h10v10" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </a>
            )}
          </div>
        </div>

        <CreditsCard userId={user.id} initialBalance={user.creditsBalance} />
      </div>

      {/* Security + action buttons */}
      <UserActionsBar
        userId={user.id}
        isSuspended={!!(user as any).isSuspended}
        hasSubscription={hasPaidPlan}
        isCanceling={status === "canceling"}
        subscriptionPlanName={user.subscriptionPlanName}
        subscriptionPlanPriceAmount={user.subscriptionPlanPriceAmount}
        clientIp={(user as any).clientIp}
        country={(user as any).country}
        countryCode={(user as any).countryCode}
        city={(user as any).city}
        isVpn={(user as any).isVpn}
        isProxy={(user as any).isProxy}
        isDataCenter={(user as any).isDataCenter}
        isThreat={(user as any).isThreat}
      />

      <SuspensionBanner user={user as AdminUserDetail & SuspensionFields} />

      {/* Stat cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {STAT_CARDS.map(({ key, label, color, bg, icon }) =>
          key === "failureJobs" ? (
            <FailedStatCard
              key={key}
              count={user.stats[key]}
              failedGenerations={user.failedGenerations ?? []}
            />
          ) : (
            <div
              key={key}
              className={cn(
                "rounded-xl border border-white/10 px-5 py-4 flex items-center gap-4",
                bg,
              )}
            >
              <span className={color}>{icon}</span>
              <div>
                <p className={cn("text-2xl font-bold tabular-nums", color)}>
                  {user.stats[key].toLocaleString()}
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">{label}</p>
              </div>
            </div>
          ),
        )}
      </div>

      <BillingHistory userId={user.id} billing={billing} />

      {/* Invoices */}
      <section className="space-y-4">
        <h2 className="text-base font-semibold">Invoices</h2>
        {user.invoices.length === 0 ? (
          <div
            className="rounded-xl border px-6 py-10 text-center"
            style={{
              borderColor: "rgba(255,255,255,0.07)",
              background: "oklch(0.13 0 0)",
            }}
          >
            <p className="text-sm" style={{ color: "rgba(255,255,255,0.35)" }}>
              No invoices yet.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {user.invoices.map((invoice) => (
              <div
                key={invoice.invoiceId}
                className="flex items-center justify-between rounded-xl border px-5 py-4"
                style={{
                  borderColor: "rgba(255,255,255,0.07)",
                  background: "oklch(0.13 0 0)",
                }}
              >
                <div className="flex flex-col gap-1 min-w-0">
                  <span
                    className="text-sm font-medium truncate"
                    style={{ color: "rgba(255,255,255,0.85)" }}
                  >
                    {invoice.subscriptionName} — {invoice.month}
                  </span>
                  <span
                    className="text-xs"
                    style={{ color: "rgba(255,255,255,0.35)" }}
                  >
                    {invoice.date}
                  </span>
                </div>
                <div className="flex items-center gap-3 flex-shrink-0 ml-4">
                  <span
                    className="text-sm font-semibold tabular-nums"
                    style={{ color: "rgba(255,255,255,0.9)" }}
                  >
                    {invoice.amount}
                  </span>
                  <a
                    href={`/api/invoices/${invoice.invoiceId}/download`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center w-8 h-8 rounded-lg border transition-all duration-150 hover:bg-white/10 hover:border-white/20"
                    style={{
                      borderColor: "rgba(255,255,255,0.1)",
                      color: "rgba(255,255,255,0.5)",
                    }}
                    title="Download invoice"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      className="w-4 h-4"
                    >
                      <path
                        d="M12 3v13M7 11l5 5 5-5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <path d="M5 21h14" strokeLinecap="round" />
                    </svg>
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Credits Usage */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold">Credits Usage</h2>
          <a
            href={`/api/admin/users/${id}/usage-report`}
            download
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-semibold text-white bg-green-600 hover:bg-green-500 transition-colors"
          >
            <svg
              viewBox="0 0 24 24"
              fill="currentColor"
              className="w-4 h-4 flex-shrink-0"
            >
              <path
                d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6Z"
                opacity=".2"
              />
              <path
                d="M14 2v6h6M8 13h2.5M13.5 13H16M8 16.5h2.5M13.5 16.5H16M8 10h8"
                stroke="white"
                strokeWidth="1.5"
                strokeLinecap="round"
                fill="none"
              />
            </svg>
            Download Report
          </a>
        </div>
        {creditsUsage ? (
          <CreditsUsageCard data={creditsUsage} />
        ) : (
          <p className="text-sm" style={{ color: "rgba(255,255,255,0.4)" }}>
            Failed to load credits usage.
          </p>
        )}
      </section>

      <CreditLedgerCard userId={user.id} />

      <UserVisitsCard userId={user.id} />

      <UserActivityCard userId={user.id} />

      <GenerationEconomicsCard userId={user.id} />

      {/* Media */}
      <section className="space-y-4">
        <h2 className="text-base font-semibold">Media</h2>
        <MediaGrid
          media={user.media}
          layout="grid"
          imagesWidth={200}
          aspectRatio="16:9"
        />
      </section>
    </div>
  );
}
