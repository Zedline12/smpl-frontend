/**
 * The admin type system: one family (Inter, set on `.admin-ui`), hierarchy from size, then
 * weight, then colour. Three text colours: primary #f4f4f6, body #c9c9d4, muted #9a9aa8
 * (uppercase labels #8a8a99). Only the hero number and page titles are 700; nothing is
 * under 11px.
 */
export const TEXT = {
  primary: "text-[#f4f4f6]",
  body: "text-[#c9c9d4]",
  muted: "text-[#9a9aa8]",
} as const;

export const type = {
  /** The one number people read first (Net profit). */
  hero: "text-[44px] sm:text-[64px] leading-none font-[700] tracking-[-0.03em] text-[#f4f4f6] tabular-nums",
  pageTitle: "text-[32px] leading-[1.15] font-[700] tracking-[-0.02em] text-[#f4f4f6]",
  /** A heading inside a page or tab (never 700). */
  sectionTitle: "text-[20px] leading-tight font-semibold tracking-[-0.01em] text-[#f4f4f6]",
  /** Secondary stat values. */
  stat: "text-[22px] leading-tight font-semibold text-[#f4f4f6] tabular-nums",
  cardTitle: "text-[16px] leading-snug font-semibold text-[#f4f4f6]",
  body: "text-[13px] leading-[1.4] font-medium text-[#c9c9d4]",
  bodyLg: "text-[14px] leading-[1.4] font-medium text-[#c9c9d4]",
  /** The amount at the end of a row. */
  rowValue: "text-[13px] font-semibold text-[#f4f4f6] tabular-nums",
  helper: "text-[13px] leading-[1.5] font-normal text-[#9a9aa8]",
  foot: "text-[12px] leading-[1.5] font-normal text-[#9a9aa8]",
  label: "text-[11px] font-semibold tracking-[0.08em] uppercase text-[#8a8a99]",
  pill: "inline-flex items-center rounded-full px-2.5 py-0.5 text-[12px] font-semibold tabular-nums",
} as const;
