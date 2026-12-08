/** Labels for the daily Vercel "visit" event (read back in Admin › Visitors). Pure, for tests. */

export type VisitorLabel = "new" | "returning";
export type AudienceLabel = "guest" | "free_new" | "free_old" | "sub_new" | "sub_old";

/** An account this young counts as "new". */
export const NEW_ACCOUNT_DAYS = 30;

interface MinimalUser {
  createdAt?: string | Date | null;
  subscription?: { isFree?: boolean | null } | null;
}

export function audienceOf(user: MinimalUser | null | undefined, now = Date.now()): AudienceLabel {
  if (!user) return "guest";
  const paid = Boolean(user.subscription && !user.subscription.isFree);
  const created = user.createdAt ? new Date(user.createdAt).getTime() : NaN;
  const isNew = Number.isFinite(created) && now - created < NEW_ACCOUNT_DAYS * 24 * 3600_000;
  return `${paid ? "sub" : "free"}_${isNew ? "new" : "old"}`;
}

export const utcDay = (now = Date.now()) => new Date(now).toISOString().slice(0, 10);

export const STORAGE = { day: "smpl_visit_day", seen: "smpl_seen" } as const;

/**
 * What to send today, or null when this browser already sent its visit today.
 * Updates storage as a side effect (`store` is localStorage in the browser).
 */
export function nextVisit(
  store: Pick<Storage, "getItem" | "setItem">,
  user: MinimalUser | null | undefined,
  now = Date.now(),
): { visitor: VisitorLabel; audience: AudienceLabel } | null {
  const today = utcDay(now);
  if (store.getItem(STORAGE.day) === today) return null;
  const visitor: VisitorLabel = store.getItem(STORAGE.seen) ? "returning" : "new";
  store.setItem(STORAGE.day, today);
  if (visitor === "new") store.setItem(STORAGE.seen, today);
  return { visitor, audience: audienceOf(user, now) };
}
