"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowDown, ArrowUp, Layers, Loader2, Pencil, Play, Plus, Sparkles, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { AdminPage, PageHeader } from "@/features/admin/components/kit";
import { type as t } from "@/features/admin/components/type";
import { cardClass } from "@/features/admin/components/data-viz/palette";
import { createUpgrade, deleteUpgrade, fetchUpgrades, reorderUpgrades, updateUpgrade } from "./api";
import { blankUpgrade, formatPrice, type Upgrade, type UpgradeInput } from "./types";
import { UpgradeEditor } from "./UpgradeEditor";
import { UpgradeSlideshow } from "./UpgradeSlideshow";

const KEY = ["admin-upgrades"];

/** Admin → Upgrades: features that can be added to smpl, each with a price and slides. */
export function UpgradesAdminPage() {
  const qc = useQueryClient();
  const { data: list, isLoading, error } = useQuery({ queryKey: KEY, queryFn: fetchUpgrades });
  /** null: the list; "new": a new one; otherwise the one being edited. */
  const [editing, setEditing] = useState<Upgrade | "new" | null>(null);
  const [showing, setShowing] = useState<Upgrade | null>(null);

  const refresh = () => qc.invalidateQueries({ queryKey: KEY });
  const onError = (e: Error) => toast.error(e.message);

  const save = useMutation({
    mutationFn: (draft: UpgradeInput) =>
      editing && editing !== "new" ? updateUpgrade(editing.id, draft) : createUpgrade(draft),
    onSuccess: () => {
      toast.success("Saved");
      setEditing(null);
      void refresh();
    },
    onError,
  });
  const remove = useMutation({
    mutationFn: (u: Upgrade) => deleteUpgrade(u.id),
    onSuccess: () => {
      toast.success("Deleted");
      void refresh();
    },
    onError,
  });
  const reorder = useMutation({
    mutationFn: (ids: string[]) => reorderUpgrades(ids),
    onSuccess: (rows) => qc.setQueryData(KEY, rows),
    onError,
  });

  const move = (i: number, dir: -1 | 1) => {
    if (!list) return;
    const ids = list.map((u) => u.id);
    const j = i + dir;
    if (j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j], ids[i]];
    reorder.mutate(ids);
  };

  if (editing) {
    const initial: UpgradeInput =
      editing === "new"
        ? blankUpgrade()
        : {
            name: editing.name,
            summary: editing.summary,
            price: editing.price,
            currency: editing.currency,
            slides: editing.slides,
          };
    return (
      <AdminPage>
        <PageHeader
          title={editing === "new" ? "New upgrade" : `Edit: ${editing.name}`}
          subtitle="Name, price and the slides that explain it. Changes show as soon as you save."
        />
        <UpgradeEditor
          key={editing === "new" ? "new" : editing.id}
          initial={initial}
          saving={save.isPending}
          onSave={(draft) => save.mutate(draft)}
          onCancel={() => setEditing(null)}
        />
      </AdminPage>
    );
  }

  return (
    <AdminPage>
      <PageHeader
        title="Upgrades"
        subtitle="Features that can be added to smpl, each with a price and slides that explain it."
        actions={
          <button
            type="button"
            onClick={() => setEditing("new")}
            className="bg-primary hover:bg-primary/90 flex h-10 items-center gap-2 rounded-lg px-4 text-sm font-semibold text-white"
          >
            <Plus className="size-4" /> New upgrade
          </button>
        }
      />

      {isLoading && <Loader2 className="size-5 animate-spin text-[#9a9aa8]" />}
      {error && <p className="text-sm text-red-400">{(error as Error).message}</p>}
      {list && list.length === 0 && (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-white/10 p-10 text-center">
          <Sparkles className="size-6 text-[#8b6cff]" />
          <p className={t.bodyLg}>No upgrades yet.</p>
          <p className={t.helper}>Add one with a name, a price and a few slides.</p>
        </div>
      )}

      {list && list.length > 0 && (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {list.map((u, i) => (
            <UpgradeCard
              key={u.id}
              upgrade={u}
              first={i === 0}
              last={i === list.length - 1}
              busy={reorder.isPending}
              onShow={() => setShowing(u)}
              onEdit={() => setEditing(u)}
              onMove={(dir) => move(i, dir)}
              onDelete={() => {
                if (confirm(`Delete "${u.name}" and its ${u.slides.length} slides?`)) remove.mutate(u);
              }}
            />
          ))}
        </div>
      )}

      {showing && (
        <UpgradeSlideshow
          name={showing.name}
          price={showing.price}
          currency={showing.currency}
          slides={showing.slides}
          onClose={() => setShowing(null)}
        />
      )}
    </AdminPage>
  );
}

