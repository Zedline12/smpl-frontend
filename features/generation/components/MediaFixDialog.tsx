"use client";

import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { FileWarning, Image as ImageIcon, Loader2, Sparkles, Video as VideoIcon } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { MediaManagerDialog } from "@/features/generation/components/prompt/MediaManagerDialog";
import { AiModelsEnum } from "@/features/generation/enums/models.enum";
import { fetchGenerationCost, generate } from "@/features/generation/api/generation";
import { AllModelsInput } from "@/features/generation/types/generation";
import { MediaEditToolLimits, nearestAspectRatio } from "@/features/generation/types/models/media-edit-tools.type";
import { findFieldIssue, MediaIssue } from "@/features/generation/media-check";
import { FixIssue, replaceInModelStore, useMediaFix } from "@/features/generation/media-fix-store";
import type { MediaRule } from "@/features/generation/media-limits";
import { fetchMedia } from "@/features/media/api/media";
import { useLiveStore } from "@/features/live/store";
import { useAiGenerationControlStore } from "@/stores/useAiGenerationControlStore";

/**
 * A picked file the model can't take (media-limits.ts) opens this popup: why, and how to
 * fix it. Too small → upscale it (Smpl Video / Image Upscale), and the result replaces the
 * original by itself; anything else → choose another file. Mounted once (MediaFixHost).
 */

// ── Upscale targets ─────────────────────────────────────────────────────────────

/** Output short side of each Smpl Video Upscale resolution. */
const VIDEO_SHORT_SIDE = { "1080p": 1080, "1440p": 1440, "4k": 2160 } as const;
const RES_LABEL: Record<string, string> = { "1080p": "1080p", "1440p": "1440p", "4k": "4K", "2": "2×", "4": "4×" };

function fits(rule: MediaRule, width: number, height: number) {
  const short = Math.min(width, height);
  const long = Math.max(width, height);
  if (rule.minWidth && width < rule.minWidth) return false;
  if (rule.maxWidth && width > rule.maxWidth) return false;
  if (rule.minSide && short < rule.minSide) return false;
  if (rule.maxSide && long > rule.maxSide) return false;
  if (rule.maxPixels && width * height > rule.maxPixels) return false;
  return true;
}

/** The smallest upscale that makes the file fit, or null when upscaling can't fix it. */
export function upscaleTarget(issue: MediaIssue): string | null {
  const { width, height, seconds } = issue.facts;
  if (!width || !height) return null;
  const short = Math.min(width, height);
  if (issue.fix === "upscale-video") {
    if ((seconds ?? 0) > MediaEditToolLimits.videoUpscaleMaxSeconds + 0.5) return null;
    for (const [res, side] of Object.entries(VIDEO_SHORT_SIDE)) {
      if (side <= short) continue;
      const k = side / short;
      if (fits(issue.rule, Math.round(width * k), Math.round(height * k))) return res;
    }
    return null;
  }
  if (issue.fix === "upscale-image") {
    for (const scale of [2, 4]) {
      if (Math.max(width, height) * scale > MediaEditToolLimits.imageMaxLongSide) continue;
      if (fits(issue.rule, width * scale, height * scale)) return String(scale);
    }
  }
  return null;
}

function upscaleRequest(issue: MediaIssue, target: string) {
  if (issue.kind === "video") {
    const { width = 0, height = 0, seconds = 0 } = issue.facts;
    return {
      model: AiModelsEnum.SMPL_VIDEO_UPSCALE,
      mediaType: "video" as const,
      input: {
        prompt: "",
        videoUrl: issue.url,
        resolution: target,
        aspectRatio: nearestAspectRatio(width, height),
        duration: Math.ceil(seconds),
      } as unknown as AllModelsInput,
    };
  }
  return {
    model: AiModelsEnum.SMPL_IMAGE_UPSCALE,
    mediaType: "image" as const,
    input: { prompt: "", imageUrl: issue.url, scale: Number(target) } as unknown as AllModelsInput,
  };
}

const replaceFor = (issue: FixIssue) => issue.replace ?? replaceInModelStore(issue.model, issue.field);

