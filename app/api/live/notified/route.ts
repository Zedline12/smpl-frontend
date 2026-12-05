import { proxyToBackend } from "@/lib/backend-proxy";

/** Claims a "ready / failed" notice ({ kind, id, status }) → { first }: show it only when first. */
export async function POST(req: Request) {
  const body = await req.text();
  return proxyToBackend("/live/notified", { method: "POST", body });
}
