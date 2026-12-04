/**
 * Makes an uploaded image fit every model we offer, in the browser, before upload.
 * The common ground of all image inputs (media-limits.ts): JPG or PNG, at most 7 MB,
 * each side at least 300 px and at most 6000 px. We aim a little inside that: the long
 * side at most 4096 px. Shape (2:5 to 5:2 for most models) needs a crop, so it's left
 * to the upload editor and the media checks.
 *
 * Files that already fit are uploaded untouched (no quality loss). Anything the
 * browser can't decode (HEIC outside Safari) is uploaded as it is.
 */

export const IMAGE_TARGET = {
  maxBytes: 7 * 1024 * 1024,
  minSide: 300,
  maxLongSide: 4096,
} as const;

export interface NormalizedImage {
  file: File;
  /** What changed, for a short note to the user; null when the file was kept. */
  change: string | null;
}

const FITS_TYPE = /^image\/(jpeg|jpg|png)$/i;
/** Types that can carry transparency: kept as PNG when the PNG still fits. */
const MAY_HAVE_ALPHA = /^image\/(png|webp|gif|avif)$/i;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Couldn't read the image"));
    img.src = src;
  });
}

const encode = (canvas: HTMLCanvasElement, type: string, quality?: number) =>
  new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));

/** Target size: long side ≤ 4096 px, short side ≥ 300 px (upscaled if needed). */
export function targetSize(width: number, height: number): { width: number; height: number } {
  const long = Math.max(width, height);
  const short = Math.min(width, height);
  let scale = 1;
  if (long > IMAGE_TARGET.maxLongSide) scale = IMAGE_TARGET.maxLongSide / long;
  else if (short < IMAGE_TARGET.minSide) scale = Math.min(IMAGE_TARGET.minSide / short, IMAGE_TARGET.maxLongSide / long);
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

function hasTransparency(ctx: CanvasRenderingContext2D, width: number, height: number): boolean {
  // Sample a grid (up to ~250k pixels) rather than every pixel.
  const step = Math.max(1, Math.floor(Math.sqrt((width * height) / 250_000)));
  const data = ctx.getImageData(0, 0, width, height).data;
  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) if (data[(y * width + x) * 4 + 3] < 255) return true;
  }
  return false;
}

export async function normalizeImage(file: File): Promise<NormalizedImage> {
  if (!file.type.startsWith("image/") || file.type === "image/svg+xml") return { file, change: null };
  const url = URL.createObjectURL(file);
  try {
    const img = await loadImage(url).catch(() => null);
    if (!img || !img.naturalWidth || !img.naturalHeight) return { file, change: null };
    const w0 = img.naturalWidth;
    const h0 = img.naturalHeight;
    const size = targetSize(w0, h0);
    const resized = size.width !== w0 || size.height !== h0;
    if (FITS_TYPE.test(file.type) && !resized && file.size <= IMAGE_TARGET.maxBytes) return { file, change: null };

    const draw = (width: number, height: number) => {
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      if (!ctx) throw new Error("Canvas not available");
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(img, 0, 0, width, height);
      return { canvas, ctx };
    };

    let { width, height } = size;
    let { canvas, ctx } = draw(width, height);
    const alpha = MAY_HAVE_ALPHA.test(file.type) && hasTransparency(ctx, width, height);

    let blob: Blob | null = null;
    let type = "image/jpeg";
    if (alpha) {
      blob = await encode(canvas, "image/png");
      if (blob && blob.size <= IMAGE_TARGET.maxBytes) type = "image/png";
      else blob = null; // Too big as PNG: JPEG below (on white, as models see it anyway).
    }
    if (!blob) {
      if (alpha) {
        // JPEG has no transparency; flatten on white instead of black.
        const flat = document.createElement("canvas");
        flat.width = width;
        flat.height = height;
        const fctx = flat.getContext("2d")!;
        fctx.fillStyle = "#fff";
        fctx.fillRect(0, 0, width, height);
        fctx.drawImage(canvas, 0, 0);
        canvas = flat;
      }
      for (const quality of [0.92, 0.85, 0.75]) {
        blob = await encode(canvas, "image/jpeg", quality);
        if (blob && blob.size <= IMAGE_TARGET.maxBytes) break;
      }
      // Still too big (rare: a noisy 4096 px photo): shrink until it fits.
      while (blob && blob.size > IMAGE_TARGET.maxBytes && Math.min(width, height) * 0.8 >= IMAGE_TARGET.minSide) {
        width = Math.round(width * 0.8);
        height = Math.round(height * 0.8);
        ({ canvas, ctx } = draw(width, height));
        if (alpha) {
          ctx.globalCompositeOperation = "destination-over";
          ctx.fillStyle = "#fff";
          ctx.fillRect(0, 0, width, height);
        }
        blob = await encode(canvas, "image/jpeg", 0.85);
      }
    }
    if (!blob) return { file, change: null };

    const ext = type === "image/png" ? "png" : "jpg";
    const base = file.name.replace(/\.[^.]+$/, "") || "image";
    const out = new File([blob], `${base}.${ext}`, { type });
    const notes: string[] = [];
    if (!FITS_TYPE.test(file.type) || (type === "image/jpeg" && !/jpe?g/i.test(file.type))) notes.push(`converted to ${ext.toUpperCase()}`);
    if (width !== w0 || height !== h0) notes.push(`${width < w0 ? "resized" : "enlarged"} to ${width}×${height}`);
    if (!notes.length && out.size < file.size) notes.push("compressed");
    return { file: out, change: notes.join(", ") || null };
  } catch {
    return { file, change: null };
  } finally {
    URL.revokeObjectURL(url);
  }
}
