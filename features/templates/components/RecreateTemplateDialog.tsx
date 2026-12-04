"use client";
import { offeringRecreateSteps, useCatalog } from "@/features/catalog/catalog";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, Circle, Loader2, SlidersHorizontal, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { useAuth } from "@/providers/AuthProvider";
import { useAuthStore } from "@/stores/useAuthStore";
import { useAiGenerationControlStore } from "@/stores/useAiGenerationControlStore";
import { useDefaultProject } from "@/features/projects/hooks/use-default-project";
import { useGenerateMutation } from "@/features/generation/hooks/generation";
import { fetchGenerationCost } from "@/features/generation/api/generation";
import { ModelsValidatorSchemaMap, type AllModelsInput } from "@/features/generation/types/generation";
import { AiModelsEnum, AUDIO_MODELS, IMAGE_MODELS, normalizeModelId } from "@/features/generation/enums/models.enum";
import { findFieldIssue, findMediaIssue } from "@/features/generation/media-check";
import { openFixFromError, useMediaFix, type ReplaceMedia } from "@/features/generation/media-fix-store";
import { offeringName } from "@/features/catalog/catalog";
import { useRecreateMedia, composerRoute } from "@/features/media/hooks/useMediaActions";
import type { MediaType } from "@/features/media/types/media";
import { useStylesQuery } from "@/features/styles/api";
import { STYLE_MODEL_IDS } from "@/features/styles/styles";
import type { Template } from "../types";
import { templateAsMedia } from "../recreate";
import { TemplateMedia } from "./TemplateMedia";
import { RecreateMediaPicker } from "./RecreateMediaPicker";
import {
  FIELD_MEDIA,
  applySteps,
  blankLabel,
  promptBlanks,
  stepKey,
  stepsFor,
  templateMediaAt,
  type RecreateStep,
} from "../recreate-steps";

type Page =
  | { id: "reference"; title: string }
  | { id: string; title: string; step: RecreateStep }
  | { id: "details"; title: string }
  | { id: "style"; title: string }
  | { id: "generate"; title: string };

const KIND_TITLE: Record<RecreateStep["kind"], string> = {
  song: "Song",
  character: "Character",
  product: "Product",
  video: "Reference video",
  image: "Image",
};
const KIND_SUBTITLE: Record<RecreateStep["kind"], string> = {
  song: "Your song, used in place of the template's",
  character: "The person or character who appears, in place of the template's",
  product: "Your product, shown in place of the template's",
  video: "The video to follow, in place of the template's",
  image: "Your picture, in place of the template's",
};

/** What a model's generation is (image, video or audio). */
function mediaTypeOf(template: Template): MediaType {
  const fromGeneration = template.generation?.type;
  if (fromGeneration === "image" || fromGeneration === "video" || fromGeneration === "audio") return fromGeneration as MediaType;
  const id = normalizeModelId(template.model);
  if (IMAGE_MODELS.some((m) => m.id === id)) return "image" as MediaType;
  if (AUDIO_MODELS.some((m) => m.id === id)) return "audio" as MediaType;
  return template.mediaType as MediaType;
}

/**
 * Recreate a template with your own media, one step at a time: the template, then each
 * song / character / product / video it uses, the prompt's blanks, a style, and Generate.
 */
export function RecreateTemplateDialog({ template, onClose }: { template: Template | null; onClose: () => void }) {
  if (!template) return null;
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        className="flex max-h-[92vh] w-[calc(100%-1.5rem)] max-w-4xl flex-col gap-0 overflow-hidden rounded-2xl border border-white/10 bg-[#161616] p-0 sm:max-w-4xl"
      >
        <DialogTitle className="sr-only">Recreate template</DialogTitle>
        <DialogDescription className="sr-only">Swap the template&apos;s media for your own, step by step, then generate.</DialogDescription>
        <Wizard key={template.id} template={template} onClose={onClose} />
      </DialogContent>
    </Dialog>
  );
}

