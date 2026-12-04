"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowUpRight, ChevronLeft, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { AdminPage, Panel } from "@/features/admin/components/kit";
import { type as t } from "@/features/admin/components/type";
import { modelSpec, specSummary } from "@/features/catalog/model-specs";
import { HOW_IT_WORKS_MAP } from "@/features/generation/data/how-it-works";
import { CONTENT_PAGES, KIND_LABEL, useAdminCatalog, useCatalogContent, useSaveEntry, type AdminOffering } from "./api";
import { btn, KIND_ICON, SpecView, Thumb, UnderlineTabs, VisibilityPill } from "./parts";
import { DetailsPanel, HowItWorksPanel, ThumbnailPanel } from "./panels";

type Tab = "overview" | "inputs" | "thumbnail" | "how";

const SURFACE_LABEL: Record<string, string> = { create: "Create", edit: "Edit", studio: "Studios" };

/** One model, Smpl generator or Smpl compute tool: everything about it on one page. */
export function OfferingPage({ id }: { id: string }) {
  const catalog = useAdminCatalog();
  const offering = catalog.data?.offerings.find((o) => o.id === id);

  if (catalog.isError) return <p className="text-[14px] text-red-300">{(catalog.error as Error).message}</p>;
  if (!catalog.data)
    return (
      <div className="flex h-60 items-center justify-center gap-2 text-[14px] text-[#9a9aa8]">
        <Loader2 className="size-4 animate-spin" /> Loading…
      </div>
    );
  if (!offering)
    return (
      <AdminPage>
        <BackLink href="/admin/catalog" />
        <Panel title="Not in the catalog" subtitle={`Nothing has the id “${id}”.`} />
      </AdminPage>
    );
  return <Loaded offering={offering} studios={catalog.data.studios.filter((s) => s.offerings.includes(id))} />;
}

function BackLink({ href }: { href: string }) {
  return (
    <Link href={href} className="flex w-fit items-center gap-1 text-[13px] font-medium text-[#9a9aa8] hover:text-[#f4f4f6]">
      <ChevronLeft className="size-4" /> Catalog
    </Link>
  );
}

function Loaded({ offering, studios }: { offering: AdminOffering; studios: { id: string; name: string }[] }) {
  const router = useRouter();
  const params = useSearchParams();
  const save = useSaveEntry("offering", offering.id);
  const inPicker = offering.surfaces.some((s) => s === "create" || s === "edit");
  const tabs: { id: Tab; label: string }[] = [
    { id: "overview", label: "Overview" },
    { id: "inputs", label: "Inputs & limits" },
    ...(inPicker
      ? ([
          { id: "thumbnail", label: "Thumbnail" },
          { id: "how", label: "How it works" },
        ] as const)
      : []),
  ];
  const tab = (tabs.some((x) => x.id === params.get("tab")) ? params.get("tab") : "overview") as Tab;
  const setTab = (next: Tab) =>
    router.replace(`/admin/catalog/${encodeURIComponent(offering.id)}?tab=${next}`, { scroll: false });
  const Icon = KIND_ICON[offering.mediaType];
  const spec = modelSpec(offering.id);

  return (
    <AdminPage>
      <BackLink href={`/admin/catalog?tab=${offering.kind}`} />

      <header className="flex flex-col gap-5 sm:flex-row sm:items-center">
        <Thumb id={offering.id} name={offering.name} thumbnail={offering.thumbnail} className="aspect-[16/9] w-full shrink-0 rounded-2xl border border-white/[0.08] sm:w-[200px]" />
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className={cn(t.pill, "gap-1 bg-white/[0.06] text-[#c9c9d4]")}>
              <Icon className="size-3" /> {KIND_LABEL[offering.kind]} · <span className="capitalize">{offering.mediaType}</span>
            </span>
            {offering.internal && <span className={cn(t.pill, "bg-white/[0.06] text-[#9a9aa8]")}>Internal</span>}
            <VisibilityPill enabled={offering.enabled} busy={save.isPending} onToggle={() => save.mutate({ enabled: !offering.enabled })} />
          </div>
          <h1 className={cn(t.pageTitle, "truncate")}>{offering.name}</h1>
          <p className={t.helper}>
            <span className="font-mono text-[12px] text-[#8a8a99]">{offering.id}</span>
            {offering.provider && <> · by {offering.provider}</>}
            {specSummary(spec) && <> · {specSummary(spec)}</>}
          </p>
        </div>
        <div className="flex flex-wrap gap-2 sm:self-start">
          {!offering.internal && (
            <Link href={`/admin/credit-pricing?model=${encodeURIComponent(offering.id)}`} className={btn.secondary}>
              Pricing <ArrowUpRight className="size-3.5" />
            </Link>
          )}
          {inPicker && (
            <Link href={`/admin/appearance/templates?model=${encodeURIComponent(offering.id)}`} className={btn.secondary}>
              Templates <ArrowUpRight className="size-3.5" />
            </Link>
          )}
          {CONTENT_PAGES[offering.id] && (
            <Link href={CONTENT_PAGES[offering.id]} className={btn.primary}>
              Edit content <ArrowUpRight className="size-3.5" />
            </Link>
          )}
        </div>
      </header>

      <UnderlineTabs tabs={tabs} value={tab} onChange={setTab} />

      {tab === "overview" && <Overview offering={offering} studios={studios} onTab={setTab} inPicker={inPicker} />}
      {tab === "inputs" && <SpecView id={offering.id} spec={spec} />}
      {tab === "thumbnail" && <ThumbnailPanel offering={offering} />}
      {tab === "how" && <HowItWorksPanel key={offering.id} offering={offering} />}
    </AdminPage>
  );
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid gap-1 py-3 sm:grid-cols-[160px_minmax(0,1fr)] sm:gap-4">
      <dt className={cn("pt-0.5", t.label)}>{label}</dt>
      <dd className={cn(t.body, "min-w-0")}>{children}</dd>
    </div>
  );
}

