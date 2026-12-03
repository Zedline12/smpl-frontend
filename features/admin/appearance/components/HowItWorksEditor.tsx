"use client";
import { cn } from "@/lib/utils";
import { cardClass } from "@/features/admin/components/data-viz/palette";
import { type as t } from "@/features/admin/components/type";
import { AdminPage, PageHeader } from "@/features/admin/components/kit";

import { useCallback, useEffect, useState } from "react";
import { ChevronUp, ChevronDown, Plus, Trash2, Save, Film } from "lucide-react";
import { MediaManagerDialog } from "@/features/generation/components/prompt/MediaManagerDialog";
import {
  AiModelsEnum,
  IMAGE_MODELS,
  VIDEO_MODELS,
  AUDIO_MODELS,
  STUDIO_MODELS,
} from "@/features/generation/enums/models.enum";
import { offeringName, useCatalog } from "@/features/catalog/catalog";

// ─── types ────────────────────────────────────────────────────────────────────

interface MediaItem {
  src: string;
  label: string;
  highlight: boolean;
}

interface Slide {
  eyebrow: string;
  title: string;
  description: string;
  layout: "single" | "beforeAfter" | "grid";
  thumbnail: string;
  media: MediaItem[];
}

interface HowItWorksConfig {
  models: Partial<Record<string, Slide[]>>;
}

// ─── all models flat list ─────────────────────────────────────────────────────

const ALL_MODELS = [
  ...VIDEO_MODELS,
  ...IMAGE_MODELS,
  ...AUDIO_MODELS,
  ...STUDIO_MODELS,
];

// ─── helpers ─────────────────────────────────────────────────────────────────

function blankSlide(): Slide {
  return {
    eyebrow: "",
    title: "",
    description: "",
    layout: "single",
    thumbnail: "",
    media: [{ src: "", label: "", highlight: false }],
  };
}

function blankMediaItem(): MediaItem {
  return { src: "", label: "", highlight: false };
}

// ─── SlideCard ───────────────────────────────────────────────────────────────

