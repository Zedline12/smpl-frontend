"use client";

import { useEffect, useRef, useState } from "react";
import { create } from "zustand";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Sparkles, Video as VideoIcon } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { MediaManagerDialog } from "@/features/generation/components/prompt/MediaManagerDialog";
import { AiModelsEnum } from "@/features/generation/enums/models.enum";
import { fetchGenerationCost, generate } from "@/features/generation/api/generation";
import { AllModelsInput } from "@/features/generation/types/generation";
import { nearestAspectRatio } from "@/features/generation/types/models/media-edit-tools.type";
import {
  KlingOmniLimits,
  klingVideoUpscaleTarget,
  klingVideoWidthOk,
} from "@/features/generation/types/models/kling-4-0.type";
import { MediaInfo, readMediaInfo } from "@/features/generation/utils/media-info";
import { fetchMedia } from "@/features/media/api/media";
import { useLiveStore } from "@/features/live/store";
import { useAiGenerationControlStore, useAiModelStore } from "@/stores/useAiGenerationControlStore";

/**
 * Kling 4.0 / 4.0 Flash reference videos must be 700–4553 px wide. A video outside that
 * opens a popup: choose another video, or upscale it with Smpl Video Upscale; the
 * upscaled video then replaces the original in the references by itself.
 */

export type KlingModel = AiModelsEnum.KLING_4_0 | AiModelsEnum.KLING_4_0_FLASH;
export const isKlingOmni = (model: string): model is KlingModel =>
  model === AiModelsEnum.KLING_4_0 || model === AiModelsEnum.KLING_4_0_FLASH;

type Issue = { model: KlingModel; url: string; info: MediaInfo };
type Upscale = Issue & { resolution: string };

interface KlingVideoFixState {
  issue: Issue | null;
  /** Running upscales by job id. */
  upscales: Record<string, Upscale>;
  setIssue: (issue: Issue | null) => void;
  addUpscale: (jobId: string, upscale: Upscale) => void;
  removeUpscale: (jobId: string) => void;
}

export const useKlingVideoFix = create<KlingVideoFixState>((set) => ({
  issue: null,
  upscales: {},
  setIssue: (issue) => set({ issue }),
  addUpscale: (jobId, upscale) => set((s) => ({ upscales: { ...s.upscales, [jobId]: upscale } })),
  removeUpscale: (jobId) =>
    set((s) => {
      const upscales = { ...s.upscales };
      delete upscales[jobId];
      return { upscales };
    }),
}));

/** Reference video URLs being upscaled for this model. */
export function useUpscalingUrls(model: KlingModel): Set<string> {
  const upscales = useKlingVideoFix((s) => s.upscales);
  return new Set(Object.values(upscales).filter((u) => u.model === model).map((u) => u.url));
}

const measured = new Map<string, MediaInfo | null>();
async function measure(url: string) {
  if (!measured.has(url)) measured.set(url, await readMediaInfo(url, "video"));
  return measured.get(url) ?? null;
}

/** The first reference video Kling would refuse for its width; null if all are fine (or can't be measured). */
export async function findKlingVideoIssue(model: KlingModel, videos: string[]): Promise<Issue | null> {
  for (const url of videos) {
    const info = await measure(url);
    if (info && info.width && !klingVideoWidthOk(info.width)) return { model, url, info };
  }
  return null;
}

/** Puts `next` where `prev` was in the model's reference videos. */
function replaceVideo(model: KlingModel, prev: string, next: string): boolean {
  const { states, setField } = useAiModelStore.getState();
  const videos = ((states[model] as { videos?: string[] } | undefined)?.videos ?? []).slice();
  const i = videos.indexOf(prev);
  if (i < 0) return false;
  videos[i] = next;
  setField(model, "videos", videos);
  return true;
}

const RES_LABEL: Record<string, string> = { "1080p": "1080p", "1440p": "1440p", "4k": "4K" };

function upscaleInput(issue: Issue, resolution: string) {
  return {
    prompt: "",
    videoUrl: issue.url,
    resolution,
    aspectRatio: nearestAspectRatio(issue.info.width, issue.info.height),
    duration: Math.ceil(issue.info.duration || 0),
  } as unknown as AllModelsInput;
}

