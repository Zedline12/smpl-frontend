"use client";

import { useState } from "react";
import { toast } from "sonner";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  Film,
  Image as ImageIcon,
  Loader2,
  Plus,
  RotateCcw,
  Trash2,
} from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";
import { Panel } from "@/features/admin/components/kit";
import { cardClass } from "@/features/admin/components/data-viz/palette";
import { type as t } from "@/features/admin/components/type";
import type { HowItWorksSlide } from "@/components/HowItWorks";
import { MediaManagerDialog } from "@/features/generation/components/prompt/MediaManagerDialog";
import { DEFAULT_THUMBNAILS } from "@/features/catalog/catalog";
import { HOW_IT_WORKS_MAP } from "@/features/generation/data/how-it-works";
import { AvatarDialog } from "@/features/ads-studio/components/library/AvatarsWorkspace";
import {
  useAdminAvatarsQuery,
  useCreateAdminAvatar,
  useDeleteAdminAvatar,
  useReorderAdminAvatars,
  useUpdateAdminAvatar,
} from "@/features/ads-studio/hooks/use-ads-library";
import type { AdminAvatar } from "@/features/ads-studio/types";
import { useSaveEntry, when, type AdminOffering, type AdminStudio } from "./api";
import { btn, field, overlayChip, Thumb } from "./parts";

// ─── Name and description ─────────────────────────────────────────────────────

/** Name (renamable ones only) and description, each back to its default with one click. */
export function DetailsPanel({ row, studio }: { row: AdminOffering | AdminStudio; studio?: boolean }) {
  const save = useSaveEntry(studio ? "studio" : "offering", row.id);
  const offering = studio ? null : (row as AdminOffering);
  const renamable = studio || !!offering?.renamable;
  const [name, setName] = useState(row.name);
  const [description, setDescription] = useState(row.description);

  const patch: Record<string, string | null> = {};
  if (renamable && name.trim() !== row.name) patch.name = name.trim() === row.defaults.name ? null : name.trim();
  if (description.trim() !== row.description)
    patch.description = description.trim() === row.defaults.description ? null : description.trim();
  const dirty = Object.keys(patch).length > 0;
  const customized = row.name !== row.defaults.name || row.description !== row.defaults.description;
  const last = row.history[row.history.length - 1];

  const reset = () => {
    setName(row.defaults.name);
    setDescription(row.defaults.description);
    save.mutate({ ...(renamable ? { name: null } : {}), description: null }, { onSuccess: () => toast.success("Back to the defaults") });
  };

  return (
    <Panel
      title="Name and description"
      subtitle={
        renamable
          ? "Shown everywhere users see it. The id never changes."
          : "Third-party models keep their official names; the description is ours."
      }
    >
      <div className="flex flex-col gap-4">
        <div className="grid gap-4 sm:grid-cols-[minmax(0,280px)_minmax(0,1fr)]">
          <label className="flex flex-col gap-1.5">
            <span className={t.label}>Name</span>
            {renamable ? (
              <input className={field} value={name} maxLength={40} onChange={(e) => setName(e.target.value)} />
            ) : (
              <span className="flex h-10 items-center text-[14px] font-medium text-[#f4f4f6]">{row.name}</span>
            )}
          </label>
          <label className="flex flex-col gap-1.5">
            <span className={t.label}>Description</span>
            <input className={field} value={description} maxLength={200} onChange={(e) => setDescription(e.target.value)} />
          </label>
        </div>
        <div className="flex flex-wrap items-center gap-2 border-t border-white/[0.06] pt-4">
          <span className={t.foot}>
            {last ? `Last edited ${when(last.at)}${last.by ? ` by ${last.by}` : ""}` : "Using the defaults"}
          </span>
          <div className="ml-auto flex items-center gap-2">
            {customized && (
              <button type="button" disabled={save.isPending} onClick={reset} className={btn.ghost}>
                <RotateCcw className="size-3.5" /> Reset to default
              </button>
            )}
            <button
              type="button"
              disabled={!dirty || save.isPending}
              onClick={() => save.mutate(patch, { onSuccess: () => toast.success("Saved") })}
              className={btn.primary}
            >
              {save.isPending ? <Loader2 className="size-3.5 animate-spin" /> : <Check className="size-3.5" />}
              Save
            </button>
          </div>
        </div>
      </div>
    </Panel>
  );
}