function SlideCard({
  slide,
  index,
  total,
  onChange,
  onRemove,
  onMoveUp,
  onMoveDown,
}: {
  slide: Slide;
  index: number;
  total: number;
  onChange: (s: Slide) => void;
  onRemove: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
}) {
  const [mediaDlgIndex, setMediaDlgIndex] = useState<number | null>(null);

  const set = (patch: Partial<Slide>) => onChange({ ...slide, ...patch });

  const setMedia = (i: number, patch: Partial<MediaItem>) => {
    const updated = slide.media.map((m, idx) =>
      idx === i ? { ...m, ...patch } : m,
    );
    set({ media: updated });
  };

  const addMedia = () => set({ media: [...slide.media, blankMediaItem()] });

  const removeMedia = (i: number) =>
    set({ media: slide.media.filter((_, idx) => idx !== i) });

  return (
    <div className={cn(cardClass, "flex flex-col gap-4 p-5")}>
      {/* slide header */}
      <div className="flex items-center justify-between">
        <span className={t.cardTitle}>Slide {index + 1}</span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onMoveUp}
            disabled={index === 0}
            className="p-1.5 rounded text-[#9a9aa8] hover:text-white disabled:opacity-25 hover:bg-white/5 transition-colors"
          >
            <ChevronUp className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onMoveDown}
            disabled={index === total - 1}
            className="p-1.5 rounded text-[#9a9aa8] hover:text-white disabled:opacity-25 hover:bg-white/5 transition-colors"
          >
            <ChevronDown className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onRemove}
            className="p-1.5 rounded text-red-400 hover:text-red-300 hover:bg-red-500/10 transition-colors ml-1"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* layout selector */}
      <div className="inline-flex w-fit gap-1 rounded-xl border border-white/[0.08] p-1">
        {(["single", "beforeAfter", "grid"] as const).map((l) => (
          <button
            key={l}
            type="button"
            onClick={() => set({ layout: l })}
            className={cn(
              "rounded-lg px-3 py-1.5 text-[14px] font-medium transition-colors",
              slide.layout === l
                ? "bg-white/[0.08] text-[#f4f4f6]"
                : "text-[#c9c9d4] hover:text-[#f4f4f6]",
            )}
          >
            {l === "single"
              ? "Single"
              : l === "beforeAfter"
                ? "Before/After"
                : "Grid (4)"}
          </button>
        ))}
      </div>

      {/* text fields */}
      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1">
          <label className={t.label}>Eyebrow</label>
          <input
            value={slide.eyebrow}
            onChange={(e) => set({ eyebrow: e.target.value })}
            placeholder="THE IDEA"
            className="h-10 rounded-xl border border-white/10 bg-white/[0.03] px-3 text-[14px] text-[#f4f4f6] placeholder:text-[#9a9aa8] focus:border-white/25 focus:outline-none"
          />
        </div>
        <div className="flex flex-col gap-1">
          <label className={t.label}>Title</label>
          <input
            value={slide.title}
            onChange={(e) => set({ title: e.target.value })}
            placeholder="ONE VIDEO, MANY VERSIONS"
            className="h-10 rounded-xl border border-white/10 bg-white/[0.03] px-3 text-[14px] text-[#f4f4f6] placeholder:text-[#9a9aa8] focus:border-white/25 focus:outline-none"
          />
        </div>
      </div>

      <div className="flex flex-col gap-1">
        <label className={t.label}>Description</label>
        <textarea
          value={slide.description}
          onChange={(e) => set({ description: e.target.value })}
          rows={2}
          placeholder="Upload any video and remake it…"
          className="resize-none py-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 text-[14px] text-[#f4f4f6] placeholder:text-[#9a9aa8] focus:border-white/25 focus:outline-none"
        />
      </div>

      {/* media items */}
      <div className="flex flex-col gap-2">
        <p className={t.label}>Media</p>
        {slide.media.map((item, i) => (
          <div
            key={i}
            className="flex flex-col gap-2 rounded-xl border border-white/[0.08] p-3"
          >
            <div className="flex items-start gap-2">
              <div className="flex-1 flex flex-col gap-1">
                <input
                  value={item.src}
                  onChange={(e) => setMedia(i, { src: e.target.value })}
                  placeholder="https://pub-…/video.mp4"
                  className="h-9 w-full text-[13px] rounded-xl border border-white/10 bg-white/[0.03] px-3 text-[14px] text-[#f4f4f6] placeholder:text-[#9a9aa8] focus:border-white/25 focus:outline-none"
                />
              </div>
              <button
                type="button"
                onClick={() => setMediaDlgIndex(i)}
                className="flex items-center gap-1 px-2 py-2 rounded-lg border border-white/10 text-white/50 hover:text-white hover:border-white/25 text-xs transition-colors flex-shrink-0"
                title="Pick from media manager"
              >
                <Film className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => removeMedia(i)}
                className="p-2 rounded-lg text-red-400/70 hover:text-red-400 hover:bg-red-500/10 transition-colors flex-shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="flex items-center gap-3">
              <input
                value={item.label}
                onChange={(e) => setMedia(i, { label: e.target.value })}
                placeholder="Label (optional)"
                className="h-9 flex-1 text-[13px] rounded-xl border border-white/10 bg-white/[0.03] px-3 text-[14px] text-[#f4f4f6] placeholder:text-[#9a9aa8] focus:border-white/25 focus:outline-none"
              />
              <label className="flex items-center gap-1.5 text-xs text-white/50 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={item.highlight}
                  onChange={(e) => setMedia(i, { highlight: e.target.checked })}
                  className="accent-[#7c5cff]"
                />
                Highlight
              </label>
            </div>
          </div>
        ))}
        <button
          type="button"
          onClick={addMedia}
          className="flex items-center gap-1.5 text-xs text-[#9a9aa8] hover:text-white transition-colors self-start"
        >
          <Plus className="w-3.5 h-3.5" />
          Add media item
        </button>
      </div>

      {mediaDlgIndex !== null && (
        <MediaManagerDialog
          open
          onOpenChange={(o) => !o && setMediaDlgIndex(null)}
          mediaType="video"
          maxSelections={1}
          onSelect={(urls) => {
            if (urls[0]) setMedia(mediaDlgIndex, { src: urls[0] });
            setMediaDlgIndex(null);
          }}
        />
      )}
    </div>
  );
}

// ─── HowItWorksEditor ────────────────────────────────────────────────────────

