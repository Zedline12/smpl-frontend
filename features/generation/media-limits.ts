/**
 * What each model accepts in its file inputs, from the providers' docs (the vendor's own
 * limits when we go through fal). Checked when a file is picked and before generating
 * (media-check.ts); the backend refuses the same files before charging. Keep in sync with
 * smpl-backend src/modules/generations/media-limits.ts (a spec in each repo pins the numbers).
 *
 * Only what the docs state is checked. A file we can't measure is let through.
 */
export type MediaKind = "image" | "video" | "audio";

export interface MediaRule {
  kind: MediaKind;
  /** Accepted file types, as extensions (jpeg is read as jpg). */
  formats?: string[];
  maxMB?: number;
  /** Shortest and longest side, in pixels. */
  minSide?: number;
  maxSide?: number;
  /** Width, in pixels (Kling's reference video rule). */
  minWidth?: number;
  maxWidth?: number;
  /** Width × height. */
  maxPixels?: number;
  /** Width ÷ height. */
  aspect?: [number, number];
  /** Length in seconds. */
  seconds?: [number, number];
}

export interface ModelMediaLimits {
  /** The name used in messages ("Kling 4.0 needs …"). */
  name: string;
  /** Rules by input field; a field holding a list is checked file by file. */
  fields: Record<string, MediaRule>;
  /** Longest combined length, in seconds, of the files in a list field (checked by the backend). */
  totalSeconds?: Record<string, number>;
}

// ── Shared rules ────────────────────────────────────────────────────────────────

const KLING_IMAGE: MediaRule = {
  kind: "image",
  formats: ["jpg", "png"],
  maxMB: 30,
  minSide: 300,
  aspect: [0.4, 2.5],
};
const KLING_VIDEO: MediaRule = {
  kind: "video",
  formats: ["mp4", "mov"],
  maxMB: 300,
  minWidth: 700,
  maxWidth: 4553,
  maxPixels: 8_294_400,
  seconds: [3, 30],
};
/**
 * Generators built on Kling 4.0 convert and trim what they're given, so only the size
 * rules Kling still sees apply (these are what failed in practice).
 */
const KLING_GEN_IMAGE: MediaRule = { kind: "image", maxMB: 30, minSide: 300 };
const KLING_GEN_VIDEO: MediaRule = {
  kind: "video",
  maxMB: 300,
  minWidth: 700,
  maxWidth: 4553,
};

const KLING_V3_IMAGE: MediaRule = {
  kind: "image",
  maxMB: 50,
  minSide: 300,
  aspect: [0.4, 2.5],
};

const SEEDANCE_IMAGE: MediaRule = {
  kind: "image",
  maxMB: 30,
  minSide: 300,
  maxSide: 6000,
  aspect: [0.4, 2.5],
};
const SEEDANCE_VIDEO: MediaRule = {
  kind: "video",
  formats: ["mp4", "mov"],
  maxMB: 200,
  seconds: [2, 30],
};
const SEEDANCE_AUDIO: MediaRule = {
  kind: "audio",
  formats: ["wav", "mp3"],
  maxMB: 15,
  seconds: [2, 30],
};

/** Gemini takes images inline: 7 MB each. */
const GEMINI_IMAGE: MediaRule = {
  kind: "image",
  formats: ["png", "jpg", "webp", "heic", "heif"],
  maxMB: 7,
};

// ── By model ────────────────────────────────────────────────────────────────────

