import { MEDIA_LIMITS, MediaKind, MediaRule } from "./media-limits";

/**
 * Checks picked files against what the model takes (media-limits.ts), in the browser,
 * with the same wording as the backend's pre-check (smpl-backend media-checks.ts).
 */

export type MediaFix = "upscale-video" | "upscale-image" | "choose-another";

export interface MediaFacts {
  format?: string;
  bytes?: number;
  width?: number;
  height?: number;
  seconds?: number;
}

export interface MediaProblem {
  code: string;
  title: string;
  message: string;
  fix: MediaFix;
}

export interface MediaIssue extends MediaProblem {
  model: string;
  modelName: string;
  field: string;
  url: string;
  kind: MediaKind;
  rule: MediaRule;
  facts: MediaFacts;
}

const TITLES: Record<string, string> = {
  E2010: "Image too small",
  E2011: "Image too large",
  E2012: "Image shape not supported",
  E2013: "File too large",
  E2016: "File type not supported",
  E2017: "File length not supported",
  E2018: "Resolution too high",
  E2020: "Video size not supported",
};

const NOUN = { image: "image", video: "video", audio: "audio file" } as const;
const upper = (f: string) => f.toUpperCase();
const listFormats = (formats: string[]) => {
  const names = [...new Set(formats.map(upper))];
  return names.length > 1 ? `${names.slice(0, -1).join(", ")} or ${names[names.length - 1]}` : names[0];
};
const mb = (bytes: number) =>
  `${bytes >= 10 * 1048576 ? Math.round(bytes / 1048576) : (bytes / 1048576).toFixed(1)} MB`;
const secs = (s: number) => `${Math.round(s * 10) / 10} seconds`;
const ratio = (r: number) => (r >= 1 ? `${+r.toFixed(2)}:1` : `1:${+(1 / r).toFixed(2)}`);

function problem(code: string, message: string, fix: MediaFix = "choose-another"): MediaProblem {
  return { code, title: TITLES[code] ?? "File not supported", message, fix };
}

/** What's wrong with a file for a rule, or null if it fits (or can't be measured). */
export function checkMediaFacts(rule: MediaRule, facts: MediaFacts, modelName: string): MediaProblem | null {
  const noun = NOUN[rule.kind];
  const { format, bytes, width, height, seconds } = facts;

  if (rule.formats && format && !rule.formats.includes(format)) {
    return problem(
      "E2016",
      `${modelName} takes ${listFormats(rule.formats)} ${noun}s, and this one is ${upper(format)}. Convert it or choose another.`,
    );
  }
  if (rule.maxMB && bytes && bytes > rule.maxMB * 1048576) {
    return problem("E2013", `This ${noun} is ${mb(bytes)}. ${modelName} takes ${noun}s up to ${rule.maxMB} MB.`);
  }
  if (width && height) {
    const short = Math.min(width, height);
    const long = Math.max(width, height);
    const size = `${width}×${height}`;
    const upscale: MediaFix = rule.kind === "video" ? "upscale-video" : "upscale-image";
    if (rule.minWidth && width < rule.minWidth) {
      return problem(
        "E2020",
        `This ${noun} is ${width} pixels wide. ${modelName} needs ${rule.minWidth}–${rule.maxWidth ?? "∞"} pixels wide.`,
        upscale,
      );
    }
    if (rule.maxWidth && width > rule.maxWidth) {
      return problem("E2020", `This ${noun} is ${width} pixels wide. ${modelName} takes up to ${rule.maxWidth} pixels wide.`);
    }
    if (rule.minSide && short < rule.minSide) {
      return problem(
        rule.kind === "video" ? "E2020" : "E2010",
        `This ${noun} is ${size} pixels. ${modelName} needs at least ${rule.minSide} pixels on each side.`,
        upscale,
      );
    }
    if (rule.maxSide && long > rule.maxSide) {
      return problem(
        rule.kind === "video" ? "E2020" : "E2011",
        `This ${noun} is ${size} pixels. ${modelName} takes up to ${rule.maxSide} pixels on each side.`,
      );
    }
    if (rule.maxPixels && width * height > rule.maxPixels) {
      return problem(
        "E2018",
        `This ${noun} is ${size} pixels. ${modelName} takes up to ${(rule.maxPixels / 1e6).toFixed(1)} million pixels (about 4K).`,
      );
    }
    const aspect = width / height;
    if (rule.aspect && (aspect < rule.aspect[0] - 0.005 || aspect > rule.aspect[1] + 0.005)) {
      return problem(
        "E2012",
        `This ${noun} is ${size} pixels, too ${aspect < 1 ? "tall" : "wide"} for ${modelName}. It takes shapes from ${ratio(rule.aspect[0])} to ${ratio(rule.aspect[1])}. Crop it and try again.`,
      );
    }
  }
  if (rule.seconds && seconds) {
    const [min, max] = rule.seconds;
    if (seconds < min - 0.2 || seconds > max + 0.5) {
      return problem(
        "E2017",
        `This ${noun} is ${secs(seconds)} long. ${modelName} takes ${min}–${max} seconds.${seconds > max ? " Trim it and try again." : ""}`,
      );
    }
  }
  return null;
}

// ── Reading a file's facts in the browser ───────────────────────────────────────

