"use client";

import { useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Check, Film, ImageIcon, Loader2, Music, Pause, Play } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { uploadWithProgress } from "@/features/media/api/upload";
import { uploadReferenceAudio } from "@/features/artist/api/reference-audio";
import type { SlotMedia } from "../recreate-steps";

type Tab = "uploads" | "characters" | "generations" | "liked";
type Item = { url: string; liked?: boolean; label?: string };

const ACCEPT: Record<SlotMedia, string> = {
  image: "image/png,image/jpeg,image/webp",
  video: "video/mp4,video/quicktime,video/webm",
  audio: "audio/mpeg,audio/wav,audio/x-wav,audio/mp4,audio/x-m4a,.mp3,.wav,.m4a",
};
const FORMATS: Record<SlotMedia, string> = { image: "PNG, JPG or WEBP", video: "MP4, MOV or WEBM", audio: "MP3, WAV or M4A" };
const ICON = { image: ImageIcon, video: Film, audio: Music };

async function getJson(url: string) {
  const res = await fetch(url);
  const json = await res.json().catch(() => null);
  if (!res.ok) throw new Error(json?.message ?? "Could not load your files");
  return json?.data ?? json;
}

/** Uploads (reference files), the user's results, liked ones, and (characters) AI Influencer photos. */
async function fetchTab(tab: Tab, media: SlotMedia): Promise<Item[]> {
  if (tab === "uploads") {
    const urls = await getJson(`/api/media/reference-${media === "audio" ? "audios" : `${media}s`}`);
    return (Array.isArray(urls) ? urls : []).filter((u: unknown) => typeof u === "string").map((url: string) => ({ url }));
  }
  const params = new URLSearchParams({ type: media, limit: "60" });
  if (tab === "characters") params.set("model", "smpl-ai-influencer");
  const page = await getJson(`/api/media/me?${params}`);
  const rows: { url: string; liked?: boolean; prompt?: string }[] = Array.isArray(page?.data) ? page.data : [];
  return rows.filter((r) => r.url && (tab !== "liked" || r.liked)).map((r) => ({ url: r.url, liked: r.liked }));
}

