"use client";
import { cardClass } from "@/features/admin/components/data-viz/palette";
import {
  AdminPage,
  PageHeader,
  SegmentedTabs,
} from "@/features/admin/components/kit";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowUpRight, Check, EyeOff, Loader2, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";
import { type as adminType } from "@/features/admin/components/type";

// ─── types (GET /admin/catalog) ────────────────────────────────────────────────

type Kind = "model" | "generator" | "compute";

interface Edit {
  at: string;
  by: string | null;
  changes: Record<string, unknown>;
}

interface Base {
  id: string;
  name: string;
  description: string;
  enabled: boolean;
  defaults: { name: string; description: string };
  updatedAt: string | null;
  updatedBy: string | null;
  history: Edit[];
}

interface AdminOffering extends Base {
  kind: Kind;
  mediaType: string;
  provider: string | null;
  internal: boolean;
  renamable: boolean;
  engines: { offering?: string; label: string; name: string }[];
  costFromEngine: boolean;
}

interface AdminStudio extends Base {
  route: string;
  offerings: string[];
}

type Tab = Kind | "studio";

const TABS: { id: Tab; label: string; description: string }[] = [
  {
    id: "generator",
    label: "Smpl generators",
    description:
      "Our white-label generators. Users never see what they run on.",
  },
  {
    id: "model",
    label: "Models",
    description:
      "Third-party models we resell. They keep their official names.",
  },
  {
    id: "compute",
    label: "Smpl compute",
    description: "Tools that run on our own servers.",
  },
  {
    id: "studio",
    label: "Studios",
    description: "Pages built from the offerings above.",
  },
];


async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/api/admin/catalog${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
  });
  const json = await res.json().catch(() => null);
  if (!res.ok)
    throw new Error(json?.error || json?.message || "Request failed");
  return (json?.data ?? json) as T;
}

const when = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : null;

// ─── page ──────────────────────────────────────────────────────────────────────

/**
 * What we sell, by kind: Smpl generators, third-party models, Smpl compute, and studio
 * pages. Rename what we brand, rewrite descriptions, hide things (hidden offerings can't
 * be used). Engines are shown here only.
 */
export function CatalogManager() {
  const [tab, setTab] = useState<Tab>("generator");
  const [showInternal, setShowInternal] = useState(false);
  const catalog = useQuery({
    queryKey: ["admin", "catalog"],
    queryFn: () =>
      api<{ offerings: AdminOffering[]; studios: AdminStudio[] }>(""),
  });

  // Templates per model and the media studios run on, counted.
  const content = useQuery({
    queryKey: ["admin", "catalog", "content"],
    queryFn: () => api<CatalogContent>("/content"),
    staleTime: 60_000,
  });

  const rows = useMemo(() => {
    if (!catalog.data) return [];
    if (tab === "studio") return catalog.data.studios;
    return catalog.data.offerings.filter(
      (o) => o.kind === tab && (showInternal || !o.internal),
    );
  }, [catalog.data, tab, showInternal]);

  const counts = useMemo(() => {
    const out: Record<Tab, number> = {
      generator: 0,
      model: 0,
      compute: 0,
      studio: catalog.data?.studios.length ?? 0,
    };
    for (const o of catalog.data?.offerings ?? [])
      if (!o.internal) out[o.kind] += 1;
    return out;
  }, [catalog.data]);

  const active = TABS.find((t) => t.id === tab)!;

  return (
    <AdminPage>
      <PageHeader
        title="Catalog"
        subtitle="Everything we sell, and the content each needs. Names and descriptions change everywhere users see them; ids never change."
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <SegmentedTabs
          tabs={TABS.map((t) => ({
            id: t.id,
            label: (
              <>
                {t.label}
                <span className="ml-1.5 tabular-nums text-[#9a9aa8]">
                  {counts[t.id]}
                </span>
              </>
            ),
          }))}
          value={tab}
          onChange={setTab}
        />
        {tab === "model" && (
          <button
            type="button"
            aria-pressed={showInternal}
            onClick={() => setShowInternal((v) => !v)}
            className={cn(
              "h-10 rounded-xl border px-3.5 text-[14px] font-medium transition-colors",
              showInternal
                ? "border-white/25 bg-white/[0.08] text-[#f4f4f6]"
                : "border-white/10 text-[#c9c9d4] hover:text-[#f4f4f6]",
            )}
          >
            Show internal models
          </button>
        )}
      </div>

      <section className={cn(cardClass, "min-w-0 overflow-hidden")}>
        <div className="border-b border-white/[0.08] px-5 py-4">
          <p className={adminType.cardTitle}>{active.label}</p>
          <p className={cn("mt-0.5", adminType.helper)}>{active.description}</p>
        </div>
        {catalog.isError ? (
          <p className="px-5 py-6 text-[14px] text-red-300">
            {(catalog.error as Error).message}
          </p>
        ) : !catalog.data ? (
          <div className="flex h-40 items-center justify-center gap-2 text-[14px] text-[#9a9aa8]">
            <Loader2 className="size-4 animate-spin" /> Loading…
          </div>
        ) : (
          <div className="divide-y divide-white/[0.05]">
            {rows.map((row) => (
              <EntryCard
                key={`${tab}:${row.id}:${row.updatedAt ?? ""}`}
                row={row}
                studio={tab === "studio"}
                content={content.data}
              />
            ))}
          </div>
        )}
      </section>
    </AdminPage>
  );
}

