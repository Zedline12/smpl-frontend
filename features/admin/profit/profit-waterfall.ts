/** What Stripe and generations took from a month's gross volume (dollars). */
export interface ProfitMonth {
  grossVolume: number;
  stripeFees: number;
  refunds: number;
  disputes: number;
  transfers: number;
  netVolume: number;
  totalGenerationsCost: number;
  netProfit: number;
}

export type WaterfallKind = "start" | "fee" | "loss" | "cost" | "subtotal" | "total";

export interface WaterfallRow {
  label: string;
  /** Signed: deductions are negative. */
  amount: number;
  kind: WaterfallKind;
}

const cents = (n: number) => Math.round(n * 100) / 100;

/**
 * From gross volume to net profit. Stripe's net also moves with items the report doesn't
 * break out (fee refunds, adjustments), shown as one "Other Stripe items" row only when
 * the named rows don't already add up. Deductions of $0 are left out.
 */
export function profitWaterfall(m: ProfitMonth): WaterfallRow[] {
  const deductions: WaterfallRow[] = [
    { label: "Stripe fees", amount: -m.stripeFees, kind: "fee" },
    { label: "Refunds", amount: -m.refunds, kind: "loss" },
    { label: "Disputes", amount: -m.disputes, kind: "loss" },
    { label: "Transfers", amount: -m.transfers, kind: "fee" },
  ];
  const named = m.grossVolume + deductions.reduce((n, r) => n + r.amount, 0);
  const other = cents(m.netVolume - named);
  if (other !== 0) deductions.push({ label: "Other Stripe items", amount: other, kind: "fee" });

  return [
    { label: "Gross volume", amount: m.grossVolume, kind: "start" },
    ...deductions.filter((r) => cents(r.amount) !== 0),
    { label: "Net revenue", amount: m.netVolume, kind: "subtotal" },
    ...(cents(m.totalGenerationsCost) !== 0
      ? [{ label: "Generation cost", amount: -m.totalGenerationsCost, kind: "cost" as const }]
      : []),
    { label: "Net profit", amount: m.netProfit, kind: "total" },
  ];
}

/** "2026-12" for a date (UTC), to tell the month in progress. */
export const yearMonthOf = (d: Date) => `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
