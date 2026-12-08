export const UPGRADE_CURRENCIES = ["USD", "EUR", "GBP"] as const;
export type UpgradeCurrency = (typeof UPGRADE_CURRENCIES)[number];

/** Same limits as the backend (modules/upgrades/upgrade.limits.ts). */
export const UPGRADE_LIMITS = {
  maxNameLength: 100,
  maxSummaryLength: 600,
  maxPrice: 1_000_000,
  maxSlides: 30,
  maxSlideTitleLength: 140,
  maxSlideBodyLength: 1_200,
  maxBullets: 10,
  maxBulletLength: 240,
} as const;

export interface UpgradeSlide {
  title: string;
  body: string;
  bullets: string[];
  imageUrl: string;
}

export interface Upgrade {
  id: string;
  name: string;
  summary: string;
  price: number;
  currency: UpgradeCurrency;
  position: number;
  slides: UpgradeSlide[];
  createdAt: string | null;
  updatedAt: string | null;
}

export type UpgradeInput = Pick<Upgrade, "name" | "summary" | "price" | "currency" | "slides">;

export const blankSlide = (): UpgradeSlide => ({ title: "", body: "", bullets: [], imageUrl: "" });

export const blankUpgrade = (): UpgradeInput => ({
  name: "",
  summary: "",
  price: 0,
  currency: "USD",
  slides: [{ ...blankSlide(), title: "What it does" }],
});

export function formatPrice(price: number, currency: UpgradeCurrency): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: Number.isInteger(price) ? 0 : 2,
  }).format(price);
}
