import {
  CalculateMediaCostRequest,
  CalculateMediaCostResponse,
} from "@/features/media/types/api";
import { EditGenerateRequest, GenerateImageRequest, GenerateRequest, GenerateVideoRequest } from "../types/api";
import { GenerationQueue } from "../types/generation";
import { clearRecreatedFrom, clientOrigin } from "../lib/origin";
export async function fetchGenerationCost(
  data: CalculateMediaCostRequest,
): Promise<CalculateMediaCostResponse> {
  const { model, input } = data;
  const res = await fetch(`/api/credits/estimate/${encodeURIComponent(model)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ input }),
  });
  const json = await res.json().catch(() => null);
  if (!res.ok) {
    // e.g. "This model's price isn't set up yet": shown under Generate, which is disabled.
    throw new Error(json?.message ?? "Couldn't price this generation");
  }
  return (json?.data ?? json) as CalculateMediaCostResponse;
}
/** Models the current user has completed at least one generation with. */
export async function fetchUserModels(): Promise<string[]> {
  const res = await fetch("/api/generation/me/models");
  if (!res.ok) throw new Error("Could not load your models");
  const json = await res.json();
  return Array.isArray(json) ? json : [];
}

export async function fetchGenerationQueues(
  domain: string = "media-generation",
): Promise<GenerationQueue[] | []> {
  const res = await fetch(`/api/media/me/queues?domain=${encodeURIComponent(domain)}`);
  const json = await res.json().catch(() => null);
  // Throw so React Query keeps the last queue on screen and retries, instead of
  // replacing it with nothing while the backend is briefly unavailable.
  if (!res.ok || !json) throw new Error(json?.error || "Failed to load generation queue");
  return json.data ?? [];
}
/**
 * Takes the queue record's `id`. The GenerationQueue type also declares a
 * `jobId`, but the /media/me/queues payload does not actually return one —
 * nothing else in the app reads that field.
 */
export async function refundGeneration(generationId: string) {
  const res = await fetch(`/api/generation/${generationId}/refund`, {
    method: "POST",
  });
  const json = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(
      json?.error || json?.message || "Failed to refund this generation",
    );
  }
  return json?.data ?? json;
}

export async function generate(data: GenerateRequest) {
  const res = await fetch("/api/generation", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...data, origin: clientOrigin(data.model) }),
  });
  const json = await res.json();
  if (!json.success) throw generationError(json);
  clearRecreatedFrom();
  return json.data;
}

/**
 * The error for a refused request. A file the model can't take (the backend's pre-check)
 * carries its code and `details` ({ field, url, fix }) for the fix popup.
 */
function generationError(json: { message?: string; error?: { code?: string; details?: { details?: unknown } } }) {
  return Object.assign(new Error(json.message || "Request failed"), {
    code: json.error?.code,
    details: json.error?.details?.details,
  });
}
export async function editGeneration(data: EditGenerateRequest) {
  const res = await fetch("/api/generation/edit", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...data, origin: clientOrigin(data.model) }),
  });
  const json = await res.json();
  if (!json.success) throw generationError(json);
  clearRecreatedFrom();
  return json.data;
}
export async function videoGeneration(data: GenerateRequest) {
  const res = await fetch("/api/ai-media/generate", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });
  const json = await res.json();
  if (!json.success) {
    throw new Error(json.message);
  }
  return json.data;
}
export async function imageGeneration(data: GenerateImageRequest) {
  const res = await fetch("/api/ai-media/generate/image", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(data),
  });
  const json = await res.json();
  if (!json.success) {
    throw new Error(json.message);
  }
  return json.data;
}
