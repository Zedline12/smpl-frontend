"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQuery } from "@tanstack/react-query";
import { AlertTriangle, ArrowUpRight, CalendarClock, Coins, Crown, Loader2, Tag } from "lucide-react";
import { toast } from "sonner";
import { useCurrentUser } from "@/features/auth/hooks/use-current-user";
import { useCreditsAllowance } from "@/features/subscribe/hooks/use-credits-allowance";
import { SubscriptionPlan } from "@/lib/types/subscription-plan.type";
import { isFreePlan, UserPlanSummary, NO_PLAN_LABEL } from "@/lib/subscription";
import { CancelSubscriptionDialog } from "./CancelSubscriptionDialog";
import {
  fetchRefundEligibility,
  REFUND_ELIGIBILITY_KEY,
  RefundCancelDialog,
  RefundEligibility,
} from "./RefundCancelDialog";
import { SettingsPanel, SettingsTile } from "../../_components/SettingsUi";

async function fetchSubscriptionPlans(): Promise<SubscriptionPlan[]> {
  const res = await fetch("/api/subscription-plans");
  const json = await res.json();
  return Array.isArray(json?.data) ? json.data : [];
}

function formatPrice(plan?: Pick<UserPlanSummary, "priceAmount" | "billingPeriod"> | SubscriptionPlan): string | null {
  if (!plan || typeof plan.priceAmount !== "number") return null;
  const period = plan.billingPeriod === "YEARLY" ? "year" : "month";
  return `$${plan.priceAmount} / ${period}`;
}

const formatDate = (value?: string | null) =>
  value ? new Date(value).toLocaleDateString("en-US", { dateStyle: "long", timeZone: "UTC" }) : null;

/** "SUMMER25 · 25% off until March 3, 2027" for the coupon lowering the price now. */
function discountLabel(discount: UserPlanSummary["discount"], currency = "usd"): string | null {
  if (!discount) return null;
  const off =
    discount.percentOff != null
      ? `${discount.percentOff}% off`
      : `${new Intl.NumberFormat("en-US", { style: "currency", currency: currency.toUpperCase() }).format(
          (discount.amountOff ?? 0) / 100,
        )} off`;
  const until = discount.end ? ` until ${formatDate(discount.end)}` : discount.duration === "forever" ? " forever" : "";
  return `${discount.code ? `${discount.code} · ` : ""}${off}${until}`;
}

function usePlan() {
  const { user } = useCurrentUser();
  // Shares the query key with useCreditsAllowance, so this is cache-only.
  const { data: plans } = useQuery({
    queryKey: ["subscription-plans"],
    queryFn: fetchSubscriptionPlans,
    staleTime: 5 * 60_000,
    enabled: !!user,
  });
  const subscription = user?.subscription as UserPlanSummary | undefined;
  const planName: string = subscription?.name ?? NO_PLAN_LABEL;
  const subscriptionId: string | undefined = subscription?.id;
  return {
    user,
    planName,
    subscriptionId,
    isFreePlan: isFreePlan(user),
    isCanceling: !!subscription?.cancelAtPeriodEnd,
    isPastDue: subscription?.status === "past_due",
    periodEnd: subscription?.currentPeriodEnd ?? null,
    // What they pay (the summary), not today's list price; hidden plans aren't in the list.
    price: formatPrice(subscription) ?? formatPrice(plans?.find((plan) => plan.id === subscriptionId)),
    discount: discountLabel(subscription?.discount ?? null, subscription?.currency),
  };
}

/** Undoes a scheduled cancellation. */
function ResumeButton() {
  const router = useRouter();
  const resume = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/user-subscriptions/resume", { method: "POST" });
      const json = await res.json().catch(() => null);
      if (!res.ok) throw new Error(json?.error ?? "Could not keep your plan");
      return json;
    },
    onSuccess: () => {
      toast.success("Your plan will keep renewing.");
      router.refresh();
    },
    onError: (error: Error) => toast.error(error.message),
  });
  return (
    <button
      type="button"
      onClick={() => resume.mutate()}
      disabled={resume.isPending}
      className="flex shrink-0 items-center gap-2 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-black transition-opacity hover:opacity-90 disabled:opacity-60"
    >
      {resume.isPending && <Loader2 className="size-3.5 animate-spin" />}
      Keep my plan
    </button>
  );
}

/** Card 1: the current plan, its renewal state and the upgrade button. */
export function PlanCard() {
  const { user, planName, isFreePlan: onFree, price, discount, isCanceling, isPastDue, periodEnd } = usePlan();
  if (!user) return null;
  const endDate = formatDate(periodEnd);

  return (
    <SettingsPanel icon={Crown} title="Plan">
      <SettingsTile className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xl font-bold text-white capitalize">{planName}</p>
          {price && <p className="mt-0.5 text-sm text-white/45">{price}</p>}
          {!onFree && discount && (
            <p className="mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-emerald-400/10 px-2.5 py-0.5 text-xs font-medium text-emerald-300">
              <Tag className="size-3" />
              {discount}
            </p>
          )}
          {!onFree && endDate && !isCanceling && !isPastDue && (
            <p className="mt-0.5 text-xs text-white/40">Renews on {endDate}</p>
          )}
        </div>
        <Link
          href="/pricing"
          className="flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90"
        >
          {onFree ? "Upgrade plan" : "Change plan"}
          <ArrowUpRight className="size-4" />
        </Link>
      </SettingsTile>

      {isCanceling && (
        <SettingsTile className="mt-2 flex flex-wrap items-center justify-between gap-3 border-amber-400/20 bg-amber-400/[0.06]">
          <p className="flex items-center gap-2 text-sm text-amber-200">
            <CalendarClock className="size-4 shrink-0" />
            {endDate
              ? `Your plan ends on ${endDate}. After that you won't have a plan.`
              : "Your plan ends at the end of this period."}
          </p>
          <ResumeButton />
        </SettingsTile>
      )}

      {isPastDue && (
        <SettingsTile className="mt-2 flex flex-wrap items-center justify-between gap-3 border-red-400/20 bg-red-500/[0.06]">
          <p className="flex items-center gap-2 text-sm text-red-200">
            <AlertTriangle className="size-4 shrink-0" />
            Your last payment failed. Update your card to keep {planName}.
          </p>
          <ManageBillingButton label="Update card" />
        </SettingsTile>
      )}
    </SettingsPanel>
  );
}