function MediaFixDialog() {
  const { issue, setIssue, addUpscale } = useMediaFix();
  const projectId = useAiGenerationControlStore((s) => s.projectId);
  const queryClient = useQueryClient();
  const [picking, setPicking] = useState(false);
  const [starting, setStarting] = useState(false);

  const target = issue ? upscaleTarget(issue) : null;
  const request = issue && target ? upscaleRequest(issue, target) : null;
  const cost = useQuery({
    queryKey: ["generation-cost", request?.model, issue?.url, target],
    queryFn: () => fetchGenerationCost({ model: request!.model, input: request!.input }),
    enabled: !!request,
    staleTime: 60_000,
    retry: false,
  });

  if (!issue && !picking) return null;

  const noun = issue?.kind === "video" ? "video" : issue?.kind === "audio" ? "audio file" : "image";
  const canUpscale = issue?.fix === "upscale-video" || issue?.fix === "upscale-image";
  const Icon = issue?.kind === "video" ? VideoIcon : issue?.kind === "image" ? ImageIcon : FileWarning;

  const upscale = async () => {
    if (!issue || !request || !target) return;
    setStarting(true);
    try {
      const job = await generate({ model: request.model, projectId, mediaType: request.mediaType, input: request.input });
      const jobId = String(job?.id ?? job?._id ?? "");
      queryClient.refetchQueries({ queryKey: ["generation-queues"] });
      queryClient.invalidateQueries({ queryKey: ["current-user"] });
      if (jobId) addUpscale(jobId, { ...issue, target });
      setIssue(null);
      toast.info(`Upscaling your ${noun} (${RES_LABEL[target]})`, {
        description: "It replaces the original by itself when it's ready.",
      });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't start the upscale");
    } finally {
      setStarting(false);
    }
  };

  const onPicked = async (url: string | undefined) => {
    setPicking(false);
    if (!issue || !url) return;
    replaceFor(issue)(issue.url, url);
    // The new one may not fit either.
    const next = await findFieldIssue(issue.model, issue.field, [url]);
    setIssue(next ? { ...next, replace: issue.replace } : null);
  };

  const why =
    canUpscale && !target
      ? issue?.kind === "video" && (issue.facts.seconds ?? 0) > MediaEditToolLimits.videoUpscaleMaxSeconds + 0.5
        ? ` It's too long for our upscaler (up to ${MediaEditToolLimits.videoUpscaleMaxSeconds} seconds), so choose another ${noun}.`
        : ` Upscaling can't make it fit, so choose another ${noun}.`
      : "";

  return (
    <>
      <Dialog open={!!issue && !picking} onOpenChange={(o) => !o && setIssue(null)}>
        <DialogContent className="max-w-md rounded-2xl border border-white/10 bg-neutral-900 p-6">
          <div className="flex size-11 items-center justify-center rounded-full bg-amber-500/15 text-amber-400">
            <Icon className="size-5" />
          </div>
          <DialogTitle className="text-lg font-bold text-white">{issue?.title}</DialogTitle>
          <DialogDescription className="text-sm leading-relaxed text-white/60">
            {issue?.message}
            {why}
          </DialogDescription>

          <div className="mt-2 flex flex-col gap-2">
            {target && (
              <button
                type="button"
                onClick={() => void upscale()}
                disabled={starting || cost.isError}
                className="flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-white text-sm font-semibold text-black transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {starting ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
                Upscale {issue?.kind === "video" ? `to ${RES_LABEL[target]}` : RES_LABEL[target]}
                {cost.data ? <span className="font-normal text-black/60">· ⚡{cost.data.creditsCost}</span> : null}
              </button>
            )}
            {issue?.kind !== "audio" && (
              <button
                type="button"
                onClick={() => setPicking(true)}
                className={`h-11 w-full cursor-pointer rounded-xl text-sm font-semibold transition-colors ${
                  target ? "border border-white/15 text-white hover:bg-white/[0.06]" : "bg-white text-black hover:opacity-90"
                }`}
              >
                Choose another {noun}
              </button>
            )}
            <button type="button" onClick={() => setIssue(null)} className="h-9 cursor-pointer text-sm text-white/50 hover:text-white">
              {issue?.kind === "audio" ? "OK" : "Cancel"}
            </button>
            {cost.isError && <p className="text-center text-xs text-red-400">{cost.error.message}</p>}
            {issue && <p className="text-center text-[11px] text-white/30">Error {issue.code}</p>}
          </div>
        </DialogContent>
      </Dialog>

      <MediaManagerDialog
        open={picking}
        onOpenChange={(o) => !o && setPicking(false)}
        mediaType={issue?.kind === "video" ? "video" : "image"}
        onSelect={(u) => void onPicked(u[0])}
        maxSelections={1}
      />
    </>
  );
}

/** Swaps finished upscales in for the originals; reopens the popup if one fails. */
function MediaUpscaleWatcher() {
  const { upscales, removeUpscale, setIssue } = useMediaFix();
  const items = useLiveStore((s) => s.items);
  const handled = useRef(new Set<string>());

  useEffect(() => {
    for (const [jobId, up] of Object.entries(upscales)) {
      const item = items[`job:${jobId}`];
      if (!item || handled.current.has(jobId)) continue;
      if (item.status === "failure") {
        handled.current.add(jobId);
        removeUpscale(jobId);
        toast.error("The upscale failed", { description: item.failedMessage ?? "Choose another file or try again." });
        setIssue(up);
      } else if (item.status === "success" && item.mediaId) {
        handled.current.add(jobId);
        const mediaId = item.mediaId;
        const video = up.kind === "video";
        fetchMedia({
          type: video ? "video" : "image",
          filters: {
            model: video ? AiModelsEnum.SMPL_VIDEO_UPSCALE : AiModelsEnum.SMPL_IMAGE_UPSCALE,
            dateRange: { preset: "any" },
            liked: false,
            downloaded: false,
          },
          limit: 20,
        })
          .then(({ data }) => {
            const media = data.find((m) => m.id === mediaId);
            if (!media) throw new Error("not found");
            if (replaceFor(up)(up.url, media.url)) toast.success(`${video ? "Video" : "Image"} upscaled. Ready to generate.`);
          })
          .catch(() => toast.error("Your file was upscaled, but we couldn't add it", { description: "Pick it from your assets." }))
          .finally(() => removeUpscale(jobId));
      }
    }
  }, [items, upscales, removeUpscale, setIssue]);

  return null;
}

/** The popup and the upscale watcher, mounted once in the app layout. */
export function MediaFixHost() {
  return (
    <>
      <MediaFixDialog />
      <MediaUpscaleWatcher />
    </>
  );
}