/** One step's file: upload one, or pick from the user's own files. */
export function RecreateMediaPicker({
  media,
  value,
  onChange,
  characters,
  hint,
}: {
  media: SlotMedia;
  value: string | null;
  onChange: (url: string) => void;
  /** Offer the user's AI Influencer photos (character steps). */
  characters?: boolean;
  hint?: string;
}) {
  const [tab, setTab] = useState<Tab>("uploads");
  const [uploading, setUploading] = useState<number | null>(null);
  const [dragging, setDragging] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const tabs: { id: Tab; label: string }[] = [
    { id: "uploads", label: "Uploads" },
    ...(characters && media === "image" ? [{ id: "characters" as Tab, label: "AI Influencer" }] : []),
    { id: "generations", label: "Generations" },
    { id: "liked", label: "Liked" },
  ];
  const { data: items = [], isLoading, refetch } = useQuery({
    queryKey: ["recreate-picker", media, tab],
    queryFn: () => fetchTab(tab, media),
    staleTime: 60_000,
  });

  const upload = async (file: File | undefined) => {
    if (!file) return;
    const kind = file.type.split("/")[0];
    if (kind !== media && !(media === "audio" && /\.(mp3|wav|m4a)$/i.test(file.name))) {
      toast.error(`Choose ${media === "audio" ? "an audio" : `a ${media}`} file (${FORMATS[media]}).`);
      return;
    }
    setUploading(0);
    try {
      const url =
        media === "audio" ? await uploadReferenceAudio(file) : await uploadWithProgress(file, { onProgress: setUploading });
      onChange(url);
      setTab("uploads");
      void refetch();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setUploading(null);
    }
  };

  const Icon = ICON[media];
  return (
    <div className="flex flex-col gap-4">
      <button
        type="button"
        onClick={() => input.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          void upload(e.dataTransfer.files?.[0]);
        }}
        disabled={uploading !== null}
        className={cn(
          "flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed px-6 py-8 text-center transition-colors",
          dragging ? "border-white/50 bg-white/[0.06]" : "border-white/15 bg-white/[0.03] hover:border-white/30",
        )}
      >
        <span className="flex size-12 items-center justify-center rounded-full bg-white/10">
          {uploading !== null ? <Loader2 className="size-5 animate-spin" /> : <Icon className="size-5" />}
        </span>
        <span className="text-[16px] font-semibold text-white">
          {uploading !== null ? `Uploading… ${Math.round(uploading * 100)}%` : `Upload ${media === "audio" ? "a song" : `a${media === "image" ? "n image" : " video"}`}`}
        </span>
        <span className="text-[13px] text-white/50">Drag and drop, or click to browse. {FORMATS[media]}</span>
        {hint && <span className="text-[12px] text-white/40">{hint}</span>}
      </button>
      <input ref={input} type="file" accept={ACCEPT[media]} className="hidden" onChange={(e) => void upload(e.target.files?.[0] ?? undefined)} />

      <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={cn(
              "shrink-0 rounded-full px-3.5 py-1.5 text-[13px] font-semibold whitespace-nowrap transition-colors",
              tab === t.id ? "bg-white text-black" : "text-white/60 hover:text-white",
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="flex justify-center py-8">
          <Loader2 className="size-5 animate-spin text-white/50" />
        </div>
      ) : items.length === 0 ? (
        <p className="py-6 text-center text-[13px] text-white/45">Nothing here yet. Upload one above.</p>
      ) : (
        <div className={cn("grid gap-3", media === "audio" ? "grid-cols-2 sm:grid-cols-3" : "grid-cols-3 sm:grid-cols-4")}>
          {items.map((it) => (
            <Tile key={it.url} media={media} url={it.url} selected={value === it.url} onSelect={() => onChange(it.url)} />
          ))}
        </div>
      )}
    </div>
  );
}

function Tile({ media, url, selected, onSelect }: { media: SlotMedia; url: string; selected: boolean; onSelect: () => void }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onSelect}
      onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && onSelect()}
      className={cn(
        "relative cursor-pointer overflow-hidden rounded-xl border bg-white/[0.04]",
        media === "audio" ? "h-28" : "aspect-square",
        selected ? "border-white ring-2 ring-white/60" : "border-white/10 hover:border-white/30",
      )}
    >
      {media === "image" && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt="" loading="lazy" className="h-full w-full object-cover" />
      )}
      {media === "video" && <video src={url} muted preload="metadata" className="h-full w-full object-cover" />}
      {media === "audio" && (
        <>
          <p className="truncate px-3 pt-2.5 text-[12px] font-semibold text-white/85">{decodeURIComponent(url.split("/").pop() ?? "Song").slice(0, 24)}</p>
          <div className="absolute inset-x-3 top-1/2 flex h-6 -translate-y-1/2 items-center gap-[2px]">
            {Array.from({ length: 36 }, (_, i) => (
              <span key={i} className="w-[3px] rounded-full bg-white/35" style={{ height: `${25 + ((i * 37) % 70)}%` }} />
            ))}
          </div>
          <audio ref={audio} src={url} preload="none" onEnded={() => setPlaying(false)} />
          <button
            type="button"
            aria-label={playing ? "Pause" : "Play"}
            onClick={(e) => {
              e.stopPropagation();
              if (playing) audio.current?.pause();
              else void audio.current?.play();
              setPlaying(!playing);
            }}
            className="absolute right-2.5 bottom-2.5 flex size-8 items-center justify-center rounded-full bg-black/70 text-white"
          >
            {playing ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}
          </button>
        </>
      )}
      {selected && (
        <span className="absolute top-2 left-2 flex size-6 items-center justify-center rounded-full bg-white text-black">
          <Check className="size-3.5" />
        </span>
      )}
    </div>
  );
}
