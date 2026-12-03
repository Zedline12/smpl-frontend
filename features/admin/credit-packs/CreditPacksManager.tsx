"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Pencil, Plus, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { CreditPack, CreditPackInput, formatPackPrice } from "@/lib/types/credit-pack.type";
import {
  createCreditPack,
  deleteCreditPack,
  fetchAllCreditPacks,
  updateCreditPack,
} from "@/features/credit-packs/api";
import { type as adminType } from "@/features/admin/components/type";
import { AdminPage, PageHeader, Panel, StatGrid, StatTile } from "@/features/admin/components/kit";
import { cn } from "@/lib/utils";

const EMPTY: CreditPackInput = {
  name: "",
  description: "",
  credits: 500,
  priceAmount: 9.99,
  currency: "usd",
  stripePriceId: "",
  active: true,
  isMostPopular: false,
  sortOrder: 0,
};

const input =
  "w-full rounded-lg border border-white/10 bg-transparent px-3 py-2 text-sm text-white placeholder:text-[#9a9aa8] focus:border-white/30 focus:outline-none";

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-xs font-medium text-white/70">{label}</span>
      {children}
      {hint && <span className="text-[11px] text-[#9a9aa8]">{hint}</span>}
    </label>
  );
}

function PackDialog({
  pack,
  onClose,
  onSaved,
}: {
  pack: CreditPack | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState<CreditPackInput>(pack ? { ...pack } : EMPTY);
  const [saving, setSaving] = useState(false);
  const set = <K extends keyof CreditPackInput>(key: K, value: CreditPackInput[K]) =>
    setForm((f) => ({ ...f, [key]: value }));
  const valid =
    form.name.trim() && form.credits > 0 && form.priceAmount >= 0 && form.stripePriceId.trim().startsWith("price_");

  const save = async () => {
    setSaving(true);
    try {
      const data: CreditPackInput = {
        ...form,
        name: form.name.trim(),
        description: form.description.trim(),
        stripePriceId: form.stripePriceId.trim(),
        currency: form.currency.trim().toLowerCase() || "usd",
      };
      if (pack) await updateCreditPack(pack.id, data);
      else await createCreditPack(data);
      toast.success(pack ? "Pack saved" : "Pack created");
      onSaved();
      onClose();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && !saving && onClose()}>
      <DialogContent className="bg-card border-border w-[calc(100%-2rem)] max-w-lg rounded-2xl border">
        <DialogHeader>
          <DialogTitle>{pack ? `Edit ${pack.name}` : "New credit pack"}</DialogTitle>
          <DialogDescription>
            Users are charged the Stripe price; the price here is what the app shows. Credit changes apply to new
            purchases.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-3">
          <Field label="Name">
            <input className={input} value={form.name} onChange={(e) => set("name", e.target.value)} maxLength={60} />
          </Field>
          <Field label="Description">
            <textarea
              className={`${input} resize-none`}
              rows={3}
              value={form.description}
              onChange={(e) => set("description", e.target.value)}
              maxLength={500}
            />
          </Field>
          <div className="grid grid-cols-3 gap-3">
            <Field label="Credits">
              <input
                type="number"
                min={1}
                className={input}
                value={form.credits}
                onChange={(e) => set("credits", Number(e.target.value))}
              />
            </Field>
            <Field label="Price">
              <input
                type="number"
                min={0}
                step="0.01"
                className={input}
                value={form.priceAmount}
                onChange={(e) => set("priceAmount", Number(e.target.value))}
              />
            </Field>
            <Field label="Currency">
              <input className={input} value={form.currency} onChange={(e) => set("currency", e.target.value)} />
            </Field>
          </div>
          <Field label="Stripe price id" hint="A one-time price from your Stripe dashboard (price_…)">
            <input
              className={`${input} font-mono text-xs`}
              value={form.stripePriceId}
              onChange={(e) => set("stripePriceId", e.target.value)}
              placeholder="price_…"
            />
          </Field>
          <div className="grid grid-cols-3 items-end gap-3">
            <Field label="Order" hint="Lower shows first">
              <input
                type="number"
                className={input}
                value={form.sortOrder}
                onChange={(e) => set("sortOrder", Number(e.target.value))}
              />
            </Field>
            <label className="flex items-center gap-2 pb-2 text-sm text-white/80">
              <input type="checkbox" checked={form.active} onChange={(e) => set("active", e.target.checked)} />
              Buyable
            </label>
            <label className="flex items-center gap-2 pb-2 text-sm text-white/80">
              <input
                type="checkbox"
                checked={form.isMostPopular}
                onChange={(e) => set("isMostPopular", e.target.checked)}
              />
              Most popular
            </label>
          </div>
        </div>
        <div className="mt-2 flex justify-end gap-2">
          <button type="button" onClick={onClose} disabled={saving} className="rounded-lg border border-white/15 px-4 py-2 text-sm">
            Cancel
          </button>
          <button
            type="button"
            onClick={save}
            disabled={saving || !valid}
            className="flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-semibold text-black disabled:opacity-50"
          >
            {saving && <Loader2 className="size-4 animate-spin" />}
            {pack ? "Save" : "Create"}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/** Admin: one-time credit packs (sold to active subscribers). */
export function CreditPacksManager() {
  const queryClient = useQueryClient();
  const { data: packs, isLoading } = useQuery({ queryKey: ["credit-packs", "admin"], queryFn: fetchAllCreditPacks });
  const [editing, setEditing] = useState<CreditPack | null | "new">(null);
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["credit-packs"] });

  const remove = async (pack: CreditPack) => {
    if (!confirm(`Delete "${pack.name}"? Past purchases stay in billing history.`)) return;
    try {
      await deleteCreditPack(pack.id);
      toast.success("Pack deleted");
      refresh();
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const list = packs ?? [];
  const onSale = list.filter((p) => p.active);
  const perCredit = (p: CreditPack) => (p.credits > 0 ? p.priceAmount / p.credits : null);
  const best = onSale.filter((p) => perCredit(p) !== null).sort((a, b) => perCredit(a)! - perCredit(b)!)[0];
  const biggest = [...onSale].sort((a, b) => b.credits - a.credits)[0];
  const newPack = (
    <button
      type="button"
      onClick={() => setEditing("new")}
      className="flex h-10 items-center gap-1.5 rounded-xl bg-[#f4f4f6] px-4 text-[14px] font-semibold text-[#0b0b0e] hover:bg-white"
    >
      <Plus className="size-4" /> New pack
    </button>
  );

  return (
    <AdminPage>
      <PageHeader
        title="Credit Packs"
        subtitle="One-time top-ups for active subscribers. Pack credits don't reset at renewal."
        actions={newPack}
      />

      <StatGrid>
        <StatTile label="On sale" value={isLoading ? "…" : onSale.length} foot={`${list.length - onSale.length} hidden`} />
        <StatTile label="Packs in total" value={isLoading ? "…" : list.length} foot="buyable and hidden" />
        <StatTile label="Best value" value={best ? `$${perCredit(best)!.toFixed(4)}` : "—"} foot={best ? `per credit · ${best.name}` : "no pack on sale"} />
        <StatTile label="Biggest pack" value={biggest ? biggest.credits.toLocaleString("en-US") : "—"} foot={biggest ? `credits · ${formatPackPrice(biggest)}` : "no pack on sale"} />
      </StatGrid>

      {isLoading ? (
        <div className="h-40 animate-pulse rounded-2xl bg-white/[0.04]" />
      ) : !list.length ? (
        <Panel>
          <div className="flex flex-col items-center gap-3 px-5 py-10 text-center">
            <p className={adminType.sectionTitle}>No credit packs yet</p>
            <p className={cn("max-w-md", adminType.helper)}>
              Create a pack and subscribers who run out of credits can top up without changing plan. Each pack needs a Stripe price.
            </p>
            <div className="mt-2">{newPack}</div>
          </div>
        </Panel>
      ) : (
        <div className="grid items-start gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {list.map((pack) => (
            <Panel
              key={pack.id}
              title={pack.name}
              subtitle={pack.description || undefined}
              action={
                <div className="flex shrink-0 items-center gap-1.5">
                  {pack.isMostPopular && (
                    <span className={cn(adminType.pill, "bg-amber-500/15 text-amber-300")}>
                      <Star className="mr-1 size-3 fill-amber-300" /> Popular
                    </span>
                  )}
                  <span className={cn(adminType.pill, pack.active ? "bg-emerald-500/15 text-emerald-300" : "bg-white/[0.06] text-[#c9c9d4]")}>
                    {pack.active ? "Buyable" : "Hidden"}
                  </span>
                </div>
              }
            >
              <p className={adminType.label}>Credits</p>
              <p className={cn("mt-2", adminType.stat)}>{pack.credits.toLocaleString("en-US")}</p>
              <p className={cn("mt-1", adminType.foot)}>
                {formatPackPrice(pack)}
                {perCredit(pack) !== null && <> · ${perCredit(pack)!.toFixed(4)} per credit</>} · order {pack.sortOrder}
              </p>
              <p className="mt-3 truncate font-mono text-[11px] text-[#9a9aa8]" title={pack.stripePriceId}>
                {pack.stripePriceId}
              </p>
              <div className="mt-4 flex gap-2">
                <button
                  type="button"
                  onClick={() => setEditing(pack)}
                  className="flex h-9 items-center gap-1.5 rounded-xl border border-white/10 px-3 text-[13px] font-semibold text-[#f4f4f6] hover:bg-white/[0.06]"
                >
                  <Pencil className="size-3.5" /> Edit
                </button>
                <button
                  type="button"
                  onClick={() => remove(pack)}
                  className="flex h-9 items-center gap-1.5 rounded-xl border border-white/10 px-3 text-[13px] font-semibold text-red-300 hover:bg-red-500/10"
                >
                  <Trash2 className="size-3.5" /> Delete
                </button>
              </div>
            </Panel>
          ))}
        </div>
      )}

      {editing && (
        <PackDialog pack={editing === "new" ? null : editing} onClose={() => setEditing(null)} onSaved={refresh} />
      )}
    </AdminPage>
  );
}