function Overview({
  offering,
  studios,
  onTab,
  inPicker,
}: {
  offering: AdminOffering;
  studios: { id: string; name: string }[];
  onTab: (tab: Tab) => void;
  inPicker: boolean;
}) {
  const content = useCatalogContent();
  const tpl = content.data?.templates[offering.id];
  const slides = offering.howItWorks ?? HOW_IT_WORKS_MAP[offering.id] ?? null;
  const linkCls = "inline-flex items-center gap-1 font-medium text-[#f4f4f6] underline-offset-4 hover:underline";

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,380px)]">
      <DetailsPanel key={offering.id} row={offering} />

      <Panel title="At a glance">
        <dl className="-my-3 divide-y divide-white/[0.05]">
          <Fact label="Shows in">
            {offering.surfaces.length ? offering.surfaces.map((s) => SURFACE_LABEL[s] ?? s).join(", ") : "Nowhere directly"}
            {studios.length > 0 && (
              <>
                {" · "}
                {studios.map((s, i) => (
                  <span key={s.id}>
                    {i > 0 && ", "}
                    <Link href={`/admin/catalog/studio/${encodeURIComponent(s.id)}`} className={linkCls}>
                      {s.name}
                    </Link>
                  </span>
                ))}
              </>
            )}
          </Fact>
          {offering.kind === "generator" && (
            <Fact label="Runs on">
              {offering.engines.map((e) => e.name).join(" → ") || "—"}
              <span className="block text-[12px] text-[#9a9aa8]">
                {offering.costFromEngine ? "Costs come from it" : "Own cost rate"} · never shown to users
              </span>
            </Fact>
          )}
          {inPicker && (
            <Fact label="Templates">
              {tpl ? (
                <>
                  <span className="font-semibold text-[#f4f4f6] tabular-nums">{tpl.published}</span> published
                  {tpl.total > tpl.published && <span className="text-[#9a9aa8]"> · {tpl.total - tpl.published} hidden</span>}
                </>
              ) : content.data ? (
                <span className="text-amber-200">None yet</span>
              ) : (
                "…"
              )}
            </Fact>
          )}
          {inPicker && (
            <Fact label="Recreate steps">
              {offering.recreateSteps?.length ? `${offering.recreateSteps.length} custom steps` : "Default steps"}
              <Link href={`/admin/appearance/templates?model=${encodeURIComponent(offering.id)}`} className={cn(linkCls, "ml-2 text-[12px]")}>
                Edit in Templates <ArrowUpRight className="size-3" />
              </Link>
            </Fact>
          )}
          {inPicker && (
            <Fact label="How it works">
              <button type="button" onClick={() => onTab("how")} className={linkCls}>
                {slides?.length ? `${slides.length} slide${slides.length === 1 ? "" : "s"}` : "Off"}
                {offering.howItWorks ? "" : slides?.length ? " (built-in)" : ""}
              </button>
            </Fact>
          )}
          {inPicker && (
            <Fact label="Thumbnail">
              <button type="button" onClick={() => onTab("thumbnail")} className={linkCls}>
                {offering.thumbnail ? `Custom ${offering.thumbnail.type}` : "Default"}
              </button>
            </Fact>
          )}
        </dl>
      </Panel>
    </div>
  );
}
