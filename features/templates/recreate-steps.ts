import { AiModelsEnum, normalizeModelId } from "@/features/generation/enums/models.enum";
import type { Template } from "./types";

/** What a Recreate step asks for (same list as the backend's RECREATE_STEP_KINDS). */
export type RecreateStepKind = "song" | "character" | "product" | "video" | "image";
/** The model input a step fills (backend RECREATE_STEP_FIELDS). */
export type RecreateStepField = "images" | "videos" | "audios" | "imageUrl" | "videoUrl" | "audioUrl" | "itemImageUrls";

export interface RecreateStep {
  kind: RecreateStepKind;
  field: RecreateStepField;
  /** Position in a list field (0 for single fields). */
  index: number;
  label?: string | null;
  hint?: string | null;
  required: boolean;
}

export const STEP_KINDS: { value: RecreateStepKind; label: string }[] = [
  { value: "song", label: "Song" },
  { value: "character", label: "Character" },
  { value: "product", label: "Product" },
  { value: "video", label: "Reference video" },
  { value: "image", label: "Image" },
];

export type SlotMedia = "image" | "video" | "audio";

/** What each field holds. */
export const FIELD_MEDIA: Record<RecreateStepField, SlotMedia> = {
  images: "image",
  imageUrl: "image",
  itemImageUrls: "image",
  videos: "video",
  videoUrl: "video",
  audios: "audio",
  audioUrl: "audio",
};

const LIST_FIELDS: ReadonlySet<RecreateStepField> = new Set(["images", "videos", "audios", "itemImageUrls"]);
export const isListField = (f: RecreateStepField) => LIST_FIELDS.has(f);

/** The media inputs each model takes, with how many a list holds. */
type Slots = Partial<Record<RecreateStepField, number>>;
const IMAGE_MODEL: Slots = { images: 10 };
export const MODEL_SLOTS: Partial<Record<AiModelsEnum, Slots>> = {
  [AiModelsEnum.KLING_4_0]: { images: 10, videos: 3 },
  [AiModelsEnum.KLING_4_0_FLASH]: { images: 10, videos: 3 },
  [AiModelsEnum.SEEDANCE_2_5]: { images: 9, videos: 3, audios: 3 },
  [AiModelsEnum.FAL_SEEDANCE_2_5]: { images: 9, videos: 3, audios: 3 },
  [AiModelsEnum.FAL_HAPPY_WAN]: { images: 50, videos: 10, audios: 10 },
  [AiModelsEnum.SMPL_GENSU]: { videoUrl: 1, images: 3 },
  [AiModelsEnum.SMPL_REMIX]: { videoUrl: 1 },
  [AiModelsEnum.SMPL_RIPPER]: { videoUrl: 1 },
  [AiModelsEnum.SMPL_AD_MULTIPLIER]: { videoUrl: 1, images: 10 },
  [AiModelsEnum.SMPL_VOICE_CHANGER]: { videoUrl: 1 },
  [AiModelsEnum.SMPL_AI_INFLUENCER]: { imageUrl: 1, itemImageUrls: 3 },
  [AiModelsEnum.SMPL_ARTIST_VIDEO_CLIP]: { audioUrl: 1, images: 1 },
  [AiModelsEnum.SMPL_ARTIST]: { audioUrl: 1, images: 1, videoUrl: 1 },
  [AiModelsEnum.OMNIHUMAN_V2]: { imageUrl: 1, audioUrl: 1 },
  [AiModelsEnum.KLING_V3_PRO_MOTION_CONTROL]: { imageUrl: 1, videoUrl: 1 },
  [AiModelsEnum.KLING_V3_IMAGE_TO_VIDEO]: { imageUrl: 1 },
  [AiModelsEnum.SEEDANCE_2_0]: { imageUrl: 1 },
  [AiModelsEnum.VEO_3]: { images: 3 },
  [AiModelsEnum.GROK_IMAGINE_VIDEO_1_5]: { images: 1 },
  // Nano Banana 3 takes up to 14 reference images.
  [AiModelsEnum.GEMINI_FLASH_IMAGE]: { images: 14 },
  [AiModelsEnum.KLING_O3_IMAGE]: IMAGE_MODEL,
  [AiModelsEnum.GPT_IMAGE_2]: IMAGE_MODEL,
  [AiModelsEnum.SEEDREAM_V4_5]: IMAGE_MODEL,
  [AiModelsEnum.SMPL_ADS_STUDIO]: IMAGE_MODEL,
};

export const slotsOf = (model: string): Slots => MODEL_SLOTS[normalizeModelId(model) as AiModelsEnum] ?? {};

/** Every slot a step can point at on this model ("Image 2" = images[1]). */
export function slotOptions(model: string) {
  return (Object.entries(slotsOf(model)) as [RecreateStepField, number][]).flatMap(([field, max]) =>
    Array.from({ length: isListField(field) ? max : 1 }, (_, index) => ({ field, index, label: slotLabel(field, index) })),
  );
}

export function slotLabel(field: RecreateStepField, index: number) {
  const media = FIELD_MEDIA[field];
  const name = field === "itemImageUrls" ? "Item" : media === "image" ? "Image" : media === "video" ? "Video" : "Audio";
  return isListField(field) ? `${name} ${index + 1}` : name;
}

