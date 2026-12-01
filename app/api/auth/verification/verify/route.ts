import { NextRequest, NextResponse } from "next/server";
import { unstable_rethrow } from "next/navigation";
import { fetchWithToken } from "@/lib/fetcher";
import { apiMessage } from "@/lib/api-message";

const FAILED = "That code didn't work. Try again.";

/** Confirms the signed-in user's email with its code. */
export async function POST(req: NextRequest) {
  try {
    const { code } = await req.json().catch(() => ({}));
    const res = await fetchWithToken("/auth/email/verification/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code }),
    });
    const json = await res.json().catch(() => null);
    if (!res.ok) return NextResponse.json({ message: apiMessage(json, FAILED) }, { status: res.status });
    return NextResponse.json(json?.data ?? json);
  } catch (error) {
    unstable_rethrow(error);
    return NextResponse.json({ message: FAILED }, { status: 502 });
  }
}
