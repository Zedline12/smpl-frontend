import { create } from "zustand";
import { findFieldIssue, MediaIssue } from "@/features/generation/media-check";
import { useAiModelStore } from "@/stores/useAiGenerationControlStore";

/** State of the file fix popup (components/MediaFixDialog.tsx), and how pickers open it. */

/** Puts `next` where `prev` was; false if `prev` is gone. */
export type ReplaceMedia = (prev: string, next: string) => boolean;

export type FixIssue = MediaIssue & { replace?: ReplaceMedia };
type Upscale = FixIssue & { target: string };

interface MediaFixState {
  issue: FixIssue | null;
  /** Running upscales by job id. */
  upscales: Record<string, Upscale>;
  setIssue: (issue: FixIssue | null) => void;
  addUpscale: (jobId: string, upscale: Upscale) => void;
  removeUpscale: (jobId: string) => void;
}

export const useMediaFix = create<MediaFixState>((set) => ({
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

/** File URLs being upscaled for this model. */
export function useUpscalingUrls(model: string): Set<string> {
  const upscales = useMediaFix((s) => s.upscales);
  return new Set(Object.values(upscales).filter((u) => u.model === model).map((u) => u.url));
}

/** True while an upscale for this model is running (generating would use the old file). */
export const upscalingFor = (model: string) =>
  Object.values(useMediaFix.getState().upscales).some((u) => u.model === model);

/** The default replace: the model's field in the Create store (a list or a single URL). */
export function replaceInModelStore(model: string, field: string): ReplaceMedia {
  return (prev, next) => {
    const { states, setField } = useAiModelStore.getState();
    const value = (states[model as keyof typeof states] as Record<string, unknown> | undefined)?.[field];
    const set = setField as (m: string, f: string, v: unknown) => void;
    if (Array.isArray(value)) {
      const i = value.indexOf(prev);
      if (i < 0) return false;
      const list = value.slice();
      list[i] = next;
      set(model, field, list);
      return true;
    }
    if (value !== prev) return false;
    set(model, field, next);
    return true;
  };
}

/**
 * Checks files just picked for a model's field and opens the popup for the first one it
 * can't take. `replace` defaults to the Create store.
 */
export async function checkPicked(
  check: { model: string; field: string; replace?: ReplaceMedia },
  urls: string[],
): Promise<boolean> {
  const issue = await findFieldIssue(check.model, check.field, urls);
  if (issue) useMediaFix.getState().setIssue({ ...issue, replace: check.replace });
  return !!issue;
}

/**
 * A generate request the backend refused for a file (its pre-check): opens the popup for
 * it, measured again here. False if the error isn't one of those.
 */
export async function openFixFromError(model: string, error: unknown, replace?: ReplaceMedia): Promise<boolean> {
  const details = (error as { details?: { field?: string; url?: string } } | null)?.details;
  if (!details?.field || !details.url) return false;
  return checkPicked({ model, field: details.field, replace }, [details.url]);
}
