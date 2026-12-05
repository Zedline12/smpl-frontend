"use client";

import {
  AudioLines,
  Film,
  Image as ImageIcon,
  Palette,
  ScanSearch,
  Scissors,
  X,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { LiveItem } from "./types";

const ICONS: Record<string, LucideIcon> = {
  clipping: Scissors,
  brand: Palette,
  "video-analysis": ScanSearch,
  video: Film,
  audio: AudioLines,
  image: ImageIcon,
};

/** What the item made (or that it failed), as an icon. */
function ItemIcon({ item }: { item: LiveItem }) {
  const name =
    item.status !== "success" ? "failed" : item.kind === "job" ? (item.type ?? "image") : item.kind;
  if (name === "failed") return <XCircle className="size-4" />;
  const Icon = ICONS[name] ?? ImageIcon;
  return <Icon className="size-4" />;
}

interface Props {
  item: LiveItem;
  title: string;
  body?: string;
  /** How long the toast stays, for the bar along the bottom. */
  durationMs: number;
  onView: () => void;
  onClose: () => void;
}

/** The "ready / failed" toast, in the style of the jobs menu and the bell. */
export function FinishedToast({ item, title, body, durationMs, onView, onClose }: Props) {
  const ok = item.status === "success";
  const refunded = !ok && item.refunded;

  return (
    <div
      role="status"
      className="group relative w-[356px] max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-white/10 bg-[#141518] p-3 shadow-[0_12px_40px_rgba(0,0,0,0.55)]"
    >
      <style>{"@keyframes smpl-toast-bar{from{transform:scaleX(1)}to{transform:scaleX(0)}}"}</style>
      <div className="flex items-start gap-3">
        <span
          className={cn(
            "flex size-9 shrink-0 items-center justify-center rounded-full",
            ok ? "bg-primary/15 text-primary" : "bg-red-500/15 text-red-400",
          )}
        >
          <ItemIcon item={item} />
        </span>

        <div className="min-w-0 flex-1 pt-0.5">
          <p className="truncate pr-5 text-[13px] font-semibold text-white">{title}</p>
          {body && <p className="mt-0.5 line-clamp-2 text-[12px] leading-snug text-white/55">{body}</p>}
          {(item.failedCode || refunded) && (
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              {item.failedCode && (
                <span className="rounded-md bg-white/[0.06] px-1.5 py-0.5 font-mono text-[10px] text-white/50">
                  {item.failedCode}
                </span>
              )}
              {refunded && (
                <span className="rounded-md bg-amber-400/10 px-1.5 py-0.5 text-[10px] font-medium text-amber-300">
                  Credits refunded
                </span>
              )}
            </div>
          )}
          <button
            type="button"
            onClick={onView}
            className={cn(
              "mt-2.5 h-7 cursor-pointer rounded-full px-3 text-[12px] font-semibold transition-colors",
              ok
                ? "bg-primary hover:bg-primary/85 text-white"
                : "border border-white/15 text-white/85 hover:bg-white/[0.06]",
            )}
          >
            View
          </button>
        </div>
      </div>

      <button
        type="button"
        onClick={onClose}
        aria-label="Dismiss"
        className="absolute top-2.5 right-2.5 flex size-6 cursor-pointer items-center justify-center rounded-full text-white/40 transition-colors hover:bg-white/[0.08] hover:text-white"
      >
        <X className="size-3.5" />
      </button>

      <span
        aria-hidden
        className={cn(
          "absolute inset-x-0 bottom-0 h-0.5 origin-left group-hover:[animation-play-state:paused]",
          ok ? "bg-primary/70" : "bg-red-400/70",
        )}
        style={{ animation: `smpl-toast-bar ${durationMs}ms linear forwards` }}
      />
    </div>
  );
}
