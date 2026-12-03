"use client";

import { useState } from "react";
import { Pencil } from "lucide-react";
import { cn } from "@/lib/utils";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { SubscriptionPlan } from "@/lib/types/subscription-plan.type";
import { Panel } from "@/features/admin/components/kit";
import { type as t } from "@/features/admin/components/type";
import { EditSubscriptionPlanForm } from "../forms/EditSubscriptionPlanForm";

/** What one credit costs on a plan (yearly: price ÷ 12 ÷ monthly credits). */
const perCredit = (p: SubscriptionPlan) =>
  p.creditsPerMonth > 0 ? (p.billingPeriod === "YEARLY" ? p.priceAmount / 12 : p.priceAmount) / p.creditsPerMonth : null;

const money = (n: number) => `$${n % 1 === 0 ? n.toLocaleString("en-US") : n.toFixed(2)}`;
const tierName = (p: SubscriptionPlan) => p.name.trim();

/** Subscription plans as cards: one per plan, its monthly and yearly prices side by side. */
export function PlansBoard({ plans }: { plans: SubscriptionPlan[] }) {
  const [editing, setEditing] = useState<SubscriptionPlan | null>(null);
  const paid = plans.filter((p) => p.priceAmount > 0);

  // One card per plan name, cheapest first.
  const groups = [...new Set(paid.map(tierName))]
    .map((name) => ({ name, monthly: paid.find((p) => tierName(p) === name && p.billingPeriod === "MONTHLY"), yearly: paid.find((p) => tierName(p) === name && p.billingPeriod === "YEARLY") }))
    .sort((a, b) => (a.monthly?.priceAmount ?? a.yearly?.priceAmount ?? 0) - (b.monthly?.priceAmount ?? b.yearly?.priceAmount ?? 0));

  // Credit prices are set against the visible plan with the cheapest credit.
  const cheapest = paid
    .filter((p) => p.active !== false && perCredit(p) !== null)
    .sort((a, b) => perCredit(a)! - perCredit(b)!)[0];

  return (
    <>
      <div className="grid items-start gap-4 lg:grid-cols-3">
        {groups.map((g) => {
          const credits = (g.monthly ?? g.yearly)?.creditsPerMonth ?? 0;
          const popular = [g.monthly, g.yearly].some((p) => p?.isMostPopular);
          return (
            <Panel
              key={g.name}
              title={g.name}
              subtitle={`${credits.toLocaleString("en-US")} credits a month`}
              action={popular ? <span className={cn(t.pill, "bg-violet-500/20 text-violet-200")}>Most popular</span> : undefined}
            >
              <div className="grid grid-cols-2 gap-3">
                {[g.monthly, g.yearly].map((p, i) =>
                  p ? (
                    <div key={p.id} className="flex flex-col rounded-xl border border-white/[0.08] px-4 py-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className={t.label}>{p.billingPeriod === "YEARLY" ? "Yearly" : "Monthly"}</span>
                        <span className={cn(t.pill, "text-[11px]", p.active === false ? "bg-amber-500/15 text-amber-300" : "bg-emerald-500/15 text-emerald-300")}>
                          {p.active === false ? "Hidden" : "Visible"}
                        </span>
                      </div>
                      <p className={cn("mt-2", t.stat)}>
                        {money(p.priceAmount)}
                        <span className="text-[13px] font-normal text-[#9a9aa8]"> / {p.billingPeriod === "YEARLY" ? "year" : "month"}</span>
                      </p>
                      <p className={cn("mt-1", t.foot)}>${perCredit(p)?.toFixed(4)} per credit</p>
                      <button
                        type="button"
                        onClick={() => setEditing(p)}
                        className="mt-3 flex h-9 w-fit items-center gap-1.5 rounded-xl border border-white/10 px-3 text-[13px] font-semibold text-[#f4f4f6] hover:bg-white/[0.06]"
                      >
                        <Pencil className="size-3.5" /> Edit
                      </button>
                    </div>
                  ) : (
                    <div key={i} className="flex items-center justify-center rounded-xl border border-dashed border-white/10 p-4 text-[12px] text-[#9a9aa8]">
                      No {i === 0 ? "monthly" : "yearly"} price
                    </div>
                  ),
                )}
              </div>
            </Panel>
          );
        })}
      </div>

      {cheapest && (
        <Panel title="Credit prices are set against" subtitle="The visible plan with the cheapest credit. After changing a price, reprice in Pricing Studio.">
          <p className={t.stat}>
            {tierName(cheapest)} · {cheapest.billingPeriod === "YEARLY" ? "yearly" : "monthly"}
          </p>
          <p className={cn("mt-1", t.foot)}>${perCredit(cheapest)?.toFixed(4)} per credit</p>
        </Panel>
      )}

      <Dialog open={!!editing} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="border-white/10 bg-[#131318] text-white sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>
              Edit {editing ? `${tierName(editing)} · ${editing.billingPeriod === "YEARLY" ? "yearly" : "monthly"}` : ""}
            </DialogTitle>
          </DialogHeader>
          {editing && <EditSubscriptionPlanForm plan={editing} onSuccess={() => setEditing(null)} />}
        </DialogContent>
      </Dialog>
    </>
  );
}
