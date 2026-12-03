import type { RecreateStep } from "./recreate-steps";

/** An Explore template (GET /templates). */
export interface Template {
  id: string;
  model: string;
  /** The main kind of media the template shows. */
  mediaType: "image" | "video" | "audio";
  /** Photos (AI Influencer…). */
  images: string[];
  /** Videos; two or more are shown as a before/after loop (Gensu, Remix). */
  videos: string[];
  aspectRatio: string | null;
  generationId: string | null;
  generation: { id: string; model: string | null; type: string | null; input: Record<string, unknown> | null } | null;
  /** The generation's settings, copied into the sidebar by Recreate. */
  input: Record<string, unknown> | null;
  /** The admin's Recreate steps; null/missing: the app suggests them. */
  recreateSteps?: RecreateStep[] | null;
  isPublished: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface TemplatePage {
  data: Template[];
  totalCount: number;
  limit: number;
}

/** True for a taller-than-wide ratio ("9:16"), false for others, null when unknown. */
export function isPortraitRatio(ratio: string | null | undefined): boolean | null {
  const m = ratio?.match(/^(\d+(?:\.\d+)?):(\d+(?:\.\d+)?)$/);
  if (!m) return null;
  return Number(m[2]) > Number(m[1]);
}

export type TemplateLayout = "before_after" | "photos" | "video" | "empty";

/** How a template is displayed, from what it holds. */
export function templateLayout(t: Pick<Template, "images" | "videos">): TemplateLayout {
  if (t.videos.length >= 2) return "before_after";
  if (t.videos.length === 1) return "video";
  if (t.images.length) return "photos";
  return "empty";
}