// ─── Thumbnail ─────────────────────────────────────────────────────────────────

/** The looping video or image on the model's card in Create. */
export function ThumbnailPanel({ offering }: { offering: AdminOffering }) {
  const save = useSaveEntry("offering", offering.id);
  const [picker, setPicker] = useState<"video" | "image" | null>(null);
  const fallback = DEFAULT_THUMBNAILS[offering.id] ?? null;
  const shown = offering.thumbnail ?? fallback;
  const status = offering.thumbnail ? "Custom" : fallback ? "Default" : "None: the model's icon shows";

  return (
    <Panel
      title="Thumbnail"
      subtitle="The looping video or image on this model's card in the Create sidebar. Users see changes within a couple of minutes."
    >
      <div className="grid gap-5 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)]">
        <Thumb id={offering.id} name={offering.name} thumbnail={shown} className="aspect-[16/9] w-full rounded-2xl">
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
          <div className="absolute right-4 bottom-3 left-4 flex items-end justify-between gap-2">
            <p className="truncate text-[15px] font-bold text-[var(--purple-300)]">{offering.name}</p>
            {save.isPending && <Loader2 className="size-4 shrink-0 animate-spin text-white/70" />}
          </div>
        </Thumb>
        <div className="flex flex-col gap-4">
          <dl className="grid grid-cols-2 gap-4">
            <div>
              <dt className={t.label}>Showing</dt>
              <dd className="mt-1 text-[14px] font-medium text-[#f4f4f6]">{status}</dd>
            </div>
            <div>
              <dt className={t.label}>Type</dt>
              <dd className="mt-1 text-[14px] font-medium text-[#f4f4f6] capitalize">{shown?.type ?? "—"}</dd>
            </div>
          </dl>
          {shown && <p className={cn("truncate", t.foot)} title={shown.url}>{shown.url}</p>}
          <div className="mt-auto flex flex-wrap gap-2">
            <button type="button" className={btn.secondary} disabled={save.isPending} onClick={() => setPicker("video")}>
              <Film className="size-3.5" /> Pick a video
            </button>
            <button type="button" className={btn.secondary} disabled={save.isPending} onClick={() => setPicker("image")}>
              <ImageIcon className="size-3.5" /> Pick an image
            </button>
            {offering.thumbnail && (
              <button
                type="button"
                className={btn.ghost}
                disabled={save.isPending}
                onClick={() => save.mutate({ thumbnail: null }, { onSuccess: () => toast.success("Back to the default") })}
              >
                <RotateCcw className="size-3.5" /> Back to the default
              </button>
            )}
          </div>
        </div>
      </div>

      <MediaManagerDialog
        key={picker ?? "closed"}
        open={picker !== null}
        onOpenChange={(open) => !open && setPicker(null)}
        mediaType={picker ?? "video"}
        maxSelections={1}
        selectedImage={shown?.type === picker ? shown.url : undefined}
        onSelect={(urls) => {
          const type = picker;
          setPicker(null);
          if (urls[0] && type)
            save.mutate({ thumbnail: { type, url: urls[0] } }, { onSuccess: () => toast.success("Thumbnail saved") });
        }}
      />
    </Panel>
  );
}

// ─── How it works ──────────────────────────────────────────────────────────────

const MAX_SLIDES = 8;
const MAX_MEDIA = 4;
const LAYOUTS = [
  { id: "single", label: "Single" },
  { id: "beforeAfter", label: "Before / After" },
  { id: "grid", label: "Grid" },
] as const;

const blankSlide = (): HowItWorksSlide => ({
  eyebrow: "",
  title: "",
  description: "",
  layout: "single",
  thumbnail: "",
  media: [{ src: "", label: "", highlight: false }],
});