// ─── one entry ─────────────────────────────────────────────────────────────────

/** Offerings with their own content editor (opened from the card). */
const CONTENT_PAGES: Record<string, string> = {
  "smpl-artist-video-clip": "/admin/catalog/artist-video-clip",
};

interface CatalogContent {
  templates: Record<string, { total: number; published: number }>;
  studios: Record<
    string,
    { items: { label: string; count: number; href: string }[] }
  >;
}

/** What this entry runs on: a studio's media, or a model's templates (with where to edit them). */
function ContentLine({
  row,
  studio,
  content,
}: {
  row: AdminOffering | AdminStudio;
  studio: boolean;
  content?: CatalogContent;
}) {
  if (!content) return null;
  if (studio) {
    const items = content.studios[row.id]?.items ?? [];
    if (!items.length) return null;
    return (
      <div className="flex flex-wrap gap-2">
        {items.map((i) => (
          <Link
            key={i.label}
            href={i.href}
            className="flex items-center gap-1.5 rounded-lg border border-white/10 px-2.5 py-1 text-[12px] text-[#c9c9d4] hover:border-white/25 hover:text-[#f4f4f6]"
          >
            <span className="font-semibold text-white tabular-nums">
              {i.count}
            </span>{" "}
            {i.label}
            <ArrowUpRight className="size-3" />
          </Link>
        ))}
      </div>
    );
  }
  const t = content.templates[row.id];
  return (
    <Link
      href={`/admin/appearance/templates?model=${encodeURIComponent(row.id)}`}
      className={cn(
        "flex w-fit items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[12px] hover:text-white",
        t?.published
          ? "border-white/10 text-white/70 hover:border-white/25"
          : "border-amber-400/30 text-amber-200",
      )}
    >
      {t ? (
        <>
          <span className="font-semibold text-white tabular-nums">
            {t.published}
          </span>{" "}
          published template{t.published === 1 ? "" : "s"}
          {t.total > t.published && (
            <span className="text-[#9a9aa8]">
              · {t.total - t.published} hidden
            </span>
          )}
        </>
      ) : (
        "No templates yet"
      )}
      <ArrowUpRight className="size-3" />
    </Link>
  );
}