const BY_MIME: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/bmp": "bmp",
  "image/tiff": "tiff",
  "image/heic": "heic",
  "image/heif": "heif",
  "image/avif": "avif",
  "video/mp4": "mp4",
  "video/quicktime": "mov",
  "video/webm": "webm",
  "audio/mpeg": "mp3",
  "audio/mp3": "mp3",
  "audio/wav": "wav",
  "audio/x-wav": "wav",
  "audio/wave": "wav",
  "audio/mp4": "m4a",
  "audio/x-m4a": "m4a",
  "audio/aac": "aac",
  "audio/ogg": "ogg",
};
const EXT_ALIASES: Record<string, string> = { jpeg: "jpg", tif: "tiff" };

export const formatFromMime = (mime?: string | null) =>
  mime ? BY_MIME[mime.split(";")[0].trim().toLowerCase()] : undefined;

export function formatFromUrl(url: string): string | undefined {
  let path = url;
  try {
    path = new URL(url).pathname;
  } catch {
    /* a bare path */
  }
  const ext = /\.([a-z0-9]{2,5})$/i.exec(path)?.[1]?.toLowerCase();
  return ext ? (EXT_ALIASES[ext] ?? ext) : undefined;
}

/** Width, height and length, read by the browser; {} if it can't. */
function readElement(url: string, kind: MediaKind): Promise<MediaFacts> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve({}), 15_000);
    const done = (f: MediaFacts) => {
      clearTimeout(timer);
      resolve(f);
    };
    if (kind === "image") {
      const img = new window.Image();
      img.onload = () => done({ width: img.naturalWidth, height: img.naturalHeight });
      img.onerror = () => done({});
      img.src = url;
      return;
    }
    const el = document.createElement(kind === "video" ? "video" : "audio");
    el.preload = "metadata";
    el.muted = true;
    el.onloadedmetadata = () => {
      const v = el as HTMLVideoElement;
      done({
        width: kind === "video" ? v.videoWidth || undefined : undefined,
        height: kind === "video" ? v.videoHeight || undefined : undefined,
        seconds: Number.isFinite(el.duration) && el.duration > 0 ? el.duration : undefined,
      });
      el.removeAttribute("src");
      el.load();
    };
    el.onerror = () => done({});
    el.src = url;
  });
}

/** Type and size from the headers (when the server lets us read them). */
async function readHeaders(url: string): Promise<MediaFacts> {
  try {
    const res = await fetch(url, { method: "HEAD" });
    if (!res.ok) return {};
    const bytes = Number(res.headers.get("content-length")) || undefined;
    return { format: formatFromMime(res.headers.get("content-type")), bytes };
  } catch {
    return {};
  }
}

const cache = new Map<string, Promise<MediaFacts>>();

/**
 * Type and size of files this browser uploaded, by URL. Our storage host sends no CORS
 * headers, so the page can't read them back, and older upload URLs have no extension.
 */
const uploaded = new Map<string, MediaFacts>();

/** Call after an upload: the check then knows the file's type and size. */
export function rememberUpload(url: string, file: File) {
  uploaded.set(url, { format: formatFromMime(file.type) ?? formatFromUrl(file.name), bytes: file.size });
}

/** Everything the browser can find out about a file at a URL (cached per URL). */
export function readMediaFacts(url: string, kind: MediaKind): Promise<MediaFacts> {
  const key = `${kind}:${url}`;
  let p = cache.get(key);
  if (!p) {
    p = Promise.all([readHeaders(url), readElement(url, kind)]).then(([h, e]) => ({
      ...e,
      bytes: h.bytes ?? uploaded.get(url)?.bytes,
      format: h.format ?? uploaded.get(url)?.format ?? formatFromUrl(url),
    }));
    cache.set(key, p);
  }
  return p;
}

const urlsIn = (value: unknown): string[] =>
  (Array.isArray(value) ? value : [value]).filter(
    (v): v is string => typeof v === "string" && /^(https?:|blob:)/i.test(v),
  );

/** The rule for a model's field, if the model has limits for it. */
export function ruleFor(model: string, field: string): { rule: MediaRule; modelName: string } | null {
  const limits = MEDIA_LIMITS[model];
  const rule = limits?.fields[field];
  return rule ? { rule, modelName: limits.name } : null;
}

/** The first of these files (in a model's field) that the model can't take, or null. */
export async function findFieldIssue(model: string, field: string, urls: string[]): Promise<MediaIssue | null> {
  const r = ruleFor(model, field);
  if (!r) return null;
  for (const url of urlsIn(urls)) {
    const facts = await readMediaFacts(url, r.rule.kind);
    const p = checkMediaFacts(r.rule, facts, r.modelName);
    if (p) return { ...p, model, modelName: r.modelName, field, url, kind: r.rule.kind, rule: r.rule, facts };
  }
  return null;
}

/** The first file in a whole input that the model can't take, or null. */
export async function findMediaIssue(model: string, input: unknown): Promise<MediaIssue | null> {
  const limits = MEDIA_LIMITS[model];
  if (!limits || !input || typeof input !== "object") return null;
  const values = input as Record<string, unknown>;
  for (const field of Object.keys(limits.fields)) {
    const issue = await findFieldIssue(model, field, urlsIn(values[field]));
    if (issue) return issue;
  }
  return null;
}

/** A local file (before upload) checked for its type and size; null if it fits. */
export function checkFile(model: string, field: string, file: File): MediaProblem | null {
  const r = ruleFor(model, field);
  if (!r) return null;
  const format = formatFromMime(file.type) ?? formatFromUrl(file.name);
  return checkMediaFacts(r.rule, { format, bytes: file.size }, r.modelName);
}
