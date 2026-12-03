import { fetchWithToken } from "@/lib/fetcher";
import { NextResponse } from "next/server";

/** The user's uploaded reference audio (songs), newest storage listing. */
export async function GET() {
  const res = await fetchWithToken(`/media/reference-audios`);
  const data = await res.json().catch(() => ({ data: [] }));
  return NextResponse.json(data, { status: res.status });
}