function EntryCard({
  row,
  studio,
  content,
}: {
  row: AdminOffering | AdminStudio;
  studio: boolean;
  content?: CatalogContent;
}) {
  const queryClient = useQueryClient();
  const offering = studio ? null : (row as AdminOffering);
  const renamable = studio || !!offering?.renamable;
  const [name, setName] = useState(row.name);
  const [description, setDescription] = useState(row.description);

  const save = useMutation({
    mutationFn: (patch: Record<string, unknown>) =>
      api(
        `/${studio ? "studios" : "offerings"}/${encodeURIComponent(row.id)}`,
        {
          method: "PATCH",
          body: JSON.stringify(patch),
        },
      ),
    onSuccess: () => {
      toast.success(`${name || row.defaults.name} saved`);
      void queryClient.invalidateQueries({ queryKey: ["admin", "catalog"] });
      // The admin's own app shows the new names too.
      void queryClient.invalidateQueries({ queryKey: ["catalog"] });
      void queryClient.invalidateQueries({ queryKey: ["admin", "pricing"] });
    },
    onError: (e) => toast.error((e as Error).message),
  });

  const patch: Record<string, unknown> = {};
  if (renamable && name.trim() !== row.name)
    patch.name = name.trim() === row.defaults.name ? null : name.trim();
  if (description.trim() !== row.description)
    patch.description =
      description.trim() === row.defaults.description
        ? null
        : description.trim();
  const dirty = Object.keys(patch).length > 0;
  const customized =
    row.name !== row.defaults.name ||
    row.description !== row.defaults.description;
  const last = row.history[row.history.length - 1];

  const [editing, setEditing] = useState(false);
  const kitInput =
    "h-10 w-full rounded-xl border border-white/10 bg-white/[0.03] px-3 text-[14px] text-[#f4f4f6] placeholder:text-[#9a9aa8] focus:border-white/25 focus:outline-none";

  return (
    <div className={cn("px-5 py-4", !row.enabled && "opacity-70")}>
      <div className="grid items-center gap-4 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)_minmax(0,1.4fr)_auto]">
        <div className="min-w-0">
          <p className="truncate text-[14px] font-semibold text-[#f4f4f6]">
            {row.name}
          </p>
          <p className={cn("truncate", adminType.foot)}>
            {row.id}
            {offering?.provider && <> · by {offering.provider}</>}
            {offering?.internal && <> · internal</>}
            {offering?.kind === "generator" && (
              <>
                {" "}
                · runs on{" "}
                {offering.engines.map((e) => e.name).join(" → ") || "—"}
              </>
            )}
            {studio && <> · {(row as AdminStudio).route}</>}
          </p>
        </div>
        <p className="line-clamp-2 text-[13px] text-[#c9c9d4]">
          {row.description}
        </p>
        <div className="min-w-0">
          <ContentLine row={row} studio={studio} content={content} />
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={save.isPending}
            onClick={() => save.mutate({ enabled: !row.enabled })}
            title={
              row.enabled
                ? "Shown to users: click to hide"
                : "Hidden: click to show"
            }
            className={cn(
              adminType.pill,
              "transition-opacity hover:opacity-80",
              row.enabled
                ? "bg-emerald-500/15 text-emerald-300"
                : "bg-white/[0.06] text-[#c9c9d4]",
            )}
          >
            {row.enabled ? (
              "Visible"
            ) : (
              <>
                <EyeOff className="mr-1 size-3" /> Hidden
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => setEditing((v) => !v)}
            aria-expanded={editing}
            className="flex h-9 items-center rounded-xl border border-white/10 px-3 text-[13px] font-semibold text-[#f4f4f6] hover:bg-white/[0.06]"
          >
            {editing ? "Close" : "Edit"}
          </button>
        </div>
      </div>

      {editing && (
        <div className="mt-4 flex flex-col gap-3 rounded-xl border border-white/[0.08] p-4">
          <div className="grid gap-3 sm:grid-cols-[minmax(0,260px)_minmax(0,1fr)]">
            <div>
              <label className={cn("mb-1.5 block", adminType.label)}>
                Name
              </label>
              {renamable ? (
                <input
                  className={kitInput}
                  value={name}
                  maxLength={40}
                  onChange={(e) => setName(e.target.value)}
                />
              ) : (
                <p
                  className="py-2 text-[14px] font-medium text-[#f4f4f6]"
                  title="Third-party models keep their official names"
                >
                  {row.name}
                </p>
              )}
            </div>
            <div>
              <label className={cn("mb-1.5 block", adminType.label)}>
                Description
              </label>
              <input
                className={kitInput}
                value={description}
                maxLength={200}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
          </div>
          {offering?.kind === "generator" && (
            <p className={adminType.foot}>
              Runs on {offering.engines.map((e) => e.name).join(" → ") || "—"}
              {offering.costFromEngine
                ? " · costs come from it"
                : " · own cost rate"}{" "}
              (never shown to users)
            </p>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <span className={adminType.foot}>
              {last
                ? `Last edited ${when(last.at)}${last.by ? ` by ${last.by}` : ""}`
                : "Using the defaults"}
            </span>
            {CONTENT_PAGES[row.id] && (
              <Link
                href={CONTENT_PAGES[row.id]}
                className="flex items-center gap-1 text-[13px] font-medium text-[#c9c9d4] hover:text-[#f4f4f6]"
              >
                Edit content <ArrowUpRight className="size-3.5" />
              </Link>
            )}
            {offering && !offering.internal && (
              <Link
                href={`/admin/credit-pricing?model=${encodeURIComponent(row.id)}`}
                className="flex items-center gap-1 text-[13px] font-medium text-[#c9c9d4] hover:text-[#f4f4f6]"
              >
                Pricing <ArrowUpRight className="size-3.5" />
              </Link>
            )}
            <div className="ml-auto flex items-center gap-2">
              {customized && (
                <button
                  type="button"
                  disabled={save.isPending}
                  onClick={() =>
                    save.mutate({
                      ...(renamable ? { name: null } : {}),
                      description: null,
                    })
                  }
                  className="flex h-9 items-center gap-1 rounded-xl px-3 text-[13px] font-medium text-[#c9c9d4] hover:bg-white/[0.06] hover:text-[#f4f4f6]"
                >
                  <RotateCcw className="size-3.5" /> Reset to default
                </button>
              )}
              <button
                type="button"
                disabled={!dirty || save.isPending}
                onClick={() => save.mutate(patch)}
                className="flex h-9 items-center gap-1.5 rounded-xl bg-[#f4f4f6] px-3 text-[13px] font-semibold text-[#0b0b0e] hover:bg-white disabled:opacity-40"
              >
                {save.isPending ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <Check className="size-3.5" />
                )}
                Save
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
