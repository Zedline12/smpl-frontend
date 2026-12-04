"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowUpRight, ChevronLeft, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { AdminPage, Panel } from "@/features/admin/components/kit";
import { cardClass } from "@/features/admin/components/data-viz/palette";
import { type as t } from "@/features/admin/components/type";
import { modelSpec, specSummary } from "@/features/catalog/model-specs";
import { CONTENT_PAGES, KIND_LABEL, useAdminCatalog, useCatalogContent, useSaveEntry, type AdminOffering, type AdminStudio } from "./api";
import { btn, Thumb, UnderlineTabs, VisibilityPill } from "./parts";
import { AvatarsPanel, DetailsPanel } from "./panels";

type Tab = "overview" | "avatars";

/** Studios with content of their own, edited on this page. */
const STUDIO_TABS: Record<string, { id: Tab; label: string }[]> = {
  ads: [{ id: "avatars", label: "Avatars" }],
};

/** One studio: its name and visibility, what it runs on, and its own content. */
export function StudioPage({ id }: { id: string }) {
  const catalog = useAdminCatalog();
  const studio = catalog.data?.studios.find((s) => s.id === id);

  if (catalog.isError) return <p className="text-[14px] text-red-300">{(catalog.error as Error).message}</p>;
  if (!catalog.data)
    return (
      <div className="flex h-60 items-center justify-center gap-2 text-[14px] text-[#9a9aa8]">
        <Loader2 className="size-4 animate-spin" /> Loading…
      </div>
    );
  if (!studio)
    return (
      <AdminPage>
        <BackLink />
        <Panel title="Not in the catalog" subtitle={`No studio has the id “${id}”.`} />
      </AdminPage>
    );
  return <Loaded studio={studio} offerings={catalog.data.offerings} />;
}

function BackLink() {
  return (
    <Link href="/admin/catalog?tab=studio" className="flex w-fit items-center gap-1 text-[13px] font-medium text-[#9a9aa8] hover:text-[#f4f4f6]">
      <ChevronLeft className="size-4" /> Catalog
    </Link>
  );
}

