import { fetchWithToken } from "@/lib/fetcher";
import { VisitorsDashboard } from "@/features/admin/visitors/VisitorsDashboard";
import { isVisitorRange, type VisitorRange, type VisitorsReport, type VisitorsResult } from "@/features/admin/visitors/types";

/**
 * Admin › Visitors: Vercel Web Analytics (read by the backend, cached a few minutes).
 * The range lives in the URL (?range=30d), so refresh and shared links keep it.
 */
export default async function VisitorsPage({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
  const raw = (await searchParams).range;
  const range: VisitorRange = isVisitorRange(raw) ? raw : "7d";
  const { result, updated } = await loadVisitors(range);
  return <VisitorsDashboard range={range} result={result} updated={updated} />;
}

/** The report (or why there is none), and how old it is ("Updated 3 min ago"; it may come from the cache). */
async function loadVisitors(range: VisitorRange): Promise<{ result: VisitorsResult; updated?: string }> {
  try {
    const res = await fetchWithToken(`/admin/analytics/visitors?range=${range}`, { cache: "no-store" });
    const json = await res.json().catch(() => ({}));
    if (res.ok) {
      const report = (json.data ?? json) as VisitorsReport;
      const minutes = Math.max(0, Math.round((Date.now() - Date.parse(report.generatedAt)) / 60_000));
      return { result: { kind: "ok", report }, updated: minutes < 1 ? "Updated just now" : `Updated ${minutes} min ago` };
    }
    const message = String(json?.message ?? json?.error?.message ?? `HTTP ${res.status}`);
    return { result: { kind: res.status === 503 ? "not-connected" : "error", message } };
  } catch (error) {
    console.error("Error fetching visitors:", error);
    return { result: { kind: "error", message: "The backend didn't answer." } };
  }
}
