"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { offeringRecreateSteps, useCatalogStore } from "@/features/catalog/catalog";
import type { Template } from "@/features/templates/types";
import { stepKey, suggestSteps, type RecreateStep } from "@/features/templates/recreate-steps";
import { RecreateStepsEditor, stepsToSave } from "./RecreateStepsEditor";

/**
 * Admin: the Recreate steps of one model or Smpl generator, saved once for all its
 * templates (on its catalog entry). Suggested from a sample template until saved.
 */
export function ModelStepsDialog({
  model,
  modelName,
  sample,
  onClose,
}: {
  model: string;
  modelName: string;
  /** One of the model's templates: the suggestion is built from it. */
  sample: Template;
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const savedSteps = offeringRecreateSteps(model);
  const [steps, setSteps] = useState<RecreateStep[]>(() => savedSteps ?? suggestSteps(sample));
  const [saved, setSaved] = useState(!!savedSteps);
  const [saving, setSaving] = useState(false);
  const clash = new Set(steps.map(stepKey)).size !== steps.length;

  const save = async () => {
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/catalog/offerings/${encodeURIComponent(model)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ recreateSteps: stepsToSave(steps, saved) }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) throw new Error(json?.error || json?.message || "Couldn't save the steps");
      // Put them in the store now; the catalog refetch confirms.
      const store = useCatalogStore.getState();
      if (store.byId.size)
        store.set({
          offerings: [...store.byId.values()].map((o) => (o.id === model ? { ...o, recreateSteps: stepsToSave(steps, saved) } : o)),
          studios: store.studios ?? [],
        });
      qc.invalidateQueries({ queryKey: ["catalog"] });
      toast.success(`Recreate steps saved for every ${modelName} template`);
      onClose();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && !saving && onClose()}>
      <DialogContent className="max-h-[90vh] w-[calc(100%-2rem)] max-w-3xl overflow-y-auto rounded-2xl border border-white/10 bg-[#131318] sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Recreate steps · {modelName}</DialogTitle>
          <DialogDescription>
            One set of steps for every {modelName} template. Recreate asks for these, in this order.
          </DialogDescription>
        </DialogHeader>
        <RecreateStepsEditor
          template={sample}
          steps={steps}
          saved={saved}
          onChange={(next, isSaved) => {
            setSteps(next);
            setSaved(isSaved);
          }}
        />
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} disabled={saving} className="h-10 rounded-xl border border-white/10 px-4 text-[14px] font-semibold">
            Cancel
          </button>
          <button
            type="button"
            onClick={save}
            disabled={saving || clash}
            className="h-10 rounded-xl bg-[#f4f4f6] px-4 text-[14px] font-semibold text-[#0b0b0e] disabled:opacity-50"
          >
            {saving ? "Saving…" : "Save for all templates"}
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
