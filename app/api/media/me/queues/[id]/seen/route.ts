import { NextRequest } from "next/server";
import { proxyToBackend } from "@/lib/backend-proxy";

/** The user saw this job's failure popup (saved on the job, so every device knows). */
export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  return proxyToBackend(`/media/me/queues/${encodeURIComponent(id)}/seen`, { method: "POST" });
}
