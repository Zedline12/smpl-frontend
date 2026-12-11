import { BaseAiInput } from "../generation";
import { z } from "zod";

/** Happy Wan (fal, alibaba/happy-wan/reference-to-video). Kept in sync with the backend. */
export const HappyWanInputConst = {
  /** "adaptive" lets the model follow the references' shape (shown as Auto). */
  aspectRatio: ["adaptive", "21:9", "16:9", "4:3", "1:1", "3:4", "9:16"] as const,
  resolution: ["480p", "720p", "1080p"] as const,
  /** Output seconds; the user always picks one (the backend also accepts null = Auto). */
  duration: [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15] as const,
  generateAudio: [true, false] as const,
};

export const HappyWanLimits = {
  maxImages: 50,
  maxVideos: 10,
  maxAudios: 10,
  maxPromptLength: 25000,
  /** Each reference video/audio: 2–45s; each kind combined: up to 45s. */
  minReferenceSec: 2,
  maxReferenceSec: 45,
  maxTotalReferenceSec: 45,
} as const;

export type HappyWanDuration = (typeof HappyWanInputConst.duration)[number];

export interface IHappyWanInput extends BaseAiInput {
  images: string[];
  /** Their length is billed on top of the output. */
  videos: string[];
  audios: string[];
  aspectRatio: (typeof HappyWanInputConst.aspectRatio)[number];
  resolution: (typeof HappyWanInputConst.resolution)[number];
  duration: HappyWanDuration;
  generateAudio: boolean;
}

export const happyWanValidationSchema = z.object({
  prompt: z.string().trim().min(1, "Please write a prompt").max(HappyWanLimits.maxPromptLength),
  images: z.array(z.string().url()).max(HappyWanLimits.maxImages),
  videos: z.array(z.string().url()).max(HappyWanLimits.maxVideos),
  audios: z.array(z.string().url()).max(HappyWanLimits.maxAudios),
  aspectRatio: z.enum(HappyWanInputConst.aspectRatio),
  resolution: z.enum(HappyWanInputConst.resolution),
  duration: z.number().int().min(3).max(15),
  generateAudio: z.boolean(),
}).refine((v) => v.images.length + v.videos.length + v.audios.length > 0, {
  message: "Add at least one image, video or audio reference",
}) as unknown as z.ZodType<IHappyWanInput>;