function Loaded({ studio, offerings }: { studio: AdminStudio; offerings: AdminOffering[] }) {
  const router = useRouter();
  const params = useSearchParams();
  const save = useSaveEntry("studio", studio.id);
  const content = useCatalogContent();
  const tabs = [{ id: "overview" as Tab, label: "Overview" }, ...(STUDIO_TABS[studio.id] ?? [])];
  const tab = (tabs.some((x) => x.id === params.get("tab")) ? params.get("tab") : "overview") as Tab;
  const setTab = (next: Tab) =>
    router.replace(`/admin/catalog/studio/${encodeURIComponent(studio.id)}?tab=${next}`, { scroll: false });
  const inside = studio.offerings.map((oid) => offerings.find((o) => o.id === oid)).filter((o): o is AdminOffering => !!o);
  const items = content.data?.studios[studio.id]?.items ?? [];

  return (
    <AdminPage>
      <BackLink />

      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className={cn(t.pill, "bg-white/[0.06] text-[#c9c9d4]")}>Studio</span>
            <VisibilityPill enabled={studio.enabled} busy={save.isPending} onToggle={() => save.mutate({ enabled: !studio.enabled })} />
          </div>
          <h1 className={cn(t.pageTitle, "truncate")}>{studio.name}</h1>
          <p className={t.helper}>
            <span className="font-mono text-[12px] text-[#8a8a99]">{studio.id}</span> · {studio.route}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a href={studio.route} target="_blank" rel="noreferrer" className={btn.secondary}>
            Open studio <ArrowUpRight className="size-3.5" />
          </a>
        </div>
      </header>

      {tabs.length > 1 && (
        <UnderlineTabs
          tabs={tabs.map((x) => ({
            id: x.id,
            label:
              x.id === "avatars" && items.find((i) => i.label === "Avatars") ? (
                <>
                  {x.label} <span className="font-medium text-[#9a9aa8]">{items.find((i) => i.label === "Avatars")!.count}</span>
                </>
              ) : (
                x.label
              ),
          }))}
          value={tab}
          onChange={setTab}
        />
      )}

      {tab === "avatars" ? (
        <AvatarsPanel />
      ) : (
        <div className="flex flex-col gap-4">
          <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,380px)]">
            <DetailsPanel key={studio.id} row={studio} studio />
            <Panel title="Its content">
              <div className="flex flex-col gap-2">
                {/* Tabs the backend's content list doesn't already link to. */}
                {STUDIO_TABS[studio.id]
                  ?.filter((x) => !items.some((i) => i.href.includes(`tab=${x.id}`)))
                  .map((x) => (
                  <button
                    key={x.id}
                    type="button"
                    onClick={() => setTab(x.id)}
                    className="flex items-center justify-between rounded-xl border border-white/[0.08] px-3.5 py-2.5 text-left text-[13px] font-medium text-[#c9c9d4] hover:border-white/20 hover:text-[#f4f4f6]"
                  >
                    {x.id === "avatars" ? "Preset avatars" : x.label}
                    <ArrowUpRight className="size-3.5" />
                  </button>
                  ))}
                {items.map((i) => (
                  <Link
                    key={i.label}
                    href={i.href}
                    className="flex items-center justify-between rounded-xl border border-white/[0.08] px-3.5 py-2.5 text-[13px] font-medium text-[#c9c9d4] hover:border-white/20 hover:text-[#f4f4f6]"
                  >
                    <span>
                      <span className="font-semibold text-[#f4f4f6] tabular-nums">{i.count}</span> {i.label}
                    </span>
                    <ArrowUpRight className="size-3.5" />
                  </Link>
                ))}
                {inside
                  .filter((o) => CONTENT_PAGES[o.id])
                  .map((o) => (
                    <Link
                      key={o.id}
                      href={CONTENT_PAGES[o.id]}
                      className="flex items-center justify-between rounded-xl border border-white/[0.08] px-3.5 py-2.5 text-[13px] font-medium text-[#c9c9d4] hover:border-white/20 hover:text-[#f4f4f6]"
                    >
                      {o.name}: picks and ready-made videos
                      <ArrowUpRight className="size-3.5" />
                    </Link>
                  ))}
                {!STUDIO_TABS[studio.id] && !items.length && !inside.some((o) => CONTENT_PAGES[o.id]) && (
                  <p className={t.helper}>{content.data ? "Nothing to edit beyond its name." : "…"}</p>
                )}
              </div>
            </Panel>
          </div>

          <section className="flex flex-col gap-3">
            <div className="flex items-baseline justify-between gap-3">
              <p className={t.sectionTitle}>Runs on</p>
              <p className={t.foot}>Hiding one hides it here too</p>
            </div>
            {inside.length ? (
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {inside.map((o) => (
                  <Link
                    key={o.id}
                    href={`/admin/catalog/${encodeURIComponent(o.id)}`}
                    className={cn(cardClass, "flex items-center gap-3 p-3 transition-colors hover:border-white/20", !o.enabled && "opacity-70")}
                  >
                    <Thumb id={o.id} name={o.name} thumbnail={o.thumbnail} className="aspect-[4/3] w-20 shrink-0 rounded-xl" />
                    <div className="min-w-0 flex-1">
                      <p className={cn("truncate", t.cardTitle, "text-[14px]")}>{o.name}</p>
                      <p className={cn("truncate", t.foot)}>{specSummary(modelSpec(o.id)) || KIND_LABEL[o.kind]}</p>
                    </div>
                    <VisibilityPill enabled={o.enabled} />
                  </Link>
                ))}
              </div>
            ) : (
              <div className={cn(cardClass, "p-5", t.helper)}>No offerings listed.</div>
            )}
          </section>
        </div>
      )}
    </AdminPage>
  );
}
