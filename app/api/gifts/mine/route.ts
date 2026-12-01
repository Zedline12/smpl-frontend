import { NextResponse } from "next/server";
import { unstable_rethrow } from "next/navigation";
import { fetchWithToken } from "@/lib/fetcher";

/** What the signed-in user gets for verifying their email ({ gift: null }: nothing). */
export async function GET() {
  try {
    const res = await fetchWithToken("/gifts/mine");
    const json = await res.json().catch(() => null);
    if (!res.ok) return NextResponse.json({ gift: null }, { status: res.status });
    return NextResponse.json(json?.data ?? json);
  } catch (error) {
    unstable_rethrow(error);
    return NextResponse.json({ gift: null }, { status: 502 });
  }
}
