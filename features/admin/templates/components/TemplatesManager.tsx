"use client";
import { ModelStepsDialog } from "./ModelStepsDialog";
import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowDown, ArrowUp, Eye, EyeOff, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import PromptComposer from "@/features/generation/components/prompt/PromptComposer";
import InfluencerBuilder from "@/features/ai-influencer/components/InfluencerBuilder";
import AdsBuilder from "@/features/ads-studio/components/AdsBuilder";
import { InfluencerBulkGenerator } from "./InfluencerBulkGenerator";
import {
  AiModelsEnum,
  IMAGE_MODELS,
  Model,
  STUDIO_MODELS,
  VIDEO_MODELS,
  isEditTool,
} from "@/features/generation/enums/models.enum";
import { GenerationTypeEnum } from "@/features/generation/types/generation";
import { useGenerationQueuesQuery } from "@/features/generation/hooks/generation";
import { useAiGenerationControlStore } from "@/stores/useAiGenerationControlStore";
import { useAdminTemplatesQuery } from "@/features/media/queries/media";
import { useDeleteTemplateMutation } from "@/features/media/hooks/useTemplates";
import { QueuedGenerationTile } from "@/features/media/components/QueuedGenerationTile";
import { Template } from "@/features/templates/types";
import { reorderTemplates, updateTemplate } from "@/features/templates/api";
import { TemplateMedia } from "@/features/templates/components/TemplateMedia";
import { TemplatePreviewDialog } from "@/features/templates/components/TemplatePreviewDialog";
import { TemplateEditDialog } from "./TemplateEditDialog";
import { offeringName, useCatalog } from "@/features/catalog/catalog";
import { type as adminType } from "@/features/admin/components/type";
import { AdminPage, PageHeader, Panel } from "@/features/admin/components/kit";
import { cardClass } from "@/features/admin/components/data-viz/palette";
import { cn } from "@/lib/utils";

const MODEL_GROUPS: {
  label: string;
  type: GenerationTypeEnum;
  models: Model[];
}[] = [
  {
    label: "Image",
    type: GenerationTypeEnum.IMAGE,
    models: IMAGE_MODELS.filter((m) => !isEditTool(m.id)),
  },
  {
    label: "Video",
    type: GenerationTypeEnum.VIDEO,
    models: VIDEO_MODELS.filter((m) => !isEditTool(m.id)),
  },
  { label: "Studios", type: GenerationTypeEnum.IMAGE, models: STUDIO_MODELS },
];

