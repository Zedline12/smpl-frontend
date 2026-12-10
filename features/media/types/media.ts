import { Generation } from "@/features/generation/types/generation";

/** Every ratio a media record can have (matches the backend's AspectRatioEnum). */
export const ASPECT_RATIOS = [
  "16:9",
  "9:16",
  "1:1",
  "4:3",
  "3:4",
  "5:4",
  "4:5",
  "3:2",
  "2:3",
  "21:9",
  "2:1",
  "1:2",
  "4:1",
  "1:4",
  "8:1",
  "1:8",
] as const;
export const IMAGE_ASPECT_RATIOS = ASPECT_RATIOS;
export const VIDEO_ASPECT_RATIOS = [
  "16:9",
  "9:16",
] as const;
export const VIDEO_RESOLUTIONS = [
  "480p","720p","1080p","4k"
] as const;
export const IMAGE_RESOLUTIONS = [
  "1K","2K","4K","8K"
] as const;
export const VIDEO_DURATION_SECONDS = [
  4,6,8
]
export interface Media {
  id: string;
  url: string;
  /** Small WebP for grids (null until made, or for audio); fall back to `url`. */
  thumbUrl?: string | null;
  /** A video's first frame, for <video poster>. */
  posterUrl?: string | null;
  type: MediaType;
  aspectRatio: AspectRatio;
  model: string;
  input:Record<string,any>;
  projectId?: string;
  generationId?: string;
  liked?: boolean;
  downloaded?: boolean;
  isTemplate?: boolean;
  isPublished?: boolean;
  width: number;
  height: number;
  format: string;
  createdAt: string;
  updatedAt: string;
}
export type MediaType = "image" | "video" | "audio";
/** "music" (Artist page): waveform players and the DJ tile. */
export type MediaDisplayVariant = "default" | "music";
export enum MediaTypeEnum{
  IMAGE="image",
  VIDEO="video",
  AUDIO="audio"
}
export type ImageResolution = (typeof IMAGE_RESOLUTIONS)[number];
export type VideoResolution=(typeof VIDEO_RESOLUTIONS)[number];
export type ImageAspectRatio = (typeof IMAGE_ASPECT_RATIOS)[number];
export type VideoAspectRatio = (typeof IMAGE_ASPECT_RATIOS)[number];
export type VideoDuration=(typeof VIDEO_DURATION_SECONDS)[number];
export type AspectRatio=(typeof ASPECT_RATIOS)[number];

/** "21:9" → "21 / 9" for CSS aspect-ratio (any ratio, also ones added later); square when unreadable. */
export function cssAspectRatio(ratio: string | null | undefined): string {
  const [w, h] = String(ratio ?? "").split(":").map(Number);
  return w > 0 && h > 0 ? `${w} / ${h}` : "1 / 1";
}