export function HowItWorksEditor() {
  // Names follow the catalog (admin renames).
  useCatalog();
  const [config, setConfig] = useState<HowItWorksConfig>({ models: {} });
  const [selectedModel, setSelectedModel] = useState<string>(
    AiModelsEnum.SMPL_GENSU,
  );
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [saveMsg, setSaveMsg] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/admin/appearance/how-it-works")
      .then((r) => r.json())
      .then((d) => setConfig(d));
  }, []);

  const slides: Slide[] = config.models[selectedModel] ?? [];

  const updateSlides = useCallback(
    (next: Slide[]) => {
      setConfig((c) => ({ models: { ...c.models, [selectedModel]: next } }));
      setDirty(true);
    },
    [selectedModel],
  );

  const addSlide = () => updateSlides([...slides, blankSlide()]);

  const updateSlide = (i: number, s: Slide) =>
    updateSlides(slides.map((sl, idx) => (idx === i ? s : sl)));

  const removeSlide = (i: number) =>
    updateSlides(slides.filter((_, idx) => idx !== i));

  const moveSlide = (i: number, dir: -1 | 1) => {
    const next = [...slides];
    const j = i + dir;
    if (j < 0 || j >= next.length) return;
    [next[i], next[j]] = [next[j], next[i]];
    updateSlides(next);
  };

  const save = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/admin/appearance/how-it-works", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(config),
      });
      if (res.ok) {
        setDirty(false);
        setSaveMsg("Saved!");
        setTimeout(() => setSaveMsg(null), 2000);
      }
    } finally {
      setSaving(false);
    }
  };

  const modelName = offeringName(
    selectedModel,
    ALL_MODELS.find((m) => m.id === selectedModel)?.name ?? selectedModel,
  );

  return (
    <AdminPage>
      <PageHeader
        title="How It Works"
        subtitle="The slides shown in each model's “How it works”."
        actions={
          <div className="flex items-center gap-3">
            {dirty && (
              <span className="text-[13px] text-amber-300">
                Unsaved changes
              </span>
            )}
            {saveMsg && (
              <span className="text-[13px] text-emerald-300">{saveMsg}</span>
            )}
            <button
              type="button"
              onClick={save}
              disabled={saving}
              className="flex h-10 items-center gap-1.5 rounded-xl bg-[#f4f4f6] px-4 text-[14px] font-semibold text-[#0b0b0e] hover:bg-white disabled:opacity-60"
            >
              <Save className="size-4" />
              {saving ? "Saving…" : "Save"}
            </button>
          </div>
        }
      />
      <div className="grid items-start gap-4 lg:grid-cols-[260px_minmax(0,1fr)]">
        <nav
          aria-label="Models"
          className={cn(cardClass, "flex flex-col gap-0.5 p-3")}
        >
          <p className={cn("px-3 pt-1 pb-2", t.label)}>Models</p>
          {ALL_MODELS.map((m) => {
            const count = config.models[m.id]?.length ?? 0;
            const isActive = selectedModel === m.id;
            return (
              <button
                key={m.id}
                type="button"
                aria-pressed={isActive}
                onClick={() => setSelectedModel(m.id)}
                className={cn(
                  "flex items-center justify-between rounded-xl px-3 py-2 text-left text-[14px] font-medium transition-colors",
                  isActive
                    ? "bg-white/[0.08] text-[#f4f4f6]"
                    : "text-[#c9c9d4] hover:text-[#f4f4f6]",
                )}
              >
                <span className="truncate">{offeringName(m.id, m.name)}</span>
                <span className="ml-2 flex-shrink-0 text-[12px] tabular-nums text-[#9a9aa8]">
                  {count > 0 ? count : "—"}
                </span>
              </button>
            );
          })}
        </nav>

        <div className="flex min-w-0 flex-col gap-4">
          <div>
            <p className={t.cardTitle}>{modelName}</p>
            <p className={t.helper}>
              {slides.length} slide{slides.length !== 1 ? "s" : ""}
            </p>
          </div>

          <div className="flex flex-col gap-4">
            {slides.map((slide, i) => (
              <SlideCard
                key={i}
                slide={slide}
                index={i}
                total={slides.length}
                onChange={(s) => updateSlide(i, s)}
                onRemove={() => removeSlide(i)}
                onMoveUp={() => moveSlide(i, -1)}
                onMoveDown={() => moveSlide(i, 1)}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={addSlide}
            className="flex h-10 items-center gap-2 self-start rounded-xl border border-dashed border-white/15 px-4 text-[14px] font-semibold text-[#c9c9d4] hover:border-white/30 hover:text-[#f4f4f6]"
          >
            <Plus className="w-4 h-4" />
            Add slide
          </button>
        </div>
      </div>
    </AdminPage>
  );
}
