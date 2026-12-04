"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type { HowItWorksSlide } from "@/components/HowItWorks";
import type { OfferingKind, Thumbnail } from "@/features/catalog/catalog";
import type { RecreateStep } from "@/features/templates/recreate-steps";

// ─── GET /admin/catalog ─────────────────────────────────────────────────────────

export interface CatalogEdit {
  at: string;
  by: string | null;
  changes: Record<string, unknown>;
}

interface Base {
  id: string;
  name: string;
  description: string;
  enabled: boolean;
  defaults: { name: string; description: string };
  updatedAt: string | null;
  updatedBy: string | null;
  history: CatalogEdit[];
}

export interface AdminOffering extends Base {
  kind: OfferingKind;
  mediaType: "image" | "video" | "audio" | "text";
  surfaces: ("create" | "edit" | "studio")[];
  provider: string | null;
  internal: boolean;
  renamable: boolean;
  engines: { offering?: string; label: string; name: string }[];
  costFromEngine: boolean;
  thumbnail: Thumbnail | null;
  recreateSteps: RecreateStep[] | null;
  howItWorks: HowItWorksSlide[] | null;
}

export interface AdminStudio extends Base {
  route: string;
  offerings: string[];
}

export interface CatalogContent {
  templates: Record<string, { total: number; published: number }>;
  studios: Record<string, { items: { label: string; count: number; href: string }[] }>;
}

export type EntryPatch = Partial<{
  name: string | null;
  description: string | null;
  enabled: boolean;
  thumbnail: Thumbnail | null;
  howItWorks: HowItWorksSlide[] | null;
}>;

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/api/admin/catalog${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
  });
  const json = await res.json().catch(() => null);
  if (!res.ok) throw new Error(json?.error || json?.message || "Request failed");
  return (json?.data ?? json) as T;
}

export const catalogKeys = {
  all: ["admin", "catalog"] as const,
  content: ["admin", "catalog", "content"] as const,
};

export function useAdminCatalog() {
  return useQuery({
    queryKey: catalogKeys.all,
    queryFn: () => api<{ offerings: AdminOffering[]; studios: AdminStudio[] }>(""),
  });
}

/** Templates per model and the media each studio runs on, counted. */
export function useCatalogContent() {
  return useQuery({
    queryKey: catalogKeys.content,
    queryFn: () => api<CatalogContent>("/content"),
    staleTime: 60_000,
  });
}

/** Saves one offering or studio; the admin's own app picks up the change too. */
export function useSaveEntry(ref: "offering" | "studio", id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (patch: EntryPatch) =>
      api(`/${ref === "studio" ? "studios" : "offerings"}/${encodeURIComponent(id)}`, {
        method: "PATCH",
        body: JSON.stringify(patch),
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["admin", "catalog"] });
      void qc.invalidateQueries({ queryKey: ["catalog"] });
      void qc.invalidateQueries({ queryKey: ["admin", "pricing"] });
    },
    onError: (e) => toast.error((e as Error).message),
  });
}

export const KIND_LABEL: Record<OfferingKind, string> = {
  model: "Model",
  generator: "Smpl generator",
  compute: "Smpl compute",
};

/** Offerings with their own content editor. */
export const CONTENT_PAGES: Record<string, string> = {
  "smpl-artist-video-clip": "/admin/catalog/artist-video-clip",
};

export const when = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : null;
