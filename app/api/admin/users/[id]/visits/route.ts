import { NextRequest, NextResponse } from "next/server";
import { unstable_rethrow } from "next/navigation";
import { fetchWithToken } from "@/lib/fetcher";

/** A user's daily visits for the admin user page (`?days`, default 90). */
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const days = Number(req.nextUrl.searchParams.get("days")) || 90;
  try {
    const res = await fetchWithToken(`/admin/user-activity/${encodeURIComponent(id)}/visits?days=${days}`);
    const json = await res.json().catch(() => null);
    if (!res.ok || !json) {
      return NextResponse.json(
        { message: json?.message ?? "Couldn't load the visits." },
        { status: res.ok ? 502 : res.status },
      );
    }
    return NextResponse.json(json.data ?? json);
  } catch (error) {
    unstable_rethrow(error);
    return NextResponse.json({ message: "Couldn't load the visits." }, { status: 502 });
  }
}