const CHARACTER =
  /\b(faces?|wom[ae]n|m[ae]n|girls?|boys?|models?|model's|persons?|people|characters?|influencers?|identity|creators?|actors?|actress|artists?|singers?|avatars?|selfie)\b/i;

/**
 * What the prompt says "@Image N" is: its definition ("@Image 1 is the serum bottle"), else
 * the clause of its first mention; "" when it isn't named.
 */
function aboutImage(prompt: string, n: number): string {
  const ref = `@\\s?Image\\s?${n}(?!\\d)`;
  const defined = new RegExp(`${ref}\\s+(?:is|are|defines|shows|=|:)([^.\\n@]*)`, "i").exec(prompt);
  if (defined) return defined[1];
  const first = new RegExp(`([^.\\n]*${ref}[^.\\n]*)`, "i").exec(prompt);
  return first ? first[1] : "";
}

/** The highest "@Image N" the prompt mentions. */
function imagesInPrompt(prompt: string): number {
  return Math.max(0, ...[...prompt.matchAll(/@\s?Image\s?(\d+)/gi)].map((m) => Number(m[1])).filter((n) => n > 0 && n <= 14));
}

const ORDER: RecreateStepKind[] = ["song", "character", "product", "image", "video"];

/**
 * The steps the app suggests for a template: one per media slot it uses, plus images its
 * prompt names but doesn't store. An image is a character when the prompt (or the whole
 * prompt, for a single unnamed image) talks about a face or a person, else a product.
 */
export function suggestSteps(template: Pick<Template, "model" | "input">): RecreateStep[] {
  const input = (template.input ?? {}) as Record<string, unknown>;
  const prompt = typeof input.prompt === "string" ? input.prompt : "";
  const slots = slotsOf(template.model);
  const steps: RecreateStep[] = [];
  const stored = (field: RecreateStepField) => {
    const v = input[field];
    return Array.isArray(v) ? v.filter((x) => typeof x === "string" && x).length : typeof v === "string" && v ? 1 : 0;
  };

  for (const [field, max] of Object.entries(slots) as [RecreateStepField, number][]) {
    const media = FIELD_MEDIA[field];
    let count = Math.min(max, stored(field));
    if (field === "images") count = Math.min(max, Math.max(count, imagesInPrompt(prompt)));
    for (let index = 0; index < count; index++) {
      const has = index < stored(field);
      if (media === "audio") steps.push({ kind: "song", field, index, required: !has });
      else if (media === "video") steps.push({ kind: "video", field, index, required: !has });
      else {
        const named = aboutImage(prompt, index + 1);
        const text = named || (count === 1 ? prompt : "");
        const character = field === "imageUrl" && normalizeModelId(template.model) === AiModelsEnum.SMPL_AI_INFLUENCER
          ? true
          : field === "itemImageUrls"
            ? false
            : normalizeModelId(template.model) === AiModelsEnum.SMPL_ARTIST_VIDEO_CLIP || CHARACTER.test(text);
        steps.push({ kind: character ? "character" : "product", field, index, required: true });
      }
    }
  }
  return steps.sort((a, b) => ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind) || a.index - b.index);
}

/**
 * The steps Recreate asks for: the model's steps (set once for all its templates), else
 * steps saved on the template before steps moved to models, else the suggestion.
 */
export function stepsFor(template: Template, modelSteps?: RecreateStep[] | null): RecreateStep[] {
  const slots = slotsOf(template.model);
  const fromModel = (modelSteps ?? []).filter((s) => s.field in slots);
  if (fromModel.length) return fromModel;
  const saved = (template.recreateSteps ?? []).filter((s) => s.field in slots);
  return saved.length ? saved : suggestSteps(template);
}

/** "{{product_description}}" fields in the prompt, once each, in order. */
export function promptBlanks(prompt: unknown): string[] {
  if (typeof prompt !== "string") return [];
  return [...new Set([...prompt.matchAll(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g)].map((m) => m[1]))];
}

/** "product_description" → "Product description". */
export const blankLabel = (key: string) => {
  const s = key.replace(/_/g, " ").trim();
  return s.charAt(0).toUpperCase() + s.slice(1);
};

export const stepKey = (s: Pick<RecreateStep, "field" | "index">) => `${s.field}:${s.index}`;

/** What the template holds in a step's slot (shown as "keep the template's"). */
export function templateMediaAt(template: Pick<Template, "input">, s: Pick<RecreateStep, "field" | "index">): string | null {
  const v = (template.input ?? {})[s.field];
  const at = Array.isArray(v) ? v[s.index] : s.index === 0 ? v : null;
  return typeof at === "string" && at ? at : null;
}

/**
 * The input to generate with: the template's, with each pick at its slot, the prompt's
 * blanks filled in, and the style. Everything else stays as the template had it, so
 * "@Image 2" still points at the second picture.
 */
export function applySteps(
  template: Pick<Template, "input">,
  steps: RecreateStep[],
  picks: Record<string, string>,
  extra: { styleId?: string | null; blanks?: Record<string, string> } = {},
): Record<string, unknown> {
  const input: Record<string, unknown> = structuredClone(template.input ?? {});
  for (const s of steps) {
    const url = picks[stepKey(s)];
    if (!url) continue;
    if (isListField(s.field)) {
      const list = Array.isArray(input[s.field]) ? [...(input[s.field] as string[])] : [];
      // A slot past the end (a picture the prompt names but the template didn't store).
      while (list.length < s.index) list.push("");
      list[s.index] = url;
      input[s.field] = list;
    } else {
      input[s.field] = url;
    }
  }
  // No gaps left in lists (an optional earlier slot nobody filled).
  for (const f of LIST_FIELDS) if (Array.isArray(input[f])) input[f] = (input[f] as string[]).filter(Boolean);
  if (typeof input.prompt === "string" && extra.blanks) {
    input.prompt = input.prompt.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (all, key: string) => extra.blanks?.[key]?.trim() || all);
  }
  if (extra.styleId) input.styleId = extra.styleId;
  else delete input.styleId;
  return input;
}
