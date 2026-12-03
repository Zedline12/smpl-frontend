"use client";

import { ArrowDown, ArrowUp, Plus, RotateCcw, Trash2 } from "lucide-react";
import type { Template } from "@/features/templates/types";
import {
  STEP_KINDS,
  slotOptions,
  stepKey,
  suggestSteps,
  type RecreateStep,
  type RecreateStepField,
  type RecreateStepKind,
} from "@/features/templates/recreate-steps";

const field = "rounded-lg border border-white/10 bg-transparent px-2 py-1.5 text-xs";

/**
 * Admin: what the Recreate modal asks for on this template, in order. Starts from the
 * saved steps or the app's suggestion; "@Image 2" in the prompt is slot "Image 2".
 */
export function RecreateStepsEditor({
  template,
  steps,
  saved,
  onChange,
}: {
  template: Template;
  steps: RecreateStep[];
  /** False while the steps are the app's suggestion (nothing saved yet). */
  saved: boolean;
  onChange: (steps: RecreateStep[], saved: boolean) => void;
}) {
  const slots = slotOptions(template.model);
  const used = new Set(steps.map(stepKey));
  const set = (i: number, patch: Partial<RecreateStep>) => onChange(steps.map((s, j) => (j === i ? { ...s, ...patch } : s)), true);
  const move = (i: number, dir: -1 | 1) => {
    const next = [...steps];
    const j = i + dir;
    if (j < 0 || j >= next.length) return;
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next, true);
  };
  const free = slots.find((s) => !used.has(stepKey(s)));
  const duplicate = steps.length !== used.size;

  if (!slots.length)
    return <p className="text-xs text-[#9a9aa8]">This model takes no images, videos or songs: Recreate only asks for a style.</p>;

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium">Recreate steps</p>
          <p className="text-[11px] text-[#9a9aa8]">
            What users swap in, in order. {saved ? "Saved for this template." : "Suggested from the template (not saved yet)."}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onChange(suggestSteps(template), false)}
          className="flex items-center gap-1 rounded-lg border border-white/15 px-2.5 py-1 text-xs hover:bg-white/5"
        >
          <RotateCcw className="size-3.5" /> Use suggestion
        </button>
      </div>
      {steps.map((s, i) => (
        <div key={i} className="grid grid-cols-[1fr_1fr_auto] items-center gap-2 rounded-lg border border-white/10 p-2 sm:grid-cols-[8rem_7rem_1fr_1fr_auto_auto]">
          <select value={s.kind} onChange={(e) => set(i, { kind: e.target.value as RecreateStepKind })} className={field} aria-label="Kind">
            {STEP_KINDS.map((k) => (
              <option key={k.value} value={k.value}>
                {k.label}
              </option>
            ))}
          </select>
          <select
            value={stepKey(s)}
            onChange={(e) => {
              const [f, idx] = e.target.value.split(":");
              set(i, { field: f as RecreateStepField, index: Number(idx) });
            }}
            className={field}
            aria-label="Slot"
          >
            {slots.map((o) => (
              <option key={stepKey(o)} value={stepKey(o)}>
                {o.label}
              </option>
            ))}
          </select>
          <input value={s.label ?? ""} maxLength={60} placeholder="Title (e.g. Your hoodie)" onChange={(e) => set(i, { label: e.target.value })} className={`${field} col-span-2 sm:col-span-1`} />
          <input value={s.hint ?? ""} maxLength={140} placeholder="Hint (optional)" onChange={(e) => set(i, { hint: e.target.value })} className={`${field} col-span-2 sm:col-span-1`} />
          <label className="flex items-center gap-1.5 text-xs text-[#c9c9d4]">
            <input type="checkbox" checked={s.required} onChange={(e) => set(i, { required: e.target.checked })} />
            Required
          </label>
          <div className="flex">
            <button type="button" title="Move up" disabled={i === 0} onClick={() => move(i, -1)} className="rounded p-1 text-white/60 hover:bg-white/10 disabled:opacity-30">
              <ArrowUp className="size-3.5" />
            </button>
            <button type="button" title="Move down" disabled={i === steps.length - 1} onClick={() => move(i, 1)} className="rounded p-1 text-white/60 hover:bg-white/10 disabled:opacity-30">
              <ArrowDown className="size-3.5" />
            </button>
            <button type="button" title="Remove" onClick={() => onChange(steps.filter((_, j) => j !== i), true)} className="rounded p-1 text-red-400 hover:bg-white/10">
              <Trash2 className="size-3.5" />
            </button>
          </div>
        </div>
      ))}
      {duplicate && <p className="text-xs text-red-400">Two steps fill the same slot.</p>}
      <button
        type="button"
        disabled={!free || steps.length >= 10}
        onClick={() => free && onChange([...steps, { kind: "product", field: free.field, index: free.index, required: true }], true)}
        className="flex w-fit items-center gap-1 rounded-lg border border-white/15 px-2.5 py-1.5 text-xs hover:bg-white/5 disabled:opacity-40"
      >
        <Plus className="size-3.5" /> Add step
      </button>
    </div>
  );
}

/** The steps to send: trimmed, or null to go back to the suggestion. */
export function stepsToSave(steps: RecreateStep[], saved: boolean): RecreateStep[] | null {
  if (!saved) return null;
  return steps.map((s) => ({ ...s, label: s.label?.trim() || null, hint: s.hint?.trim() || null }));
}