/** Card 2: how much of the monthly credits is left. */
export function MonthlyCreditsCard() {
  const { user } = useCurrentUser();
  const { remaining, packCredits, allowance, used, usedPercentage, hasAllowance } =
    useCreditsAllowance(user);
  if (!user) return null;

  return (
    <SettingsPanel icon={Coins} title="Monthly credits">
      {packCredits > 0 && (
        <p className="mb-2 text-xs text-amber-300/90">
          + {packCredits.toLocaleString("en-US")} credits from credit packs (they don&apos;t reset at renewal)
        </p>
      )}
      <SettingsTile>
        {hasAllowance ? (
          <>
            <div className="mb-2.5 flex items-end justify-between gap-3">
              <p className="text-xl font-bold text-white tabular-nums">
                {remaining.toLocaleString("en-US")}
                <span className="ml-1.5 text-sm font-normal text-white/45">credits left</span>
              </p>
              <span className="text-sm text-white/50 tabular-nums">
                {used.toLocaleString("en-US")} / {allowance.toLocaleString("en-US")} used
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.07]">
              <div
                className="h-full rounded-full transition-all duration-700"
                style={{
                  width: `${usedPercentage}%`,
                  background:
                    usedPercentage >= 90
                      ? "linear-gradient(90deg, #ef4444, #f97316)"
                      : "var(--color-primary)",
                }}
              />
            </div>
          </>
        ) : (
          <p className="text-xl font-bold text-white tabular-nums">
            {(user.creditsBalance ?? 0).toLocaleString("en-US")}
            <span className="ml-1.5 text-sm font-normal text-white/45">credits available</span>
          </p>
        )}
      </SettingsTile>
    </SettingsPanel>
  );
}

/** Opens the user's Stripe billing portal. */
export function ManageBillingButton({ label = "Manage" }: { label?: string } = {}) {
  const [loading, setLoading] = useState(false);

  const open = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/payments/billing-portal", { method: "POST" });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.url) throw new Error(json?.message ?? "Could not open billing");
      window.location.href = json.url;
    } catch (error) {
      toast.error((error as Error).message);
      setLoading(false);
    }
  };

  return (
    <button
      type="button"
      onClick={open}
      disabled={loading}
      className="flex shrink-0 items-center gap-2 rounded-lg border border-white/15 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-white/5 disabled:opacity-60"
    >
      {loading && <Loader2 className="size-3.5 animate-spin" />}
      {label}
    </button>
  );
}

/** Why there's no refund option (shown under the cancel card). */
function refundRule(e: RefundEligibility | null | undefined): string | null {
  if (!e || e.eligible) return null;
  const days = e.windowDays ?? 14;
  switch (e.reason) {
    case "credits_used":
      return `Full refunds are for payments with no credits used. You've used ${e.netCreditsUsed.toLocaleString("en-US")} credits since your last payment.`;
    case "window_passed":
      return `Full refunds are available within ${days} days of a payment when no credits were used.`;
    case "already_refunded":
    case "refund_in_progress":
      return "Your last payment was already refunded.";
    default:
      return null;
  }
}

/**
 * Cancel the paid plan. Within the refund window with no credits used, it also offers
 * "Cancel and get a full refund" (that one ends the plan now).
 */
export function CancelPlanCard() {
  const { user, planName, subscriptionId, isFreePlan: onFree, isCanceling, periodEnd } = usePlan();
  const onPaidPlan = !!user && !onFree && !!subscriptionId;
  const { data: eligibility } = useQuery({
    queryKey: REFUND_ELIGIBILITY_KEY,
    queryFn: fetchRefundEligibility,
    enabled: onPaidPlan,
    staleTime: 30_000,
  });
  if (!onPaidPlan) return null;
  const canRefund = !!eligibility?.eligible;
  // A scheduled cancellation can still be turned into a refund while it's eligible.
  if (isCanceling && !canRefund) return null;
  const rule = refundRule(eligibility);

  return (
    <div
      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-5"
      style={{ borderColor: "rgba(239,68,68,0.2)", background: "rgba(239,68,68,0.04)" }}
    >
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold" style={{ color: "rgba(239,68,68,0.9)" }}>
          Cancel subscription
        </p>
        <p className="mt-0.5 text-xs text-white/35">
          {canRefund
            ? `You haven't used any credits since your last payment, so you can get a full refund (until ${formatDate(eligibility!.deadline)}). Or cancel and keep your plan until the end of the paid period.`
            : "You keep your plan until the end of the paid period, then your credits stop renewing."}
        </p>
        {rule && <p className="mt-1 text-[11px] text-white/30">{rule}</p>}
      </div>
      <div className="flex flex-wrap gap-2">
        {canRefund && <RefundCancelDialog planName={planName} eligibility={eligibility!} />}
        {!isCanceling && <CancelSubscriptionDialog planName={planName} endsAt={periodEnd} />}
      </div>
    </div>
  );
}
