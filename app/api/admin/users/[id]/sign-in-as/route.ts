import { unstable_rethrow } from "next/navigation";
import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { fetchWithToken } from "@/lib/fetcher";
import {
  ADMIN_REFRESH_COOKIE,
  ADMIN_TOKEN_COOKIE,
  AUTH_COOKIE_OPTIONS,
  REFRESH_COOKIE,
  SIGNED_IN_AS_COOKIE,
  TOKEN_COOKIE,
} from "@/lib/auth-tokens";

/**
 * Admin › Users › Sign in as user. The backend checks the caller is an admin, logs it on
 * the user's activity and returns the user's normal token pair; this browser keeps the
 * admin's session aside (for "Back to admin") and uses the user's.
 */
export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const res = await fetchWithToken(
      `/auth/admin/sign-in-as/${encodeURIComponent(id)}`,
      { method: "POST" },
    );
    const json = await res.json().catch(() => null);
    const data = json?.data ?? json;
    if (!res.ok || !data?.token || !data?.refreshToken) {
      return NextResponse.json(
        { error: json?.message || "Couldn't sign in as this user" },
        { status: res.ok ? 502 : res.status },
      );
    }

    const store = await cookies();
    // Read after the call: fetchWithToken may have refreshed the admin's tokens.
    const adminToken = store.get(TOKEN_COOKIE)?.value;
    const adminRefresh = store.get(REFRESH_COOKIE)?.value;
    // Already signed in as someone: keep the admin session we stashed first.
    if (adminToken && adminRefresh && !store.get(ADMIN_REFRESH_COOKIE)) {
      store.set(ADMIN_TOKEN_COOKIE, adminToken, AUTH_COOKIE_OPTIONS);
      store.set(ADMIN_REFRESH_COOKIE, adminRefresh, AUTH_COOKIE_OPTIONS);
    }
    store.set(TOKEN_COOKIE, data.token, AUTH_COOKIE_OPTIONS);
    store.set(REFRESH_COOKIE, data.refreshToken, AUTH_COOKIE_OPTIONS);
    store.set(
      SIGNED_IN_AS_COOKIE,
      `${data.user?.id ?? id}|${data.user?.email ?? ""}`,
      {
        ...AUTH_COOKIE_OPTIONS,
        httpOnly: false,
      },
    );
    return NextResponse.json({ success: true });
  } catch (error) {
    unstable_rethrow(error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}
