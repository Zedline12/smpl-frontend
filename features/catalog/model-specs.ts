import { MEDIA_LIMITS, type MediaKind, type MediaRule } from "@/features/generation/media-limits";
import { Kling40FlashInputConst, Kling40InputConst, KlingOmniLimits } from "@/features/generation/types/models/kling-4-0.type";
import { VEO3_ASPECT_RATIOS, VEO3_DURATION_SECONDS, VEO3_RESOLUTIONS } from "@/features/generation/types/models/veo-3.type";
import { Seedance25InputConst, Seedance25Limits } from "@/features/generation/types/models/seedance-2.5.type";
import { Seedance25RefInputConst, Seedance25RefLimits } from "@/features/generation/types/models/seedance-2.5-ref-to-video.type";
import { HappyWanInputConst, HappyWanLimits } from "@/features/generation/types/models/happy-wan.type";
import { Seedance20InputConst } from "@/features/generation/types/models/seedance-2.0.type";
import { GrokImagineVideo15InputConst } from "@/features/generation/types/models/grok-imagine-video-1.5.type";
import { KlingV3ImageToVideoInputConst } from "@/features/generation/types/models/kling-v3-image-to-video.type";
import { KlingV3TextToVideoInputConst } from "@/features/generation/types/models/kling-v3-text-to-video.type";
import { GEMINI_FLASH_IMAGE_ASPECT_RATIOS, GEMINI_FLASH_IMAGE_RESOLUTIONS } from "@/features/generation/types/models/gemini-flash-image.type";
import { KlingO3ImageOptionsConst } from "@/features/generation/types/models/kling-o3-image.type";
import { SeedreamV45OptionsConst } from "@/features/generation/types/models/seedream-v4-5.type";
import { GPT_IMAGE_2_MAX_IMAGES, GptImage2OptionsConst } from "@/features/generation/types/models/gpt-image-2.type";
import { GENSU_MAX_IMAGES, GensuInputConst } from "@/features/generation/types/models/gensu.type";
import { REMIX_MAX_SECONDS, REMIX_MIN_SECONDS } from "@/features/generation/types/models/remix.type";
import { RIPPER_MAX_SECONDS, RIPPER_MIN_SECONDS } from "@/features/generation/types/models/ripper.type";
import { AdsMultiplierLimits } from "@/features/generation/types/models/ads-multiplier.type";
import { AdsStudioInputConst } from "@/features/generation/types/models/ads-studio.type";
import { AiInfluencerInputConst } from "@/features/generation/types/models/ai-influencer.type";
import { ArtistInputConst } from "@/features/generation/types/models/artist.type";
import { ArtistVideoClipInputConst } from "@/features/generation/types/models/artist-video-clip.type";
import { OmniHumanV2InputConst } from "@/features/generation/types/models/omnihuman-v2.type";
import { VoiceChangerInputConst } from "@/features/generation/types/models/voice-changer.type";
import { MusicLimits } from "@/features/generation/types/models/elevenlabs-music-v2-5.type";
import { MediaEditToolLimits, MediaEditToolOptions } from "@/features/generation/types/models/media-edit-tools.type";

/**
 * What each offering takes and makes, for the admin Catalog: the files it needs (with the
 * file rules from media-limits.ts, the same ones checked on pick and before charging) and
 * the options it offers. Read-only: built from the constants the composers use.
 */

export interface SpecInput {
  /** The input field (images, videoUrl…). */
  field: string;
  label: string;
  kind: MediaKind;
  required: boolean;
  /** How many files the field takes. */
  max: number;
  /** Length rule the composer enforces when media-limits has none (e.g. Remix 4–30 s). */
  seconds?: [number, number];
  note?: string;
}

export interface SpecOutputs {
  media: "image" | "video" | "audio" | "text";
  resolutions?: readonly string[];
  aspectRatios?: readonly string[];
  /** Seconds the user can pick. */
  durations?: readonly number[];
  /** The output follows an input (e.g. "as long as the reference ad"). */
  durationNote?: string;
  audio?: string;
  maxPromptLength?: number;
  promptRequired?: boolean;
  extras?: string[];
}

export interface ModelSpec {
  inputs: SpecInput[];
  outputs: SpecOutputs;
}

const img = (field: string, label: string, max: number, required = false, note?: string): SpecInput => ({
  field,
  label,
  kind: "image",
  required,
  max,
  note,
});
const vid = (field: string, label: string, max: number, required = false, seconds?: [number, number], note?: string): SpecInput => ({
  field,
  label,
  kind: "video",
  required,
  max,
  seconds,
  note,
});
const aud = (field: string, label: string, max: number, required = false, seconds?: [number, number], note?: string): SpecInput => ({
  field,
  label,
  kind: "audio",
  required,
  max,
  seconds,
  note,
});

