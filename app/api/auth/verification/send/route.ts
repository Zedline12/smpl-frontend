import { NextResponse } from "next/server";
import { unstable_rethrow } from "next/navigation";
import { fetchWithToken } from "@/lib/fetcher";
import { apiMessage } from "@/lib/api-message";

const FAILED = "Couldn't send the code. Try again.";

/** Emails a code to the signed-in user's own email. */
export async function POST() {
  try {
    const res = await fetchWithToken("/auth/email/verification/send", { method: "POST" });
    const json = await res.json().catch(() => null);
    if (!res.ok) return NextResponse.json({ message: apiMessage(json, FAILED) }, { status: res.status });
    return NextResponse.json(json?.data ?? json);
  } catch (error) {
    unstable_rethrow(error);
    return NextResponse.json({ message: FAILED }, { status: 502 });
  }
}
