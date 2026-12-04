"use client";

import { useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowUpRight, Loader2, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { AdminPage, PageHeader, SegmentedTabs } from "@/features/admin/components/kit";
import { cardClass } from "@/features/admin/components/data-viz/palette";
import { type as t } from "@/features/admin/components/type";
import { modelSpec, specSummary } from "@/features/catalog/model-specs";
import {
  KIND_LABEL,
  useAdminCatalog,
  useCatalogContent,
  useSaveEntry,
  type AdminOffering,
  type AdminStudio,
  type CatalogContent,
} from "./api";
import { field, KIND_ICON, overlayChip, Thumb, VisibilityPill } from "./parts";

type Tab = "model" | "generator" | "compute" | "studio";

const TABS: { id: Tab; label: string; description: string }[] = [
  { id: "model", label: "Models", description: "Third-party models we resell. They keep their official names." },
  { id: "generator", label: "Smpl generators", description: "Our white-label generators. Users never see what they run on." },
  { id: "compute", label: "Smpl compute", description: "Tools that run on our own servers." },
  { id: "studio", label: "Studios", description: "Pages built from the offerings, with their own content." },
];

/**
 * App Settings › Catalog: everything we sell (models, Smpl generators, Smpl compute) and
 * our studios, as cards. A card opens its page: name, visibility, the files it takes,
 * its thumbnail and How It Works (studios: their content, e.g. Ads Studio's avatars).
 */
export function CatalogManager() {
  const router = useRouter();
  const params = useSearchParams();
  const tab = (TABS.some((x) => x.id === params.get("tab")) ? params.get("tab") : "model") as Tab;
  const setTab = (next: Tab) => router.replace(`/admin/catalog?tab=${next}`, { scroll: false });
  const [query, setQuery] = useState("");
  const [showInternal, setShowInternal] = useState(false);
  const catalog = useAdminCatalog();
  const content = useCatalogContent();

  const offerings = useMemo(() => catalog.data?.offerings ?? [], [catalog.data]);
  const studios = useMemo(() => catalog.data?.studios ?? [], [catalog.data]);

  const counts = useMemo(() => {
    const out: Record<Tab, number> = { model: 0, generator: 0, compute: 0, studio: studios.length };
    for (const o of offerings) if (!o.internal) out[o.kind] += 1;
    return out;
  }, [offerings, studios]);

  const q = query.trim().toLowerCase();
  const match = (r: { id: string; name: string }) => !q || r.name.toLowerCase().includes(q) || r.id.includes(q);
  const rows: (AdminOffering | AdminStudio)[] =
    tab === "studio"
      ? studios.filter(match)
      : offerings.filter((o) => o.kind === tab && (showInternal || !o.internal) && match(o));

  const listed = tab === "studio" ? studios : offerings.filter((o) => o.kind === tab && !o.internal);
  const visible = listed.filter((r) => r.enabled).length;
  const templates =
    tab === "studio"
      ? null
      : listed.reduce((n, o) => n + (content.data?.templates[o.id]?.published ?? 0), 0);
  const customized = listed.filter(
    (r) => r.updatedAt || r.name !== r.defaults.name || r.description !== r.defaults.description,
  ).length;
  const active = TABS.find((x) => x.id === tab)!;
  const stats: { label: string; value: ReactNode; title?: string }[] = [
    {
      label: "Visible",
      value: (
        <>
          {visible}
          <span className="text-[13px] font-medium text-[#9a9aa8]"> / {listed.length}</span>
        </>
      ),
      title: `${listed.length - visible} hidden`,
    },
    tab === "studio"
      ? { label: "Offerings inside", value: new Set(studios.flatMap((s) => s.offerings)).size }
      : { label: "Templates", value: content.data ? templates : "…", title: "Published templates across this tab" },
    { label: "Edited", value: customized, title: "Edited by admins; the rest use the defaults" },
  ];

  return (
    <AdminPage>
      <PageHeader
        title="Catalog"
        subtitle={<>Everything we sell and our studios. Open one to rename it, hide it, set its thumbnail and How It Works, and see the files it takes. <span className="text-[#c9c9d4]">{active.label}:</span> {active.description}</>}
        actions={
          catalog.data ? (
            <div className={cn(cardClass, "flex gap-7 px-5 py-3")}>
              {stats.map((x) => (
                <div key={x.label} title={x.title}>
                  <p className={t.label}>{x.label}</p>
                  <p className="mt-1 text-[20px] leading-tight font-semibold text-[#f4f4f6] tabular-nums">{x.value}</p>
                </div>
              ))}
            </div>
          ) : null
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <SegmentedTabs
          tabs={TABS.map((x) => ({
            id: x.id,
            label: (
              <>
                {x.label}
                <span className="ml-1.5 tabular-nums text-[#9a9aa8]">{counts[x.id]}</span>
              </>
            ),
          }))}
          value={tab}
          onChange={setTab}
        />
        <div className="flex w-full items-center gap-2 sm:w-auto">
          <label className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-[#9a9aa8]" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by name or id"
              aria-label="Search the catalog"
              className={cn(field, "pl-9")}
            />
          </label>
          {tab === "model" && (
            <button
              type="button"
              aria-pressed={showInternal}
              onClick={() => setShowInternal((v) => !v)}
              className={cn(
                "h-10 shrink-0 rounded-xl border px-3.5 text-[13px] font-medium transition-colors",
                showInternal ? "border-white/25 bg-white/[0.08] text-[#f4f4f6]" : "border-white/10 text-[#c9c9d4] hover:text-[#f4f4f6]",
              )}
            >
              Show internal
            </button>
          )}
        </div>
      </div>


      {catalog.isError ? (
        <p className="text-[14px] text-red-300">{(catalog.error as Error).message}</p>
      ) : !catalog.data ? (
        <div className="flex h-40 items-center justify-center gap-2 text-[14px] text-[#9a9aa8]">
          <Loader2 className="size-4 animate-spin" /> Loading…
        </div>
      ) : !rows.length ? (
        <div className={cn(cardClass, "px-5 py-12 text-center", t.helper)}>Nothing matches “{query}”.</div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {rows.map((row) =>
            tab === "studio" ? (
              <StudioCard key={row.id} studio={row as AdminStudio} content={content.data} offerings={offerings} />
            ) : (
              <OfferingCard key={row.id} offering={row as AdminOffering} content={content.data} />
            ),
          )}
        </div>
      )}
    </AdminPage>
  );
}

function OfferingCard({ offering, content }: { offering: AdminOffering; content?: CatalogContent }) {
  const save = useSaveEntry("offering", offering.id);
  const href = `/admin/catalog/${encodeURIComponent(offering.id)}`;
  const Icon = KIND_ICON[offering.mediaType];
  const tpl = content?.templates[offering.id];
  const summary = specSummary(modelSpec(offering.id));

  return (
    <div className={cn(cardClass, "group relative flex min-w-0 flex-col overflow-hidden transition-colors hover:border-white/20", !offering.enabled && "opacity-70")}>
      <Link href={href} className="absolute inset-0 z-[1]" aria-label={`Open ${offering.name}`} />
      <Thumb id={offering.id} name={offering.name} thumbnail={offering.thumbnail} className="aspect-[16/9] w-full">
        <div className="absolute top-3 left-3 flex items-center gap-1.5">
          <span className={overlayChip}>
            <Icon className="size-3" /> <span className="capitalize">{offering.mediaType}</span>
          </span>
          {offering.internal && <span className={overlayChip}>Internal</span>}
        </div>
        <div className="absolute top-3 right-3 z-[2]">
          <VisibilityPill overlay enabled={offering.enabled} busy={save.isPending} onToggle={() => save.mutate({ enabled: !offering.enabled })} />
        </div>
      </Thumb>
      <div className="flex flex-1 flex-col gap-2.5 px-4 pt-3.5 pb-4">
        <div className="flex min-w-0 items-baseline justify-between gap-2">
          <p className={cn("truncate", t.cardTitle)}>{offering.name}</p>
          <p className={cn("shrink-0 truncate", t.foot)}>{offering.provider ? `by ${offering.provider}` : KIND_LABEL[offering.kind]}</p>
        </div>
        <p className={cn("line-clamp-2", t.body, "text-[#9a9aa8]")}>
          {offering.description}
          {offering.kind === "generator" && offering.engines.length > 0 && (
            <span className="text-[#8a8a99]"> Runs on {offering.engines.map((e) => e.name).join(" → ")}.</span>
          )}
        </p>
        {summary && (
          <div className="flex flex-wrap gap-1.5">
            {summary.split(" · ").map((chip) => (
              <span key={chip} className="rounded-lg border border-white/[0.08] bg-white/[0.03] px-2 py-0.5 text-[12px] font-medium text-[#c9c9d4]">
                {chip}
              </span>
            ))}
          </div>
        )}
        <div className="mt-auto flex items-center justify-between border-t border-white/[0.06] pt-2.5 text-[12px]">
          <span className="text-[#9a9aa8]">
            {tpl?.published ? `${tpl.published} template${tpl.published === 1 ? "" : "s"}` : content ? "No templates" : " "}
          </span>
          <span className="font-medium text-[#c9c9d4] group-hover:text-[#f4f4f6]">Open →</span>
        </div>
      </div>
    </div>
  );
}

function StudioCard({ studio, content, offerings }: { studio: AdminStudio; content?: CatalogContent; offerings: AdminOffering[] }) {
  const save = useSaveEntry("studio", studio.id);
  const items = content?.studios[studio.id]?.items ?? [];
  const names = studio.offerings.map((id) => offerings.find((o) => o.id === id)?.name ?? id);
  return (
    <div className={cn(cardClass, "group relative flex min-w-0 flex-col gap-3 p-4 transition-colors hover:border-white/20", !studio.enabled && "opacity-70")}>
      <Link href={`/admin/catalog/studio/${encodeURIComponent(studio.id)}`} className="absolute inset-0 z-[1]" aria-label={`Open ${studio.name}`} />
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className={cn("truncate", t.cardTitle)}>{studio.name}</p>
          <p className={cn("truncate", t.foot)}>{studio.route}</p>
        </div>
        <div className="relative z-[2]">
          <VisibilityPill enabled={studio.enabled} busy={save.isPending} onToggle={() => save.mutate({ enabled: !studio.enabled })} />
        </div>
      </div>
      <p className={cn("line-clamp-2", t.body, "text-[#9a9aa8]")}>{studio.description}</p>
      <div className="flex flex-wrap gap-1.5">
        {names.map((n) => (
          <span key={n} className="rounded-lg border border-white/[0.08] bg-white/[0.03] px-2 py-0.5 text-[12px] font-medium text-[#c9c9d4]">
            {n}
          </span>
        ))}
      </div>
      {items.length > 0 && (
        <div className="mt-auto flex flex-wrap gap-x-3 gap-y-1 border-t border-white/[0.06] pt-3">
          {items.map((i) => (
            <span key={i.label} className={t.foot}>
              <span className="font-semibold text-[#f4f4f6] tabular-nums">{i.count}</span> {i.label}
            </span>
          ))}
          <ArrowUpRight className="ml-auto size-3.5 text-[#9a9aa8]" />
        </div>
      )}
    </div>
  );
}