const KLING_AUDIO = "Generated sound, or keep @Video1's sound";

export const MODEL_SPECS: Record<string, ModelSpec> = {
  // ── Models ────────────────────────────────────────────────────────────────
  "kling-4.0": {
    inputs: [
      img("images", "Reference images (@Image1…)", KlingOmniLimits.maxImages),
      vid("videos", "Reference videos (@Video1…)", KlingOmniLimits.maxVideos, false, undefined, "30 s in total"),
    ],
    outputs: {
      media: "video",
      resolutions: Kling40InputConst.resolution,
      aspectRatios: Kling40InputConst.aspectRatio,
      durations: Kling40InputConst.duration,
      audio: KLING_AUDIO,
      maxPromptLength: KlingOmniLimits.maxPromptLength,
      extras: ["Prompt or at least one reference"],
    },
  },
  "kling-4.0-flash": {
    inputs: [
      img("images", "Reference images (@Image1…)", KlingOmniLimits.maxImages),
      vid("videos", "Reference videos (@Video1…)", KlingOmniLimits.maxVideos, false, undefined, "20 s in total"),
    ],
    outputs: {
      media: "video",
      resolutions: Kling40FlashInputConst.resolution,
      aspectRatios: Kling40FlashInputConst.aspectRatio,
      durations: Kling40FlashInputConst.duration,
      audio: KLING_AUDIO,
      maxPromptLength: KlingOmniLimits.maxPromptLength,
    },
  },
  "veo-3": {
    inputs: [img("images", "Reference images", 3)],
    outputs: {
      media: "video",
      resolutions: VEO3_RESOLUTIONS,
      aspectRatios: VEO3_ASPECT_RATIOS,
      durations: VEO3_DURATION_SECONDS,
      audio: "Generated sound",
      promptRequired: true,
      extras: ["8 s when reference images are used"],
    },
  },
  "seedance-2.5": {
    inputs: [
      img("imageUrl", "Start image", 1),
      img("endImageUrl", "End image", 1),
      img("images", "Reference images ([Image 1]…)", Seedance25Limits.maxImages),
      vid("videos", "Reference videos ([Video 1]…)", Seedance25Limits.maxVideos),
      aud("audios", "Reference audio ([Audio 1]…)", Seedance25Limits.maxAudios),
    ],
    outputs: {
      media: "video",
      resolutions: Seedance25InputConst.resolution,
      aspectRatios: Seedance25InputConst.aspectRatio,
      durations: Seedance25InputConst.duration,
      audio: "Generated sound (optional)",
      maxPromptLength: Seedance25Limits.maxPromptLength,
    },
  },
  "fal-seedance-2.5": {
    inputs: [
      img("images", "Reference images", Seedance25RefLimits.maxImages),
      vid("videos", "Reference videos", Seedance25RefLimits.maxVideos),
      aud("audios", "Reference audio", Seedance25RefLimits.maxAudios),
    ],
    outputs: {
      media: "video",
      resolutions: Seedance25RefInputConst.resolution,
      aspectRatios: Seedance25RefInputConst.aspectRatio,
      durations: Seedance25RefInputConst.duration,
      audio: "Generated sound (optional)",
      maxPromptLength: Seedance25RefLimits.maxPromptLength,
      extras: ["At least one reference"],
    },
  },
  "fal-happy-wan": {
    inputs: [
      img("images", "Reference images", HappyWanLimits.maxImages),
      vid("videos", "Reference videos", HappyWanLimits.maxVideos),
      aud("audios", "Reference audio", HappyWanLimits.maxAudios),
    ],
    outputs: {
      media: "video",
      resolutions: HappyWanInputConst.resolution,
      aspectRatios: HappyWanInputConst.aspectRatio,
      durations: HappyWanInputConst.duration,
      audio: "Generated sound (optional)",
      maxPromptLength: HappyWanLimits.maxPromptLength,
      extras: ["At least one reference", "Reference video seconds are billed"],
    },
  },
  "seedance-2-0": {
    inputs: [img("imageUrl", "Start image", 1), img("endImageUrl", "End image", 1)],
    outputs: {
      media: "video",
      resolutions: Seedance20InputConst.resolution,
      aspectRatios: Seedance20InputConst.aspectRatio,
      durations: Seedance20InputConst.duration,
      audio: "Generated sound (optional)",
      promptRequired: true,
    },
  },
  "grok-imagine-video-1.5": {
    inputs: [img("images", "Start image", 1)],
    outputs: {
      media: "video",
      resolutions: GrokImagineVideo15InputConst.resolution,
      aspectRatios: GrokImagineVideo15InputConst.aspectRatio,
      durations: GrokImagineVideo15InputConst.duration,
      promptRequired: true,
    },
  },
  "kling-v3-image-to-video": {
    inputs: [img("startImageUrl", "Start image", 1, true), img("endImageUrl", "End image", 1)],
    outputs: {
      media: "video",
      durations: KlingV3ImageToVideoInputConst.duration,
      audio: "Generated sound (optional)",
      promptRequired: false,
      extras: ["Shape follows the start image"],
    },
  },
  "kling-v3-text-to-video": {
    inputs: [],
    outputs: {
      media: "video",
      aspectRatios: KlingV3TextToVideoInputConst.aspectRatio,
      durations: KlingV3TextToVideoInputConst.duration,
      audio: "Generated sound (optional)",
      promptRequired: true,
    },
  },
  "kling-v3-pro-motion-control": {
    inputs: [img("imageUrl", "Character image", 1, true), vid("videoUrl", "Motion video", 1, true)],
    outputs: {
      media: "video",
      durationNote: "As long as the motion video (up to 10 s when the character follows the image)",
      audio: "Keep the motion video's sound (optional)",
      promptRequired: false,
    },
  },
  "omnihuman-v2": {
    inputs: [
      img("imageUrl", "Person image", 1, true),
      aud("audioUrl", "Voice or song", 1, true, undefined, "MP3 or WAV"),
    ],
    outputs: {
      media: "video",
      durationNote: `As long as the audio (${OmniHumanV2InputConst.minSeconds}–${OmniHumanV2InputConst.maxSeconds} s)`,
      maxPromptLength: OmniHumanV2InputConst.maxPromptLength,
    },
  },
  "gemini-flash-image": {
    inputs: [img("images", "Reference images", 14)],
    outputs: {
      media: "image",
      resolutions: GEMINI_FLASH_IMAGE_RESOLUTIONS,
      aspectRatios: GEMINI_FLASH_IMAGE_ASPECT_RATIOS,
      promptRequired: true,
    },
  },
  "kling-o3-image": {
    inputs: [img("images", "Reference images", 4)],
    outputs: {
      media: "image",
      resolutions: KlingO3ImageOptionsConst.resolution,
      aspectRatios: KlingO3ImageOptionsConst.aspectRatio,
      promptRequired: true,
    },
  },
  "seedream-v4-5": {
    inputs: [img("images", "Reference images", 4)],
    outputs: { media: "image", aspectRatios: SeedreamV45OptionsConst.aspectRatio, promptRequired: true },
  },
  "gpt-image-2": {
    inputs: [img("images", "Reference images", GPT_IMAGE_2_MAX_IMAGES)],
    outputs: {
      media: "image",
      aspectRatios: GptImage2OptionsConst.aspectRatio,
      promptRequired: true,
      extras: [`Quality: ${GptImage2OptionsConst.quality.join(", ")}`],
    },
  },
  "eleven-labs-v3-tts": {
    inputs: [],
    outputs: { media: "audio", promptRequired: true, extras: ["Text to speech, many voices and languages"] },
  },
  "elevenlabs-music-v2.5": {
    inputs: [],
    outputs: {
      media: "audio",
      durationNote: `${MusicLimits.minTotalSec}–${MusicLimits.maxTotalSec} s in up to ${MusicLimits.maxChunks} sections`,
      maxPromptLength: MusicLimits.maxPromptLength,
    },
  },

  // ── Smpl generators ───────────────────────────────────────────────────────
  "smpl-gensu": {
    inputs: [vid("videoUrl", "Motion video", 1, true, [4, 30]), img("images", "Reference images", GENSU_MAX_IMAGES, true)],
    outputs: { media: "video", resolutions: GensuInputConst.resolution, durationNote: "As long as the motion video" },
  },
  "smpl-remix": {
    inputs: [
      vid("videoUrl", "Reference video", 1, true, [REMIX_MIN_SECONDS, REMIX_MAX_SECONDS]),
      img("image", "Your character", 1, true),
    ],
    outputs: { media: "video", resolutions: GensuInputConst.resolution, durationNote: "As long as the reference video" },
  },
  "smpl-ripper": {
    inputs: [
      vid("videoUrl", "Social video", 1, true, [RIPPER_MIN_SECONDS, RIPPER_MAX_SECONDS]),
      img("image", "Your character", 1, true),
    ],
    outputs: { media: "video", resolutions: GensuInputConst.resolution, durationNote: "As long as the social video" },
  },
  "smpl-ad-multiplier": {
    inputs: [
      vid("videoUrl", "Reference ad", 1, true, [AdsMultiplierLimits.minReferenceSec, AdsMultiplierLimits.maxReferenceSec]),
      img("images", "Product and character images", AdsMultiplierLimits.maxImages, true),
    ],
    outputs: {
      media: "video",
      resolutions: GensuInputConst.resolution,
      durationNote: "As long as the reference ad",
      maxPromptLength: AdsMultiplierLimits.maxPromptLength,
      extras: [`New hook and CTA (up to ${AdsMultiplierLimits.maxHookLength} characters each)`],
    },
  },
  "smpl-artist": {
    inputs: [
      img("images", "Character images", ArtistInputConst.maxImages, true),
      vid("videoUrl", "Motion video", 1, true),
      aud("audioUrl", "Song", 1, true),
    ],
    outputs: { media: "video", resolutions: ArtistInputConst.resolution, aspectRatios: ArtistInputConst.aspectRatio },
  },
  "smpl-artist-video-clip": {
    inputs: [img("images", "Character", ArtistVideoClipInputConst.maxImages), aud("audioUrl", "Song part", 1, true)],
    outputs: {
      media: "video",
      resolutions: ArtistVideoClipInputConst.resolutions,
      aspectRatios: ArtistVideoClipInputConst.aspectRatios,
      durationNote: `${ArtistVideoClipInputConst.minSeconds}–${ArtistVideoClipInputConst.maxSeconds} s (lyrics videos up to ${ArtistVideoClipInputConst.lyricsMaxSeconds} s)`,
      extras: ["Kling 4.0 video or a lyrics video"],
    },
  },
  "smpl-voice-changer": {
    inputs: [vid("videoUrl", "Video", 1, true, [VoiceChangerInputConst.minSeconds, VoiceChangerInputConst.maxSeconds])],
    outputs: { media: "video", durationNote: "As long as the video", extras: ["Optional background-noise removal"] },
  },
  // Studio generators (their pages check these; numbers from the backend services).
  "video-analyzer": {
    inputs: [vid("videoUrl", "Video", 1, true, undefined, "Upload or link · up to 5 minutes")],
    outputs: {
      media: "text",
      extras: ["A remake prompt for every scene", "Scenes of 4, 6 or 8 s (8 s by default)", "Charged per started minute"],
    },
  },
  "video-analyzer-script": {
    inputs: [vid("videoUrl", "Video", 1, true, undefined, "Upload or link · up to 5 minutes")],
    outputs: { media: "text", extras: ["The script in sections, with timestamps", "Charged per started minute"] },
  },
  "video-clipping": {
    inputs: [vid("videoUrl", "Long video", 1, true, undefined, "Upload (MP4, MOV, M4V, WEBM, MKV, AVI) or link · up to 2 hours")],
    outputs: {
      media: "video",
      aspectRatios: ["9:16", "1:1", "4:5", "16:9"],
      durationNote: "Auto, under 30 s, 30–60 s, 60–90 s or 90 s–3 min",
      extras: [
        "Platforms decide shapes and lengths: TikTok, Instagram Reels, YouTube Shorts, Facebook Reels, LinkedIn, X, YouTube",
        "Up to 100 clips, each with a title and caption",
      ],
    },
  },
  "smpl-ai-influencer": {
    inputs: [img("imageUrl", "Face photo", 1), img("itemImageUrls", "Items to wear or hold", AiInfluencerInputConst.maxItemImages)],
    outputs: { media: "image", resolutions: AiInfluencerInputConst.resolution, maxPromptLength: AiInfluencerInputConst.maxBriefLength },
  },
  "smpl-ads-studio": {
    inputs: [img("images", "Product, logo and avatar images", AdsStudioInputConst.maxImages)],
    outputs: {
      media: "image",
      resolutions: AdsStudioInputConst.resolution,
      aspectRatios: AdsStudioInputConst.aspectRatio,
      maxPromptLength: AdsStudioInputConst.maxPromptLength,
      extras: [`Up to ${AdsStudioInputConst.batchSize.length} ads per run`],
    },
  },

  // ── Smpl compute ──────────────────────────────────────────────────────────
  "smpl-image-reframe": {
    inputs: [img("imageUrl", "Image", 1, true)],
    outputs: {
      media: "image",
      aspectRatios: MediaEditToolOptions.aspectRatio,
      extras: [`Fit: ${MediaEditToolOptions.fit.join(", ")}`, `Up to ${MediaEditToolLimits.imageMaxLongSide} px on the long side`],
    },
  },
  "smpl-image-upscale": {
    inputs: [img("imageUrl", "Image", 1, true)],
    outputs: {
      media: "image",
      extras: [`Scale: ${MediaEditToolOptions.imageScale.map((s) => `${s}×`).join(", ")}`, `Up to ${MediaEditToolLimits.imageMaxLongSide} px on the long side`],
    },
  },
  "smpl-video-reframe": {
    inputs: [vid("videoUrl", "Video", 1, true, [1, MediaEditToolLimits.videoReframeMaxSeconds])],
    outputs: { media: "video", aspectRatios: MediaEditToolOptions.aspectRatio, extras: [`Fit: ${MediaEditToolOptions.fit.join(", ")}`] },
  },
  "smpl-video-upscale": {
    inputs: [vid("videoUrl", "Video", 1, true, [1, MediaEditToolLimits.videoUpscaleMaxSeconds])],
    outputs: { media: "video", resolutions: MediaEditToolOptions.videoResolution },
  },
  "smpl-video-fps-boost": {
    inputs: [vid("videoUrl", "Video", 1, true, [1, MediaEditToolLimits.fpsBoostMaxSeconds])],
    outputs: {
      media: "video",
      extras: [
        `${MediaEditToolOptions.fps.join(" or ")} fps`,
        `Smooth mode up to ${MediaEditToolLimits.fpsBoostSmoothMaxLongSide} px on the long side`,
      ],
    },
  },
};

