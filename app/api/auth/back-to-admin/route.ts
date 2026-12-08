import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  ADMIN_REFRESH_COOKIE,
  ADMIN_TOKEN_COOKIE,
  AUTH_COOKIE_OPTIONS,
  REFRESH_COOKIE,
  SIGNED_IN_AS_COOKIE,
  TOKEN_COOKIE,
} from "@/lib/auth-tokens";

/** Ends "Sign in as user": puts the admin's own session back. Returns where to go. */
export async function POST() {
  const store = await cookies();
  const token = store.get(ADMIN_TOKEN_COOKIE)?.value;
  const refresh = store.get(ADMIN_REFRESH_COOKIE)?.value;
  const userId = store.get(SIGNED_IN_AS_COOKIE)?.value.split("|")[0];

  store.delete(ADMIN_TOKEN_COOKIE);
  store.delete(ADMIN_REFRESH_COOKIE);
  store.delete(SIGNED_IN_AS_COOKIE);
  if (!token || !refresh) {
    // Nothing to put back (the admin session expired): sign in to admin again.
    store.delete(TOKEN_COOKIE);
    store.delete(REFRESH_COOKIE);
    return NextResponse.json({ redirectTo: "/admin" });
  }
  store.set(TOKEN_COOKIE, token, AUTH_COOKIE_OPTIONS);
  store.set(REFRESH_COOKIE, refresh, AUTH_COOKIE_OPTIONS);
  return NextResponse.json({
    redirectTo:
      userId && /^[a-f0-9]{24}$/i.test(userId)
        ? `/admin/users/${userId}`
        : "/admin/users",
  });
}