export function KlingVideoSizeDialog() {
  const { issue, setIssue, addUpscale } = useKlingVideoFix();
  const projectId = useAiGenerationControlStore((s) => s.projectId);
  const queryClient = useQueryClient();
  const [picking, setPicking] = useState(false);
  const [starting, setStarting] = useState(false);

  const resolution = issue ? klingVideoUpscaleTarget(issue.info) : null;
  const cost = useQuery({
    queryKey: ["generation-cost", AiModelsEnum.SMPL_VIDEO_UPSCALE, issue?.url, resolution],
    queryFn: () => fetchGenerationCost({ model: AiModelsEnum.SMPL_VIDEO_UPSCALE, input: upscaleInput(issue!, resolution!) }),
    enabled: !!issue && !!resolution,
    staleTime: 60_000,
    retry: false,
  });

  if (!issue && !picking) return null;

  const { minVideoWidth: min, maxVideoWidth: max } = KlingOmniLimits;
  const tooWide = !!issue && issue.info.width > max;
  const modelName = issue?.model === AiModelsEnum.KLING_4_0_FLASH ? "Kling 4.0 Flash" : "Kling 4.0";

  const upscale = async () => {
    if (!issue || !resolution) return;
    setStarting(true);
    try {
      const job = await generate({ model: AiModelsEnum.SMPL_VIDEO_UPSCALE, projectId, mediaType: "video", input: upscaleInput(issue, resolution) });
      const jobId = String(job?.id ?? job?._id ?? "");
      queryClient.refetchQueries({ queryKey: ["generation-queues"] });
      queryClient.invalidateQueries({ queryKey: ["current-user"] });
      if (jobId) addUpscale(jobId, { ...issue, resolution });
      setIssue(null);
      toast.info(`Upscaling your video to ${RES_LABEL[resolution]}`, {
        description: "It replaces the reference by itself when it's ready.",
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
    const { model, url: prev } = issue;
    replaceVideo(model, prev, url);
    // The new one may be too small as well.
    setIssue(await findKlingVideoIssue(model, [url]));
  };

  return (
    <>
      <Dialog open={!!issue && !picking} onOpenChange={(o) => !o && setIssue(null)}>
        <DialogContent className="max-w-md rounded-2xl border border-white/10 bg-neutral-900 p-6">
          <div className="flex size-11 items-center justify-center rounded-full bg-amber-500/15 text-amber-400">
            <VideoIcon className="size-5" />
          </div>
          <DialogTitle className="text-lg font-bold text-white">Video size not supported</DialogTitle>
          <DialogDescription className="text-sm leading-relaxed text-white/60">
            This video is <span className="font-semibold text-white">{issue?.info.width} px</span> wide. {modelName} needs
            reference videos between {min} and {max} px wide.
            {!resolution &&
              (tooWide
                ? " Upscaling can't make it narrower, so choose another video."
                : " It's too long for our upscaler (up to 60 seconds), so choose another video.")}
          </DialogDescription>

          <div className="mt-2 flex flex-col gap-2">
            {resolution && (
              <button
                type="button"
                onClick={() => void upscale()}
                disabled={starting || cost.isError}
                className="flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-white text-sm font-semibold text-black transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {starting ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
                Upscale to {RES_LABEL[resolution]}
                {cost.data ? <span className="font-normal text-black/60">· ⚡{cost.data.creditsCost}</span> : null}
              </button>
            )}
            <button
              type="button"
              onClick={() => setPicking(true)}
              className={`h-11 w-full cursor-pointer rounded-xl text-sm font-semibold transition-colors ${
                resolution ? "border border-white/15 text-white hover:bg-white/[0.06]" : "bg-white text-black hover:opacity-90"
              }`}
            >
              Choose another video
            </button>
            <button type="button" onClick={() => setIssue(null)} className="h-9 cursor-pointer text-sm text-white/50 hover:text-white">
              Cancel
            </button>
            {cost.isError && <p className="text-center text-xs text-red-400">{cost.error.message}</p>}
          </div>
        </DialogContent>
      </Dialog>

      <MediaManagerDialog
        open={picking}
        onOpenChange={(o) => !o && setPicking(false)}
        mediaType="video"
        onSelect={(u) => void onPicked(u[0])}
        maxSelections={1}
      />
    </>
  );
}

/** Swaps finished upscales into the references; reopens the popup if one fails. */
export function KlingUpscaleWatcher() {
  const { upscales, removeUpscale, setIssue } = useKlingVideoFix();
  const items = useLiveStore((s) => s.items);
  const handled = useRef(new Set<string>());

  useEffect(() => {
    for (const [jobId, up] of Object.entries(upscales)) {
      const item = items[`job:${jobId}`];
      if (!item || handled.current.has(jobId)) continue;
      if (item.status === "failure") {
        handled.current.add(jobId);
        removeUpscale(jobId);
        toast.error("The upscale failed", { description: item.failedMessage ?? "Choose another video or try again." });
        setIssue(up);
      } else if (item.status === "success" && item.mediaId) {
        handled.current.add(jobId);
        const mediaId = item.mediaId;
        fetchMedia({
          type: "video",
          filters: { model: AiModelsEnum.SMPL_VIDEO_UPSCALE, dateRange: { preset: "any" }, liked: false, downloaded: false },
          limit: 20,
        })
          .then(({ data }) => {
            const media = data.find((m) => m.id === mediaId);
            if (!media) throw new Error("not found");
            if (replaceVideo(up.model, up.url, media.url)) toast.success("Video upscaled. Ready to generate.");
          })
          .catch(() => toast.error("Your video was upscaled, but we couldn't add it", { description: "Pick it from your assets." }))
          .finally(() => removeUpscale(jobId));
      }
    }
  }, [items, upscales, removeUpscale, setIssue]);

  return null;
}
