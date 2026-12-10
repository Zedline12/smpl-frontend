import { BaseAiInput } from "../generation";
import {z} from "zod"
/** Nano Banana 3's 14 preset ratios (the backend checks the same list). */
export const GEMINI_FLASH_IMAGE_ASPECT_RATIOS = [
  "1:1",
  "16:9",
  "9:16",
  "4:3",
  "3:4",
  "3:2",
  "2:3",
  "5:4",
  "4:5",
  "21:9",
  "4:1",
  "1:4",
  "8:1",
  "1:8",
] as const;

/** 8K is about 67 MP and has its own price. */
export const GEMINI_FLASH_IMAGE_RESOLUTIONS = ["1K", "2K", "4K", "8K"] as const;

/** The model takes up to 14 reference images. */
export const GEMINI_FLASH_IMAGE_MAX_IMAGES = 14;

export type GeminiFlashImageResolution =
  (typeof GEMINI_FLASH_IMAGE_RESOLUTIONS)[number];
export type GeminiFlashImageAspectRatio =
  (typeof GEMINI_FLASH_IMAGE_ASPECT_RATIOS)[number];

export interface GeminiFlashImageOptions {
  aspectRatio: GeminiFlashImageAspectRatio;
  resolution: GeminiFlashImageResolution;
  images: string[];
}
export interface GeminiFlashImageInput
  extends BaseAiInput, GeminiFlashImageOptions { }

export const geminiFlashImageValidationSchema = z.object({
  prompt: z.string().nonempty(),
  aspectRatio: z.string().nonempty(),
  resolution: z.string().nonempty(),
  images: z.array(z.string()).optional(),
}) as z.ZodType<GeminiFlashImageInput>;