export const MEDIA_LIMITS: Record<string, ModelMediaLimits> = {
  "kling-4.0": {
    name: "Kling 4.0",
    fields: { images: KLING_IMAGE, videos: KLING_VIDEO },
  },
  "kling-4.0-flash": {
    name: "Kling 4.0 Flash",
    fields: { images: KLING_IMAGE, videos: KLING_VIDEO },
  },
  "smpl-gensu": {
    name: "Gensu",
    fields: { images: KLING_GEN_IMAGE, videoUrl: KLING_GEN_VIDEO },
  },
  "smpl-remix": { name: "Remix", fields: { videoUrl: KLING_GEN_VIDEO } },
  "smpl-ripper": { name: "Ripper", fields: { videoUrl: KLING_GEN_VIDEO } },
  "smpl-ad-multiplier": {
    name: "Ad Multiplier",
    fields: { images: KLING_GEN_IMAGE, videoUrl: KLING_GEN_VIDEO },
  },
  "smpl-artist-video-clip": {
    name: "Kling 4.0",
    fields: { images: KLING_GEN_IMAGE },
  },
  "kling-v3-image-to-video": {
    name: "Kling 3.0",
    fields: { startImageUrl: KLING_V3_IMAGE, endImageUrl: KLING_V3_IMAGE },
  },
  "kling-v3-pro-motion-control": {
    name: "Kling 3.0 Motion Control",
    fields: {
      imageUrl: KLING_V3_IMAGE,
      videoUrl: {
        kind: "video",
        formats: ["mp4", "mov"],
        maxMB: 100,
        minSide: 340,
        maxSide: 3850,
        seconds: [3, 30],
      },
    },
  },
  "kling-o3-image": {
    name: "Kling O3",
    fields: {
      images: { kind: "image", maxMB: 10, minSide: 300, aspect: [0.4, 2.5] },
    },
  },
  "seedance-2.5": {
    name: "Seedance 2.5",
    fields: {
      imageUrl: SEEDANCE_IMAGE,
      endImageUrl: SEEDANCE_IMAGE,
      images: SEEDANCE_IMAGE,
      videoUrl: SEEDANCE_VIDEO,
      videos: SEEDANCE_VIDEO,
      audios: SEEDANCE_AUDIO,
    },
  },
  "fal-seedance-2.5": {
    name: "Seedance 2.5",
    fields: {
      images: SEEDANCE_IMAGE,
      videos: SEEDANCE_VIDEO,
      audios: SEEDANCE_AUDIO,
    },
  },
  "fal-happy-wan": {
    name: "Happy Wan",
    fields: {
      images: { kind: "image" },
      videos: { kind: "video", maxMB: 100, seconds: [2, 45] },
      audios: { kind: "audio", formats: ["wav", "mp3"], maxMB: 15, seconds: [2, 45] },
    },
    totalSeconds: { videos: 45, audios: 45 },
  },
  "seedance-2-0": {
    name: "Seedance 2.0",
    fields: { imageUrl: SEEDANCE_IMAGE, endImageUrl: SEEDANCE_IMAGE },
  },
  // The Artist cuts the song and video itself: only the character images are checked.
  "smpl-artist": { name: "Artist", fields: { images: SEEDANCE_IMAGE } },
  "omnihuman-v2": {
    name: "OmniHuman",
    fields: {
      imageUrl: SEEDANCE_IMAGE,
      audioUrl: { kind: "audio", maxMB: 15, seconds: [4, 300] },
    },
  },
  "seedream-v4-5": {
    name: "Seedream 4.5",
    fields: { images: { kind: "image", maxMB: 30, aspect: [1 / 16, 16] } },
  },
  "gemini-flash-image": {
    name: "Nano Banana 3",
    fields: { images: GEMINI_IMAGE },
  },
  "smpl-ai-influencer": {
    name: "AI Influencer",
    fields: { imageUrl: GEMINI_IMAGE, itemImageUrls: GEMINI_IMAGE },
  },
  "smpl-ads-studio": { name: "Ads Studio", fields: { images: GEMINI_IMAGE } },
  "veo-3": {
    name: "Veo 3",
    fields: { images: { kind: "image", formats: ["jpg", "png"], maxMB: 20 } },
  },
  "gpt-image-2": {
    name: "GPT Image 2",
    fields: {
      images: { kind: "image", formats: ["png", "jpg", "webp"], maxMB: 50 },
    },
  },
  "grok-imagine-video-1.5": {
    name: "Grok Imagine",
    fields: { images: { kind: "image", formats: ["jpg", "png", "webp"] } },
  },
};
