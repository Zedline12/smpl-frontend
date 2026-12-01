"use server";

import { authLoginSchema } from "../schemas/auth.schema";
import { z } from "zod";

import { cookies, headers } from "next/headers";
import { redirect, unstable_rethrow } from "next/navigation";
import { fetchWithToken } from "@/lib/fetcher";
import { clientContextHeaders } from "@/lib/client-ip";
import { AUTH_COOKIE_OPTIONS } from "@/lib/auth-tokens";
import { apiMessage } from "@/lib/api-message";
import { ApiErrorCode, BLOCKED_PATH, getApiErrorCode } from "@/lib/api-errors";
const SUSPENDED_COOKIE = "suspended_token";

export async function logout() {
  const cookieStore = await cookies();
  cookieStore.delete("token");
  cookieStore.delete("refresh_token");
  cookieStore.delete(SUSPENDED_COOKIE);
  redirect(`/sign-in`);
}

/** How a sign-in attempt ended: signed in (go to `redirectTo`), or an error to show. */
export type SignInResult =
  /** `isNewUser`: the account was just created (its avatar is made next). */
  | {
      ok: true;
      redirectTo: string | null;
      isNewUser?: boolean;
      /** The account was unverified: its old password was removed, so a new one is needed. */
      needsPassword?: boolean;
    }
  | { ok: false; message: string };

/**
 * Stores the session from a sign-in response, or turns its error into a result.
 * Suspended and blocked accounts are sent to their pages (`redirectTo`).
 */
async function finishSignIn(
  response: Response,
  fallbackError: string,
): Promise<SignInResult> {
  const result = await response.json().catch(() => null);
  const errorCode = getApiErrorCode(result);
  if (errorCode === ApiErrorCode.IP_BLOCKED) {
    return { ok: true, redirectTo: BLOCKED_PATH };
  }
  const suspendedToken = result?.error?.details?.suspendedToken;
  if (errorCode === ApiErrorCode.ACCOUNT_SUSPENDED && suspendedToken) {
    await startSuspendedSession(suspendedToken);
    return { ok: true, redirectTo: "/suspended" };
  }
  if (!response.ok || !result?.data?.token) {
    const message = result?.message ?? result?.error?.message;
    return { ok: false, message: typeof message === "string" ? message : fallbackError };
  }
  const { token, refreshToken } = result.data;
  const cookieStore = await cookies();
  cookieStore.delete(SUSPENDED_COOKIE);
  cookieStore.set("token", token, AUTH_COOKIE_OPTIONS);
  cookieStore.set("refresh_token", refreshToken, AUTH_COOKIE_OPTIONS);
  return {
    ok: true,
    redirectTo: null,
    isNewUser: !!result.data.isNewUser,
    needsPassword: !!result.data.needsPassword,
  };
}

/**
 * The email box: an existing account is emailed a sign-in code; a new email gets a token
 * to create its account with a password (`signUpWithEmail`).
 */
export async function startEmail(
  email: string,
  captchaToken: string,
): Promise<
  | { ok: true; isNew: false; resendInSeconds: number }
  | { ok: true; isNew: true; signupToken: string }
  | { ok: false; message: string }
> {
  try {
    const requestHeaders = await headers();
    const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/auth/email/start`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...clientContextHeaders(requestHeaders) },
      body: JSON.stringify({ email, captchaToken }),
    });
    const result = await response.json().catch(() => null);
    if (getApiErrorCode(result) === ApiErrorCode.IP_BLOCKED) redirect(BLOCKED_PATH);
    if (!response.ok) return { ok: false, message: apiMessage(result, "Something went wrong. Try again.") };
    const data = result?.data ?? result;
    return data?.isNew
      ? { ok: true, isNew: true, signupToken: String(data.signupToken) }
      : { ok: true, isNew: false, resendInSeconds: data?.resendInSeconds ?? 30 };
  } catch (error) {
    unstable_rethrow(error);
    return { ok: false, message: "Something went wrong. Try again." };
  }
}

/** Creates the email account (unverified) and signs it in. */
export async function signUpWithEmail(
  signupToken: string,
  password: string,
  refToken?: string | null,
): Promise<SignInResult> {
  try {
    const requestHeaders = await headers();
    const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/auth/email/signup`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...clientContextHeaders(requestHeaders) },
      body: JSON.stringify({ signupToken, password, ...(refToken ? { refToken } : {}) }),
    });
    return await finishSignIn(response, "Couldn't create your account. Try again.");
  } catch (error) {
    unstable_rethrow(error);
    return { ok: false, message: "Something went wrong. Please try again." };
  }
}

/** Signs in with the emailed code; an email with no account gets one. */
export async function verifyLoginCode(
  email: string,
  code: string,
  refToken?: string | null,
): Promise<SignInResult> {
  try {
    const requestHeaders = await headers();
    const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/auth/email/code/verify`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...clientContextHeaders(requestHeaders) },
      body: JSON.stringify({ email, code, ...(refToken ? { refToken } : {}) }),
    });
    return await finishSignIn(response, "That code didn't work. Try again.");
  } catch (error) {
    unstable_rethrow(error);
    return { ok: false, message: "Something went wrong. Please try again." };
  }
}

/**
 * Stores the short-lived token the backend gives a suspended user. It only lets
 * them open a support ticket from /suspended — it is not a login session.
 */
export async function startSuspendedSession(suspendedToken: string) {
  if (!suspendedToken) return;
  const cookieStore = await cookies();
  cookieStore.delete("token");
  cookieStore.delete("refresh_token");
  cookieStore.set(SUSPENDED_COOKIE, suspendedToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60,
  });
}
/** Email + password sign-in. */
export async function login(
  unsafeData: z.infer<typeof authLoginSchema>,
  captchaToken: string,
): Promise<SignInResult> {
  const { success, data } = authLoginSchema.safeParse(unsafeData);
  if (!success) {
    return { ok: false, message: "Enter your email and password." };
  }
  if (!captchaToken) {
    return { ok: false, message: "Captcha verification is required" };
  }
  try {
    const requestHeaders = await headers();
    const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/auth/email/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...clientContextHeaders(requestHeaders) },
      body: JSON.stringify({ ...data, captchaToken }),
    });
    return await finishSignIn(response, "Invalid email or password");
  } catch (error) {
    unstable_rethrow(error);
    console.error("Login error:", error);
    return { ok: false, message: "Something went wrong. Please try again." };
  }
}

export async function exchangeToken(exchangeToken: string) {
  try {
    const response = await fetchWithToken("/auth/exchange-token", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ exchangeToken }),
    });

    if (!response.ok) {
      console.log("error");
      return { error: true, message: "Token exchange failed" };
    }

    const result = await response.json();
    const { token, refreshToken } = result.data;
    const cookieStore = await cookies();
    cookieStore.set("token", token, AUTH_COOKIE_OPTIONS);

    cookieStore.set("refresh_token", refreshToken, AUTH_COOKIE_OPTIONS);
    return { success: true };
  } catch (err) {
    console.log(err);
  }
}

export async function confirmEmail(hash: string) {
  const response = await fetchWithToken("/auth/email/confirm-email", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ hash }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    return { error: true, message: errorData.message || "Verification failed" };
  }

  const result = await response.json();
  const { token, refreshToken } = result.data;

  const cookieStore = await cookies();
  cookieStore.set("token", token, AUTH_COOKIE_OPTIONS);

  cookieStore.set("refresh_token", refreshToken, AUTH_COOKIE_OPTIONS);

  return { success: true };
}
