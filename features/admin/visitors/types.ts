/** GET /admin/analytics/visitors (backend VisitorsAnalyticsService). */
export const VISITOR_RANGES = ["24h", "7d", "30d", "90d", "12m"] as const;
export type VisitorRange = (typeof VISITOR_RANGES)[number];

export const isVisitorRange = (v: unknown): v is VisitorRange =>
  typeof v === "string" && (VISITOR_RANGES as readonly string[]).includes(v);

export interface Totals {
  visitors: number;
  pageviews: number;
}
export interface BreakdownRow {
  key: string;
  visitors: number;
  pageviews: number;
}
export type BreakdownKey = "pages" | "referrers" | "countries" | "devices" | "browsers" | "os";

export interface VisitorsReport {
  range: VisitorRange;
  since: string;
  until: string;
  granularity: "hour" | "day" | "week";
  totals: Totals | null;
  previous: Totals | null;
  today: Totals | null;
  yesterday: Totals | null;
  series: { t: string; visitors: number; pageviews: number }[];
  breakdowns: Partial<Record<BreakdownKey, BreakdownRow[]>>;
  /** Who the visitors are (the site's daily "visit" event); null before any came. Older backends omit it. */
  audience?: AudienceReport | null;
  errors: Record<string, string>;
  generatedAt: string;
}

/** What the page got: the report, or why there is none. */
export type VisitorsResult =
  | { kind: "ok"; report: VisitorsReport }
  | { kind: "not-connected"; message: string }
  | { kind: "error"; message: string };

export type AudienceStatus = "guest" | "free" | "subscriber";

/** From the daily "visit" event: one per browser per day, labelled by the site. */
export interface AudienceReport {
  total: number;
  visitor: { new: number; returning: number };
  status: Record<AudienceStatus, number>;
  /** Signed-in visits only: account under 30 days old, or older. */
  accountAge: { new: number; old: number };
  series: ({ t: string } & Record<AudienceStatus, number>)[];
  /** Exact, from smpl's own records: distinct signed-in people active in the range. */
  signedIn: { people: number; subscribers: number } | null;
}