export function modelSpec(id: string): ModelSpec | null {
  return MODEL_SPECS[id] ?? null;
}

/** The file rule (type, size, pixels, shape, length) for an input, from media-limits.ts. */
export function inputRule(id: string, input: SpecInput): MediaRule | null {
  return MEDIA_LIMITS[id]?.fields[input.field] ?? null;
}

const ratio = (r: number) => {
  const nice: Record<string, string> = { "0.4": "2:5", "2.5": "5:2", "0.0625": "1:16", "16": "16:1" };
  return nice[String(+r.toFixed(4))] ?? (r >= 1 ? `${+r.toFixed(2)}:1` : `1:${+(1 / r).toFixed(2)}`);
};

/** A file rule as short facts: ["JPG, PNG", "≤ 30 MB", "≥ 300 px a side", "2:5 – 5:2", "3–30 s"]. */
export function describeRule(rule: MediaRule | null, seconds?: [number, number]): { label: string; value: string }[] {
  const out: { label: string; value: string }[] = [];
  if (rule?.formats) out.push({ label: "Type", value: [...new Set(rule.formats.map((f) => f.toUpperCase()))].join(", ") });
  if (rule?.maxMB) out.push({ label: "Size", value: `up to ${rule.maxMB} MB` });
  if (rule?.minWidth || rule?.maxWidth)
    out.push({ label: "Width", value: `${rule.minWidth ?? 1}–${rule.maxWidth ?? "∞"} px` });
  if (rule?.minSide || rule?.maxSide)
    out.push({
      label: "Each side",
      value: rule.minSide && rule.maxSide ? `${rule.minSide}–${rule.maxSide} px` : rule.minSide ? `at least ${rule.minSide} px` : `up to ${rule.maxSide} px`,
    });
  if (rule?.maxPixels) out.push({ label: "Pixels", value: `up to ${(rule.maxPixels / 1e6).toFixed(1)} MP` });
  if (rule?.aspect) out.push({ label: "Shape", value: `${ratio(rule.aspect[0])} to ${ratio(rule.aspect[1])}` });
  const s = rule?.seconds ?? seconds;
  if (s) out.push({ label: "Length", value: `${s[0]}–${s[1]} s` });
  return out;
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

/** One line for a card: "2 inputs required · up to 1080p · 3–30 s". */
export function specSummary(spec: ModelSpec | null): string {
  if (!spec) return "";
  const parts: string[] = [];
  const required = spec.inputs.filter((i) => i.required);
  if (required.length) parts.push(`Needs ${[...new Set(required.map((i) => i.kind))].join(" + ")}`);
  else if (spec.inputs.length) parts.push(`${plural(spec.inputs.length, "optional input")}`);
  else parts.push(spec.outputs.promptRequired ? "Prompt only" : "No files");
  const res = spec.outputs.resolutions;
  if (res?.length) parts.push(res.length > 1 ? `${res[0]}–${res[res.length - 1]}` : res[0]);
  const d = spec.outputs.durations;
  if (d?.length) parts.push(d.length > 1 ? `${Math.min(...d)}–${Math.max(...d)} s` : `${d[0]} s`);
  return parts.join(" · ");
}