function Wizard({ template, onClose }: { template: Template; onClose: () => void }) {
  const router = useRouter();
  const user = useAuth()?.user;
  const model = normalizeModelId(template.model) as AiModelsEnum;
  const { version: catalogVersion } = useCatalog();
  const steps = useMemo(
    () => stepsFor(template, offeringRecreateSteps(model)),
    // catalogVersion: the model's steps arrive with the catalog.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [template, model, catalogVersion],
  );
  const blanks = useMemo(() => promptBlanks(template.input?.prompt), [template]);
  const hasStyle = STYLE_MODEL_IDS.has(model);
  const { data: styles = [] } = useStylesQuery();
  const { projectId, setRecreatedFrom } = useAiGenerationControlStore();
  useDefaultProject(!!user);
  const generation = useGenerateMutation();
  const recreateInEditor = useRecreateMedia();

  const [at, setAt] = useState(0);
  const [picks, setPicks] = useState<Record<string, string>>({});
  const [details, setDetails] = useState<Record<string, string>>({});
  const [styleId, setStyleId] = useState<string | null>(typeof template.input?.styleId === "string" ? template.input.styleId : null);
  const [checking, setChecking] = useState(false);

  const pages: Page[] = [
    { id: "reference", title: "Reference" },
    ...steps.map((s) => ({ id: stepKey(s), title: s.label || KIND_TITLE[s.kind], step: s })),
    ...(blanks.length ? [{ id: "details", title: "Details" } as Page] : []),
    ...(hasStyle ? [{ id: "style", title: "Style" } as Page] : []),
    { id: "generate", title: "Generate" },
  ];
  const page = pages[at];
  const input = applySteps(template, steps, picks, { styleId: hasStyle ? styleId : null, blanks: details });

  const stepDone = (p: Page) => {
    if ("step" in p) return !!picks[p.id] || (!p.step.required && !!templateMediaAt(template, p.step));
    if (p.id === "details") return blanks.every((b) => details[b]?.trim());
    return true;
  };
  const canContinue = stepDone(page);
  const isLast = at === pages.length - 1;

  const cost = useQuery({
    queryKey: ["recreate-cost", model, JSON.stringify(input)],
    queryFn: () => fetchGenerationCost({ model, input } as never),
    enabled: page.id === "generate",
    retry: false,
  });

  /** Swaps a picked file for its fix (another file, or its upscale). */
  const replacePick: ReplaceMedia = (prev, next) => {
    setPicks((p) => {
      const key = Object.keys(p).find((k) => p[k] === prev);
      return key ? { ...p, [key]: next } : p;
    });
    return true;
  };

  /** A file the model can't take (media-limits.ts) opens the fix popup: upscale it or choose another. */
  const pick = async (s: RecreateStep, url: string) => {
    setPicks((p) => ({ ...p, [stepKey(s)]: url }));
    setChecking(true);
    const issue = await findFieldIssue(model, s.field, [url]).catch(() => null);
    setChecking(false);
    if (issue) useMediaFix.getState().setIssue({ ...issue, replace: replacePick });
  };

  const submit = async () => {
    if (!user) {
      useAuthStore.getState().openLoginModal("sign-up");
      return;
    }
    const validator = ModelsValidatorSchemaMap[model as keyof typeof ModelsValidatorSchemaMap];
    const valid = validator?.safeParse(input);
    if (valid && !valid.success) {
      toast.error(valid.error.issues[0]?.message ?? "Something is missing in this recreate");
      return;
    }
    if (!projectId) {
      toast.error("Your workspace is still loading. Try again in a moment.");
      return;
    }
    const issue = await findMediaIssue(model, input).catch(() => null);
    if (issue) {
      useMediaFix.getState().setIssue({ ...issue, replace: replacePick });
      return;
    }
    // Counted as a recreate of this template.
    setRecreatedFrom({ kind: "template", id: template.id, model });
    try {
      await generation.mutateAsync({ model, projectId, mediaType: mediaTypeOf(template), input: input as unknown as AllModelsInput });
    } catch (e) {
      // The toast (or the out-of-credits popup) already says why; a file the backend
      // refused also opens the fix popup.
      void openFixFromError(model, e, replacePick);
      return;
    }
    toast.success("Generating. Your result will appear here.");
    onClose();
    router.push(composerRoute(model));
  };

  const openInEditor = () => {
    recreateInEditor({ ...templateAsMedia(template), input } as never);
    onClose();
  };

  return (
    <>
      <header className="flex items-center justify-between gap-3 border-b border-white/[0.06] py-4 pr-14 pl-5">
        <div className="min-w-0">
          <p className="truncate text-[18px] font-semibold text-white">Recreate template</p>
          <p className="truncate text-[12px] text-white/45">{offeringName(model)}</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={openInEditor}
            className="hidden items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] font-medium text-white/70 hover:bg-white/5 hover:text-white sm:flex"
          >
            <SlidersHorizontal className="size-3.5" /> Open in editor
          </button>
        </div>
      </header>

      {/* Phones: progress instead of the step list. */}
      <div className="px-5 pt-3 sm:hidden">
        <p className="text-[12px] text-white/50">
          Step {at + 1} of {pages.length} · {page.title}
        </p>
        <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/10">
          <div className="h-full rounded-full bg-[#d4fc0e] transition-all" style={{ width: `${((at + 1) / pages.length) * 100}%` }} />
        </div>
      </div>

      <div className="flex min-h-0 flex-1">
        <nav className="hidden w-56 shrink-0 flex-col gap-1 border-r border-white/[0.06] p-3 sm:flex">
          {pages.map((p, i) => {
            const reachable = pages.slice(0, i).every(stepDone);
            const done = i < at && stepDone(p);
            return (
              <button
                key={p.id}
                type="button"
                disabled={!reachable}
                onClick={() => setAt(i)}
                className={cn(
                  "flex items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[14px] font-medium transition-colors",
                  i === at ? "bg-white/[0.08] text-white" : reachable ? "text-white/70 hover:bg-white/[0.04]" : "text-white/35",
                )}
              >
                {done ? <CheckCircle2 className="size-4 shrink-0 text-[#d4fc0e]" /> : <Circle className="size-4 shrink-0" />}
                <span className="truncate">{p.title}</span>
              </button>
            );
          })}
        </nav>

        <section className="min-w-0 flex-1 overflow-y-auto p-5">
          {page.id === "reference" && (
            <div className="flex flex-col gap-4">
              <Heading title="The template" subtitle="Here's what you're recreating. Next, swap in your own media." />
              <div className="relative mx-auto aspect-video w-full max-w-xl overflow-hidden rounded-xl bg-black">
                <TemplateMedia template={template} />
              </div>
              {steps.length > 0 && (
                <p className="text-[13px] text-white/60">
                  You&apos;ll need: {steps.map((s) => (s.label || KIND_TITLE[s.kind]).toLowerCase()).join(", ")}.
                </p>
              )}
            </div>
          )}

          {"step" in page && (
            <div className="flex flex-col gap-4">
              <Heading title={page.step.label || `Choose a ${KIND_TITLE[page.step.kind].toLowerCase()}`} subtitle={page.step.hint || KIND_SUBTITLE[page.step.kind]} />
              {!page.step.required && templateMediaAt(template, page.step) && !picks[page.id] && (
                <p className="rounded-lg bg-white/[0.04] px-3 py-2 text-[12px] text-white/55">Optional: skip it to keep the template&apos;s.</p>
              )}
              {checking && <p className="text-[12px] text-white/50">Checking the file…</p>}
              <RecreateMediaPicker
                media={FIELD_MEDIA[page.step.field]}
                value={picks[page.id] ?? null}
                characters={page.step.kind === "character"}
                onChange={(url) => void pick(page.step, url)}
              />
            </div>
          )}

          {page.id === "details" && (
            <div className="flex flex-col gap-4">
              <Heading title="Details" subtitle="Fill in the blanks of the template's prompt." />
              {blanks.map((b) => (
                <label key={b} className="flex flex-col gap-1.5">
                  <span className="text-[13px] font-medium text-white/80">{blankLabel(b)}</span>
                  <input
                    value={details[b] ?? ""}
                    onChange={(e) => setDetails((d) => ({ ...d, [b]: e.target.value }))}
                    maxLength={300}
                    className="rounded-lg border border-white/10 bg-white/[0.04] px-3 py-2 text-[14px] text-white"
                  />
                </label>
              ))}
            </div>
          )}

          {page.id === "style" && (
            <div className="flex flex-col gap-4">
              <Heading title="Style" subtitle="Optional: a look to apply on top of the template." />
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <StyleTile label="No style" selected={!styleId} onClick={() => setStyleId(null)} />
                {styles.map((s) => (
                  <StyleTile key={s.id} label={s.name} image={s.imageUrl} video={s.videoUrl} selected={styleId === s.id} onClick={() => setStyleId(s.id)} />
                ))}
              </div>
            </div>
          )}

          {page.id === "generate" && (
            <div className="flex flex-col gap-4">
              <Heading title="Ready to generate" subtitle="Check your picks, then generate." />
              <ul className="flex flex-col divide-y divide-white/[0.06] rounded-xl border border-white/10">
                {steps.map((s) => {
                  const url = picks[stepKey(s)];
                  return (
                    <li key={stepKey(s)} className="flex items-center justify-between gap-3 px-4 py-3 text-[13px]">
                      <span className="text-white/70">{s.label || KIND_TITLE[s.kind]}</span>
                      <span className="flex items-center gap-2 text-white">
                        {url && FIELD_MEDIA[s.field] === "image" && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={url} alt="" className="size-8 rounded object-cover" />
                        )}
                        {url ? "Yours" : "The template's"}
                      </span>
                    </li>
                  );
                })}
                {hasStyle && (
                  <li className="flex justify-between px-4 py-3 text-[13px]">
                    <span className="text-white/70">Style</span>
                    <span className="text-white">{styles.find((s) => s.id === styleId)?.name ?? "No style"}</span>
                  </li>
                )}
                <li className="flex justify-between px-4 py-3 text-[13px]">
                  <span className="text-white/70">Cost</span>
                  <span className="font-semibold text-white">
                    {cost.isLoading ? "…" : cost.error ? "Not available" : `${(cost.data as { creditsCost?: number } | undefined)?.creditsCost ?? "?"} credits`}
                  </span>
                </li>
              </ul>
              {cost.error && <p className="text-[12px] text-red-300">{(cost.error as Error).message}</p>}
            </div>
          )}
        </section>
      </div>

      <footer className="flex items-center justify-between gap-3 border-t border-white/[0.06] px-5 py-4">
        <button type="button" onClick={openInEditor} className="text-[13px] font-medium text-white/60 hover:text-white sm:hidden">
          Open in editor
        </button>
        <div className="ml-auto flex gap-2">
          {at > 0 && (
            <button type="button" onClick={() => setAt(at - 1)} className="rounded-xl border border-white/10 px-5 py-2.5 text-[14px] font-semibold text-white hover:bg-white/5">
              Back
            </button>
          )}
          {!isLast ? (
            <button
              type="button"
              disabled={!canContinue || checking}
              onClick={() => setAt(at + 1)}
              className="rounded-xl bg-[#d4fc0e] px-5 py-2.5 text-[14px] font-semibold text-black disabled:opacity-40"
            >
              {"step" in page && !picks[page.id] && canContinue ? "Keep the template's" : "Continue"}
            </button>
          ) : (
            <button
              type="button"
              disabled={generation.isPending || !!cost.error}
              onClick={() => void submit()}
              className="flex items-center gap-2 rounded-xl px-5 py-2.5 text-[14px] font-semibold text-white disabled:opacity-50"
              style={{ background: "var(--gradient-create)" }}
            >
              {generation.isPending ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
              Generate
            </button>
          )}
        </div>
      </footer>
    </>
  );
}

function Heading({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div>
      <p className="text-[20px] font-semibold text-white">{title}</p>
      <p className="mt-0.5 text-[13px] text-white/50">{subtitle}</p>
    </div>
  );
}

function StyleTile({ label, image, video, selected, onClick }: { label: string; image?: string; video?: string; selected: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "relative aspect-[4/3] overflow-hidden rounded-xl border bg-white/[0.04] text-left",
        selected ? "border-white ring-2 ring-white/60" : "border-white/10 hover:border-white/30",
      )}
    >
      {video ? (
        <video src={video} muted loop autoPlay playsInline className="h-full w-full object-cover" />
      ) : image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={image} alt="" className="h-full w-full object-cover" />
      ) : null}
      <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent px-3 pt-6 pb-2 text-[13px] font-semibold text-white">{label}</span>
    </button>
  );
}