/** The slides behind the model's "How it works" button. Saved with the model; empty hides the button. */
export function HowItWorksPanel({ offering }: { offering: AdminOffering }) {
  const save = useSaveEntry("offering", offering.id);
  const builtIn = HOW_IT_WORKS_MAP[offering.id] ?? null;
  const initial = offering.howItWorks ?? builtIn ?? [];
  const [slides, setSlides] = useState<HowItWorksSlide[]>(initial);
  const [dirty, setDirty] = useState(false);

  const update = (next: HowItWorksSlide[]) => {
    setSlides(next);
    setDirty(true);
  };
  const move = (i: number, dir: -1 | 1) => {
    const next = [...slides];
    [next[i], next[i + dir]] = [next[i + dir], next[i]];
    update(next);
  };

  const problems = slides.flatMap((s, i) => {
    const out: string[] = [];
    if (!s.title.trim()) out.push(`Slide ${i + 1} needs a title`);
    if (!s.media.some((m) => m.src.trim())) out.push(`Slide ${i + 1} needs a video or image`);
    if (s.media.some((m) => m.src.trim() && !/^https:\/\//.test(m.src.trim())))
      out.push(`Slide ${i + 1}: links must start with https://`);
    return out;
  });

  const submit = () => {
    const clean = slides.map((s) => ({
      ...s,
      eyebrow: s.eyebrow.trim(),
      title: s.title.trim(),
      description: s.description.trim(),
      media: s.media
        .filter((m) => m.src.trim())
        .map((m) => ({ src: m.src.trim(), label: (m.label ?? "").trim(), highlight: !!m.highlight })),
    }));
    // No slides saved means "use the built-in ones" (none for most models).
    if (!clean.length) return resetToBuiltIn();
    save.mutate(
      { howItWorks: clean },
      {
        onSuccess: () => {
          setDirty(false);
          toast.success("How It Works saved");
        },
      },
    );
  };

  function resetToBuiltIn() {
    save.mutate(
      { howItWorks: null },
      {
        onSuccess: () => {
          setSlides(builtIn ?? []);
          setDirty(false);
          toast.success(builtIn ? "Back to the built-in slides" : "How It Works cleared");
        },
      },
    );
  }

  const source = offering.howItWorks ? "Saved here" : builtIn ? "Built-in slides" : "None";

  return (
    <div className="flex flex-col gap-4">
      <Panel
        title="How it works"
        subtitle="The slides behind this model's “How it works” button in Create. With no slides, the button is hidden."
        action={
          <div className="flex shrink-0 items-center gap-2">
            {offering.howItWorks && (
              <button type="button" className={btn.ghost} disabled={save.isPending} onClick={resetToBuiltIn}>
                <RotateCcw className="size-3.5" /> {builtIn ? "Built-in slides" : "Clear"}
              </button>
            )}
            <button type="button" className={btn.primary} disabled={!dirty || problems.length > 0 || save.isPending} onClick={submit}>
              {save.isPending ? <Loader2 className="size-3.5 animate-spin" /> : <Check className="size-3.5" />}
              Save
            </button>
          </div>
        }
      >
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span className={t.foot}>
            <span className="font-semibold text-[#f4f4f6]">{slides.length}</span> of {MAX_SLIDES} slides · {source}
          </span>
          {dirty && <span className="text-[12px] font-medium text-amber-300">Unsaved changes</span>}
          {dirty && problems[0] && <span className="text-[12px] text-red-300">{problems[0]}</span>}
        </div>
      </Panel>

      {slides.map((slide, i) => (
        <SlideEditor
          key={i}
          slide={slide}
          index={i}
          total={slides.length}
          onChange={(s) => update(slides.map((x, j) => (j === i ? s : x)))}
          onRemove={() => update(slides.filter((_, j) => j !== i))}
          onMove={(dir) => move(i, dir)}
        />
      ))}

      <button
        type="button"
        disabled={slides.length >= MAX_SLIDES}
        onClick={() => update([...slides, blankSlide()])}
        className="flex h-11 items-center justify-center gap-2 rounded-2xl border border-dashed border-white/15 text-[14px] font-semibold text-[#c9c9d4] hover:border-white/30 hover:text-[#f4f4f6] disabled:opacity-40"
      >
        <Plus className="size-4" /> Add slide
      </button>
    </div>
  );
}

function SlideEditor({
  slide,
  index,
  total,
  onChange,
  onRemove,
  onMove,
}: {
  slide: HowItWorksSlide;
  index: number;
  total: number;
  onChange: (s: HowItWorksSlide) => void;
  onRemove: () => void;
  onMove: (dir: -1 | 1) => void;
}) {
  const [picking, setPicking] = useState<number | null>(null);
  const set = (patch: Partial<HowItWorksSlide>) => onChange({ ...slide, ...patch });
  const setMedia = (i: number, patch: Partial<HowItWorksSlide["media"][number]>) =>
    set({ media: slide.media.map((m, j) => (j === i ? { ...m, ...patch } : m)) });
  const isImage = (src: string) => /\.(png|jpe?g|webp|gif|avif)(\?|$)/i.test(src);

  return (
    <section className={cn(cardClass, "flex flex-col gap-4 p-5")}>
      <div className="flex flex-wrap items-center gap-3">
        <span className="flex size-7 items-center justify-center rounded-lg bg-white/[0.08] text-[13px] font-semibold text-[#f4f4f6] tabular-nums">
          {index + 1}
        </span>
        <p className={cn("min-w-0 flex-1 truncate", t.cardTitle)}>{slide.title || "Untitled slide"}</p>
        <div className="inline-flex gap-1 rounded-xl border border-white/[0.08] p-1">
          {LAYOUTS.map((l) => (
            <button
              key={l.id}
              type="button"
              aria-pressed={slide.layout === l.id}
              onClick={() => set({ layout: l.id })}
              className={cn(
                "rounded-lg px-2.5 py-1 text-[13px] font-medium transition-colors",
                slide.layout === l.id ? "bg-white/[0.08] text-[#f4f4f6]" : "text-[#c9c9d4] hover:text-[#f4f4f6]",
              )}
            >
              {l.label}
            </button>
          ))}
        </div>
        <div className="flex items-center">
          <button type="button" aria-label="Move up" className={btn.icon} disabled={index === 0} onClick={() => onMove(-1)}>
            <ChevronUp className="size-4" />
          </button>
          <button type="button" aria-label="Move down" className={btn.icon} disabled={index === total - 1} onClick={() => onMove(1)}>
            <ChevronDown className="size-4" />
          </button>
          <button type="button" aria-label="Remove slide" className={cn(btn.icon, "hover:text-red-300")} onClick={onRemove}>
            <Trash2 className="size-4" />
          </button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-[minmax(0,200px)_minmax(0,1fr)]">
        <label className="flex flex-col gap-1.5">
          <span className={t.label}>Eyebrow</span>
          <input className={field} value={slide.eyebrow} maxLength={40} placeholder="THE IDEA" onChange={(e) => set({ eyebrow: e.target.value })} />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className={t.label}>Title</span>
          <input className={field} value={slide.title} maxLength={80} placeholder="One video, many versions" onChange={(e) => set({ title: e.target.value })} />
        </label>
      </div>
      <label className="flex flex-col gap-1.5">
        <span className={t.label}>Description</span>
        <textarea
          className={cn(field, "h-auto resize-none py-2")}
          rows={2}
          maxLength={300}
          value={slide.description}
          placeholder="Upload any video and remake it…"
          onChange={(e) => set({ description: e.target.value })}
        />
      </label>

      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <span className={t.label}>Media</span>
          <span className={t.foot}>
            {slide.layout === "grid" ? "Up to 4" : slide.layout === "beforeAfter" ? "Before, then after" : "One is enough"}
          </span>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {slide.media.map((m, i) => (
            <div key={i} className="flex gap-3 rounded-xl border border-white/[0.08] p-2.5">
              <button
                type="button"
                onClick={() => setPicking(i)}
                className="relative size-16 shrink-0 overflow-hidden rounded-lg bg-white/[0.04] text-[#9a9aa8] hover:text-[#f4f4f6]"
                aria-label="Pick media"
              >
                {m.src ? (
                  isImage(m.src) ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={m.src} alt="" className="absolute inset-0 h-full w-full object-cover" />
                  ) : (
                    <video src={m.src} muted playsInline preload="metadata" className="absolute inset-0 h-full w-full object-cover" />
                  )
                ) : (
                  <Film className="mx-auto size-5" />
                )}
              </button>
              <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <input
                  className={cn(field, "h-8 text-[13px]")}
                  value={m.src}
                  placeholder="https://…/clip.mp4"
                  onChange={(e) => setMedia(i, { src: e.target.value })}
                />
                <div className="flex items-center gap-2">
                  <input
                    className={cn(field, "h-8 text-[13px]")}
                    value={m.label ?? ""}
                    maxLength={30}
                    placeholder="Label"
                    onChange={(e) => setMedia(i, { label: e.target.value })}
                  />
                  <label className="flex shrink-0 cursor-pointer items-center gap-1 text-[12px] text-[#9a9aa8] select-none">
                    <input
                      type="checkbox"
                      checked={!!m.highlight}
                      onChange={(e) => setMedia(i, { highlight: e.target.checked })}
                      className="accent-[#7c5cff]"
                    />
                    Highlight
                  </label>
                  <button
                    type="button"
                    aria-label="Remove media"
                    className={cn(btn.icon, "size-7 shrink-0 hover:text-red-300")}
                    onClick={() => set({ media: slide.media.filter((_, j) => j !== i) })}
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
          {slide.media.length < MAX_MEDIA && (
            <button
              type="button"
              onClick={() => set({ media: [...slide.media, { src: "", label: "", highlight: false }] })}
              className="flex min-h-[86px] items-center justify-center gap-1.5 rounded-xl border border-dashed border-white/12 text-[13px] font-medium text-[#9a9aa8] hover:border-white/25 hover:text-[#f4f4f6]"
            >
              <Plus className="size-3.5" /> Add media
            </button>
          )}
        </div>
      </div>

      {picking !== null && (
        <MediaManagerDialog
          open
          onOpenChange={(o) => !o && setPicking(null)}
          mediaType="video"
          maxSelections={1}
          onSelect={(urls) => {
            if (urls[0]) setMedia(picking, { src: urls[0] });
            setPicking(null);
          }}
        />
      )}
    </section>
  );
}

// ─── Ads Studio avatars ────────────────────────────────────────────────────────

/** The preset avatars users pick under "Our avatars" in Ads Studio. */
export function AvatarsPanel() {
  const { data: avatars = [], isFetched } = useAdminAvatarsQuery();
  const create = useCreateAdminAvatar();
  const update = useUpdateAdminAvatar();
  const remove = useDeleteAdminAvatar();
  const reorder = useReorderAdminAvatars();
  const [adding, setAdding] = useState<number | null>(null);
  const [deleting, setDeleting] = useState<AdminAvatar | null>(null);
  const [names, setNames] = useState<Record<string, string>>({});
  const shown = avatars.filter((a) => a.isActive).length;

  const move = (index: number, dir: -1 | 1) => {
    const ids = avatars.map((a) => a.id);
    [ids[index], ids[index + dir]] = [ids[index + dir], ids[index]];
    reorder.mutate(ids);
  };
  const saveName = (avatar: AdminAvatar) => {
    const name = names[avatar.id]?.trim();
    if (!name || name === avatar.name) return;
    update.mutate({ id: avatar.id, body: { name } });
  };

  return (
    <Panel
      title="Preset avatars"
      subtitle="The “Our avatars” users can pick in Ads Studio. Hidden ones stay out of the list; the order here is the order users see."
      action={
        <button type="button" className={cn(btn.primary, "shrink-0")} onClick={() => setAdding(Date.now())}>
          <Plus className="size-3.5" /> Add avatar
        </button>
      }
    >
      <p className={cn("mb-4", t.foot)}>
        <span className="font-semibold text-[#f4f4f6]">{shown}</span> shown · {avatars.length - shown} hidden
      </p>
      {!isFetched ? (
        <div className="flex h-32 items-center justify-center gap-2 text-[14px] text-[#9a9aa8]">
          <Loader2 className="size-4 animate-spin" /> Loading…
        </div>
      ) : avatars.length === 0 ? (
        <p className={cn("rounded-xl border border-dashed border-white/10 py-12 text-center", t.helper)}>No preset avatars yet.</p>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-3.5">
          {avatars.map((avatar, i) => (
            <div key={avatar.id} className={cn("flex flex-col gap-2", !avatar.isActive && "opacity-55")}>
              <div className="relative overflow-hidden rounded-[14px] border border-white/[0.08]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img loading="lazy" decoding="async" src={avatar.imageUrl} alt={avatar.name} className="aspect-[3/4] w-full object-cover" />
                <span className={cn(overlayChip, "absolute top-2 left-2 text-[#c9c9d4] tabular-nums")}>#{i + 1}</span>
                {!avatar.isActive && (
                  <span className={cn(overlayChip, "absolute top-2 right-2 text-[#c9c9d4]")}>
                    <EyeOff className="size-3" /> Hidden
                  </span>
                )}
                <div className="absolute inset-x-2 bottom-2 flex items-center gap-0.5 rounded-[10px] bg-[rgba(11,11,14,0.78)] p-1 backdrop-blur">
                  <button type="button" aria-label="Move left" disabled={i === 0} onClick={() => move(i, -1)} className={cn(btn.icon, "size-7")}>
                    <ArrowLeft className="size-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Move right"
                    disabled={i === avatars.length - 1}
                    onClick={() => move(i, 1)}
                    className={cn(btn.icon, "size-7")}
                  >
                    <ArrowRight className="size-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label={avatar.isActive ? "Hide" : "Show"}
                    title={avatar.isActive ? "Shown to users: click to hide" : "Hidden: click to show"}
                    onClick={() => update.mutate({ id: avatar.id, body: { isActive: !avatar.isActive } })}
                    className="flex h-7 flex-1 items-center justify-center gap-1 rounded-lg text-[12px] font-semibold text-[#c9c9d4] hover:bg-white/[0.08] hover:text-[#f4f4f6]"
                  >
                    {avatar.isActive ? <Eye className="size-3.5" /> : <EyeOff className="size-3.5" />}
                    {avatar.isActive ? "Hide" : "Show"}
                  </button>
                  <button type="button" aria-label="Delete" onClick={() => setDeleting(avatar)} className={cn(btn.icon, "size-7 text-red-300/80 hover:text-red-300")}>
                    <Trash2 className="size-3.5" />
                  </button>
                </div>
              </div>
              <input
                value={names[avatar.id] ?? avatar.name}
                onChange={(e) => setNames((n) => ({ ...n, [avatar.id]: e.target.value }))}
                onBlur={() => saveName(avatar)}
                onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
                maxLength={80}
                aria-label="Avatar name"
                className={cn(field, "h-8 text-[13px]")}
              />
            </div>
          ))}
        </div>
      )}

      {adding !== null && (
        <AvatarDialog
          key={adding}
          open
          title="Add a preset avatar"
          description="Shown to every user under “Our avatars” in Ads Studio."
          saving={create.isPending}
          onSave={(body) => create.mutate(body, { onSuccess: () => setAdding(null) })}
          onClose={() => setAdding(null)}
        />
      )}

      <AlertDialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {deleting?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              It disappears from every user&apos;s avatar list. To keep it but stop showing it, hide it instead.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (deleting) remove.mutate(deleting.id);
                setDeleting(null);
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Panel>
  );
}