function UpgradeCard({
  upgrade: u,
  first,
  last,
  busy,
  onShow,
  onEdit,
  onMove,
  onDelete,
}: {
  upgrade: Upgrade;
  first: boolean;
  last: boolean;
  busy: boolean;
  onShow: () => void;
  onEdit: () => void;
  onMove: (dir: -1 | 1) => void;
  onDelete: () => void;
}) {
  const cover = u.slides.find((s) => s.imageUrl)?.imageUrl;
  return (
    <article className={cn(cardClass, "flex min-w-0 flex-col overflow-hidden")}>
      <button
        type="button"
        onClick={onShow}
        disabled={!u.slides.length}
        className="group relative aspect-[16/9] w-full overflow-hidden border-b border-white/[0.06] bg-[radial-gradient(ellipse_at_top_left,#2a2147,#131318_70%)] text-left"
        aria-label={`View ${u.name} slides`}
      >
        {cover ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={cover}
            alt=""
            loading="lazy"
            className="h-full w-full object-cover object-left-top opacity-90 transition-transform duration-500 group-hover:scale-[1.02]"
          />
        ) : (
          <div className="flex h-full items-end p-5">
            <p className="line-clamp-3 text-[22px] leading-[1.2] font-[700] tracking-[-0.02em] text-[#f4f4f6]">
              {u.slides[0]?.title || u.name}
            </p>
          </div>
        )}
        {u.slides.length > 0 && (
          <span className="absolute inset-0 flex items-center justify-center bg-black/0 opacity-0 transition-all group-hover:bg-black/40 group-hover:opacity-100">
            <span className="flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-black">
              <Play className="size-4 fill-current" /> View slides
            </span>
          </span>
        )}
      </button>

      <div className="flex flex-1 flex-col gap-3 p-5">
        <div className="flex items-start justify-between gap-3">
          <h3 className={cn(t.cardTitle, "min-w-0")}>{u.name}</h3>
          <span className="shrink-0 rounded-full bg-[#8b6cff]/15 px-3 py-1 text-[15px] font-semibold text-[#d8cfff] tabular-nums">
            {formatPrice(u.price, u.currency)}
          </span>
        </div>
        {u.summary && <p className={cn(t.helper, "line-clamp-4")}>{u.summary}</p>}
        <p className={cn(t.foot, "mt-auto flex items-center gap-1.5")}>
          <Layers className="size-3.5" /> {u.slides.length} {u.slides.length === 1 ? "slide" : "slides"}
        </p>
        <div className="flex flex-wrap items-center gap-1.5 border-t border-white/[0.06] pt-3">
          <button
            type="button"
            onClick={onShow}
            disabled={!u.slides.length}
            className="flex h-8 items-center gap-1.5 rounded-lg bg-white/[0.06] px-3 text-[13px] font-medium text-white hover:bg-white/10 disabled:opacity-40"
          >
            <Play className="size-3.5" /> Slides
          </button>
          <button
            type="button"
            onClick={onEdit}
            className="flex h-8 items-center gap-1.5 rounded-lg px-3 text-[13px] font-medium text-white/70 hover:bg-white/5 hover:text-white"
          >
            <Pencil className="size-3.5" /> Edit
          </button>
          <div className="ml-auto flex items-center gap-1">
            <IconButton label="Move earlier" disabled={first || busy} onClick={() => onMove(-1)}>
              <ArrowUp className="size-3.5" />
            </IconButton>
            <IconButton label="Move later" disabled={last || busy} onClick={() => onMove(1)}>
              <ArrowDown className="size-3.5" />
            </IconButton>
            <IconButton label="Delete" danger onClick={onDelete}>
              <Trash2 className="size-3.5" />
            </IconButton>
          </div>
        </div>
      </div>
    </article>
  );
}

function IconButton({
  label,
  onClick,
  disabled,
  danger,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  danger?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "rounded-md p-1.5 transition-colors disabled:opacity-30",
        danger ? "text-red-300/80 hover:bg-red-500/10 hover:text-red-300" : "text-white/60 hover:bg-white/5 hover:text-white",
      )}
    >
      {children}
    </button>
  );
}