export function TemplatesManager() {
  const queryClient = useQueryClient();
  // Names follow the catalog (admin renames); hidden ones stay listed for templates.
  useCatalog();
  const { model, setModel, setMediaType, setTemplateMode } =
    useAiGenerationControlStore();
  const [preview, setPreview] = useState<Template | null>(null);
  const [editing, setEditing] = useState<Template | null>(null);
  const [toDelete, setToDelete] = useState<Template | null>(null);
  const [stepsOpen, setStepsOpen] = useState(false);
  // Templates per model, for the model list.
  const counts = useQuery({
    queryKey: ["admin", "catalog", "content"],
    queryFn: async () => {
      const res = await fetch("/api/admin/catalog/content");
      const json = await res.json().catch(() => null);
      if (!res.ok) throw new Error("Couldn't load the counts");
      return (json?.data ?? json) as {
        templates: Record<string, { total: number; published: number }>;
      };
    },
    staleTime: 60_000,
  });
  const deleteTemplate = useDeleteTemplateMutation();

  // Composers on this page create templates, not the admin's own media.
  useEffect(() => {
    setTemplateMode(true);
    return () => setTemplateMode(false);
  }, [setTemplateMode]);

  const pickModel = (type: GenerationTypeEnum, id: AiModelsEnum) => {
    // setMediaType resets the model, so set the model after it.
    setMediaType(type);
    setModel(id);
  };

  // Opened from the Catalog hub with ?model=<id>: start on that model.
  useEffect(() => {
    const wanted = new URLSearchParams(window.location.search).get("model");
    if (!wanted) return;
    const group = MODEL_GROUPS.find((g) =>
      g.models.some((m) => m.id === wanted),
    );
    if (group) pickModel(group.type, wanted as AiModelsEnum);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const { data, isFetched, hasNextPage, fetchNextPage, isFetchingNextPage } =
    // Up to 200 per model, so the display order covers all of them.
    useAdminTemplatesQuery(model, 200);
  const templates = data?.pages.flatMap((p) => p.data) ?? [];
  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: ["templates"] });

  const togglePublished = async (t: Template) => {
    try {
      await updateTemplate(t.id, { isPublished: !t.isPublished });
      refresh();
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const moveTemplate = async (index: number, dir: -1 | 1) => {
    const ids = templates.map((t) => t.id);
    const j = index + dir;
    if (j < 0 || j >= ids.length) return;
    [ids[index], ids[j]] = [ids[j], ids[index]];
    try {
      await reorderTemplates(ids);
      refresh();
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  // Show this model's running jobs and refresh the list when one finishes.
  const { data: queues } = useGenerationQueuesQuery();
  const running = useMemo(
    () =>
      queues?.filter(
        (q: { status: string; model?: string; mediaId?: string }) =>
          ["pending", "processing"].includes(q.status) && !q.mediaId,
      ) ?? [],
    [queues],
  );
  const seenSuccess = useRef(new Set<string>());
  useEffect(() => {
    let finished = false;
    queues?.forEach((q: { id: string; status: string }) => {
      if (q.status === "success" && !seenSuccess.current.has(q.id)) {
        seenSuccess.current.add(q.id);
        finished = true;
      }
    });
    if (finished) queryClient.invalidateQueries({ queryKey: ["templates"] });
  }, [queues, queryClient]);

  const modelName = offeringName(
    model,
    [...IMAGE_MODELS, ...VIDEO_MODELS, ...STUDIO_MODELS].find(
      (m) => m.id === model,
    )?.name ?? model,
  );

  const published = templates.filter((t) => t.isPublished).length;

  return (
    <AdminPage>
      <PageHeader title="Templates" />

      <div className="grid items-start gap-4 lg:grid-cols-[260px_minmax(0,1fr)]">
        <nav
          aria-label="Models"
          className={cn(cardClass, "flex flex-col gap-0.5 p-3")}
        >
          {MODEL_GROUPS.map((group) => (
            <div key={group.label} className="flex flex-col gap-0.5 pb-2">
              <p className={cn("px-3 pt-2 pb-1.5", adminType.label)}>
                {group.label}
              </p>
              {group.models.map((m) => {
                const count = counts.data?.templates[m.id]?.total;
                return (
                  <button
                    key={m.id}
                    type="button"
                    aria-pressed={model === m.id}
                    onClick={() => pickModel(group.type, m.id)}
                    className={cn(
                      "flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-[14px] font-medium transition-colors",
                      model === m.id
                        ? "bg-white/[0.08] text-[#f4f4f6]"
                        : "text-[#c9c9d4] hover:text-[#f4f4f6]",
                    )}
                  >
                    <span className="truncate">
                      {offeringName(m.id, m.name)}
                    </span>
                    <span className="text-[12px] tabular-nums text-[#9a9aa8]">
                      {count ?? ""}
                    </span>
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="flex min-w-0 flex-col gap-4">
          {stepsOpen && templates[0] && (
            <ModelStepsDialog
              model={model}
              modelName={modelName}
              sample={templates[0]}
              onClose={() => setStepsOpen(false)}
            />
          )}

          <Panel
            title={`New ${modelName} template`}
            subtitle="Write the prompt, pick the settings, generate. Recreate steps apply to all of this model's templates."
            action={
              <button
                type="button"
                disabled={!templates.length}
                title={
                  templates.length
                    ? "Recreate steps for every " + modelName + " template"
                    : "Add a template first: the suggestion starts from one"
                }
                onClick={() => setStepsOpen(true)}
                className="flex h-10 shrink-0 items-center rounded-xl border border-white/10 px-3.5 text-[14px] font-semibold text-[#f4f4f6] hover:bg-white/[0.06] disabled:opacity-40"
              >
                Edit steps
              </button>
            }
          >
            {model === AiModelsEnum.SMPL_AI_INFLUENCER ? (
              <div className="max-w-xl">
                <InfluencerBuilder />
              </div>
            ) : model === AiModelsEnum.SMPL_ADS_STUDIO ? (
              <div className="max-w-xl">
                <AdsBuilder />
              </div>
            ) : (
              <PromptComposer bare />
            )}
            {model === AiModelsEnum.SMPL_AI_INFLUENCER && (
              <div className="mt-4">
                <InfluencerBulkGenerator />
              </div>
            )}
            <div className="mt-6 mb-4 border-t border-white/[0.08] pt-5">
              <p className={adminType.cardTitle}>Templates</p>
              {isFetched && (
                <p className={cn("mt-0.5", adminType.helper)}>
                  {published} published · {templates.length - published} hidden
                </p>
              )}
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {running.map((q) => (
                <QueuedGenerationTile key={q.id} queue={q} />
              ))}
              {templates.map((t, i) => (
                <div key={t.id} className="group/card flex flex-col gap-2">
                  <div
                    className={`group relative aspect-video cursor-pointer overflow-hidden rounded-xl border bg-black ${
                      t.isPublished
                        ? "border-white/10"
                        : "border-dashed border-amber-400/40 opacity-60"
                    }`}
                    onClick={() => setPreview(t)}
                  >
                    <TemplateMedia template={t} />
                    {!t.isPublished && (
                      <span className="absolute bottom-2 left-2 rounded-full bg-amber-500/90 px-2 py-0.5 text-[11px] font-semibold text-black">
                        Hidden
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1 opacity-0 transition-opacity group-focus-within/card:opacity-100 group-hover/card:opacity-100">
                    <button
                      type="button"
                      title="Move earlier"
                      disabled={i === 0}
                      onClick={() => moveTemplate(i, -1)}
                      className="rounded-md p-1.5 text-white/60 hover:bg-white/10 disabled:opacity-30"
                    >
                      <ArrowUp className="size-4" />
                    </button>
                    <button
                      type="button"
                      title="Move later"
                      disabled={i === templates.length - 1}
                      onClick={() => moveTemplate(i, 1)}
                      className="rounded-md p-1.5 text-white/60 hover:bg-white/10 disabled:opacity-30"
                    >
                      <ArrowDown className="size-4" />
                    </button>
                    <button
                      type="button"
                      title={
                        t.isPublished ? "Hide from Explore" : "Show in Explore"
                      }
                      onClick={() => togglePublished(t)}
                      className="rounded-md p-1.5 text-white/60 hover:bg-white/10"
                    >
                      {t.isPublished ? (
                        <Eye className="size-4" />
                      ) : (
                        <EyeOff className="size-4" />
                      )}
                    </button>
                    <button
                      type="button"
                      title="Edit media"
                      onClick={() => setEditing(t)}
                      className="rounded-md p-1.5 text-white/60 hover:bg-white/10"
                    >
                      <Pencil className="size-4" />
                    </button>
                    <span className="ml-auto text-[11px] text-[#9a9aa8]">
                      {t.videos.length} video{t.videos.length === 1 ? "" : "s"}{" "}
                      · {t.images.length} image
                      {t.images.length === 1 ? "" : "s"}
                    </span>
                    <button
                      type="button"
                      title="Delete template"
                      onClick={() => setToDelete(t)}
                      className="rounded-md p-1.5 text-red-400 hover:bg-white/10"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
            {isFetched && !templates.length && !running.length && (
              <p className={adminType.helper}>
                No templates for this model yet.
              </p>
            )}
            {hasNextPage && (
              <button
                type="button"
                onClick={() => fetchNextPage()}
                disabled={isFetchingNextPage}
                className="mx-auto mt-4 flex h-10 items-center rounded-xl border border-white/10 px-4 text-[14px] font-semibold text-[#f4f4f6] hover:bg-white/[0.06]"
              >
                {isFetchingNextPage ? "Loading…" : "Show more"}
              </button>
            )}
          </Panel>
        </div>
      </div>

      <TemplatePreviewDialog
        template={preview}
        onClose={() => setPreview(null)}
      />
      {editing && (
        <TemplateEditDialog
          template={editing}
          onClose={() => setEditing(null)}
          onSaved={() => refresh()}
        />
      )}

      <AlertDialog
        open={!!toDelete}
        onOpenChange={(o) => !o && setToDelete(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this template?</AlertDialogTitle>
            <AlertDialogDescription>
              Users won&apos;t see it under Explore anymore.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-red-600 text-white hover:bg-red-700"
              onClick={() =>
                toDelete &&
                deleteTemplate.mutate(toDelete.id, {
                  onSuccess: () => setToDelete(null),
                })
              }
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminPage>
  );
}
