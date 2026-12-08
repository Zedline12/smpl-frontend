import { NextRequest, NextResponse } from "next/server";
import { unstable_rethrow } from "next/navigation";
import { fetchWithToken } from "@/lib/fetcher";
import { clientContextHeaders } from "@/lib/client-ip";

/** A signed-in page view, added to the user's day (Admin › Users › Visits). Best effort. */
export async function POST(req: NextRequest) {
  try {
    const body = await req.text();
    if (body.length > 1000) return new NextResponse(null, { status: 204 });
    await fetchWithToken("/me/visit", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...clientContextHeaders(req.headers) },
      body,
    });
  } catch (error) {
    unstable_rethrow(error);
  }
  return new NextResponse(null, { status: 204 });
}
