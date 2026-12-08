"use client";

import { useState } from "react";
import { Eye, Loader2, Plus } from "lucide-react";
import { toast } from "sonner";
import { Panel } from "@/features/admin/components/kit";
import { type as t } from "@/features/admin/components/type";
import {
  Field,
  ItemControls,
  MediaField,
  Segmented,
  TextArea,
  TextInput,
  moveItem,
} from "@/features/admin/appearance/components/home-sections/fields";
import {
  UPGRADE_CURRENCIES,
  UPGRADE_LIMITS as L,
  blankSlide,
  type UpgradeInput,
  type UpgradeSlide,
} from "./types";
import { UpgradeSlideshow } from "./UpgradeSlideshow";

interface Props {
  initial: UpgradeInput;
  saving: boolean;
  onSave: (draft: UpgradeInput) => void;
  onCancel: () => void;
}

/** Bullets are edited one per line; empty lines are dropped on save. */
const bulletsToText = (b: string[]) => b.join("\n");
const textToBullets = (s: string) => s.split("\n");

function problems(d: UpgradeInput): string[] {
  const out: string[] = [];
  if (!d.name.trim()) out.push("Give the upgrade a name.");
  if (!Number.isFinite(d.price) || d.price < 0) out.push("The price must be 0 or more.");
  if (d.price > L.maxPrice) out.push(`The price can be at most ${L.maxPrice.toLocaleString()}.`);
  d.slides.forEach((s, i) => {
    if (!(s.title ?? "").trim()) out.push(`Slide ${i + 1} needs a title.`);
    const bullets = (s.bullets ?? []).map((b) => b.trim()).filter(Boolean);
    if (bullets.length > L.maxBullets) out.push(`Slide ${i + 1} has more than ${L.maxBullets} points.`);
    if (bullets.some((b) => b.length > L.maxBulletLength))
      out.push(`A point on slide ${i + 1} is longer than ${L.maxBulletLength} characters.`);
  });
  return out;
}

/** Create or edit an upgrade: name, price, summary and its slides. */
export function UpgradeEditor({ initial, saving, onSave, onCancel }: Props) {
  const [draft, setDraft] = useState<UpgradeInput>(() => ({
    ...initial,
    slides: initial.slides.map((s) => ({ ...blankSlide(), ...s, bullets: s.bullets ?? [] })),
  }));
  const [priceText, setPriceText] = useState(String(initial.price));
  const [preview, setPreview] = useState<number | null>(null);

  const set = <K extends keyof UpgradeInput>(key: K, value: UpgradeInput[K]) => setDraft((d) => ({ ...d, [key]: value }));
  const setSlide = (i: number, patch: Partial<UpgradeSlide>) =>
    set(
      "slides",
      draft.slides.map((s, j) => (j === i ? { ...s, ...patch } : s)),
    );

  const clean = (): UpgradeInput => ({
    ...draft,
    name: draft.name.trim(),
    summary: draft.summary.trim(),
    slides: draft.slides.map((s) => ({
      title: (s.title ?? "").trim(),
      body: (s.body ?? "").trim(),
      bullets: (s.bullets ?? []).map((b) => b.trim()).filter(Boolean),
      imageUrl: (s.imageUrl ?? "").trim(),
    })),
  });

  const save = () => {
    const issues = problems(draft);
    if (issues.length) {
      toast.error(issues[0]);
      return;
    }
    onSave(clean());
  };

  return (
    <div className="flex flex-col gap-5">
      <Panel title="Details">
        <div className="grid gap-4 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_auto]">
          <Field label="Name">
            <TextInput
              value={draft.name}
              onChange={(v) => set("name", v)}
              maxLength={L.maxNameLength}
              placeholder="e.g. Visitors & Conversions Analytics"
            />
          </Field>
          <Field label="Price">
            <input
              inputMode="decimal"
              value={priceText}
              onChange={(e) => {
                const v = e.target.value.replace(/[^\d.]/g, "");
                setPriceText(v);
                set("price", v === "" ? NaN : Number(v));
              }}
              className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white tabular-nums placeholder:text-[#9a9aa8] focus:border-blue-500/50 focus:outline-none"
              placeholder="200"
            />
          </Field>
          <Field label="Currency">
            <Segmented
              value={draft.currency}
              options={UPGRADE_CURRENCIES}
              onChange={(v) => set("currency", v)}
              label={(v) => v}
            />
          </Field>
        </div>
        <div className="mt-4">
          <Field label="Summary" hint="One or two sentences shown on the upgrade's card.">
            <TextArea
              value={draft.summary}
              onChange={(v) => set("summary", v)}
              maxLength={L.maxSummaryLength}
              rows={3}
            />
          </Field>
        </div>
      </Panel>

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className={t.sectionTitle}>Slides</h2>
          <p className={t.helper}>
            {draft.slides.length} of {L.maxSlides}. A slide with a picture shows the text above it; without one, the
            points show as cards.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setPreview(0)}
          disabled={!draft.slides.length}
          className="flex h-9 items-center gap-2 rounded-lg border border-white/10 px-3 text-sm font-medium text-white/80 transition-colors hover:bg-white/5 hover:text-white disabled:opacity-40"
        >
          <Eye className="size-4" /> Preview slides
        </button>
      </div>

      {draft.slides.map((s, i) => (
        <Panel
          key={i}
          title={`Slide ${i + 1}`}
          action={
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPreview(i)}
                className="rounded-md px-2 py-1 text-[11px] font-medium text-white/60 hover:bg-white/5 hover:text-white"
              >
                Preview
              </button>
              <ItemControls
                index={i}
                count={draft.slides.length}
                onMove={(dir) => set("slides", moveItem(draft.slides, i, dir))}
                onRemove={() => set("slides", draft.slides.filter((_, j) => j !== i))}
              />
            </div>
          }
        >
          <div className="grid gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
            <div className="flex flex-col gap-4">
              <Field label="Title">
                <TextInput
                  value={s.title}
                  onChange={(v) => setSlide(i, { title: v })}
                  maxLength={L.maxSlideTitleLength}
                />
              </Field>
              <Field label="Text">
                <TextArea
                  value={s.body}
                  onChange={(v) => setSlide(i, { body: v })}
                  maxLength={L.maxSlideBodyLength}
                  rows={3}
                />
              </Field>
              <Field label="Points" hint={`One per line, up to ${L.maxBullets}.`}>
                <TextArea
                  value={bulletsToText(s.bullets)}
                  onChange={(v) => setSlide(i, { bullets: textToBullets(v) })}
                  rows={4}
                />
              </Field>
            </div>
            <Field label="Picture" hint="Optional. Upload or pick from the media library.">
              <MediaField
                url={s.imageUrl}
                kind="image"
                kinds={["image"]}
                onChange={(url) => setSlide(i, { imageUrl: url })}
              />
            </Field>
          </div>
        </Panel>
      ))}

      <button
        type="button"
        onClick={() => set("slides", [...draft.slides, blankSlide()])}
        disabled={draft.slides.length >= L.maxSlides}
        className="flex h-11 items-center justify-center gap-2 rounded-xl border border-dashed border-white/15 text-sm font-medium text-white/70 transition-colors hover:bg-white/[0.03] hover:text-white disabled:opacity-40"
      >
        <Plus className="size-4" /> Add slide
      </button>

      <div className="sticky bottom-0 z-10 -mx-1 flex justify-end gap-2 border-t border-white/[0.06] bg-[#0b0b0f]/90 px-1 py-3 backdrop-blur">
        <button
          type="button"
          onClick={onCancel}
          className="h-10 rounded-lg px-4 text-sm font-medium text-white/70 hover:bg-white/5 hover:text-white"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={save}
          disabled={saving}
          className="bg-primary hover:bg-primary/90 flex h-10 items-center gap-2 rounded-lg px-5 text-sm font-semibold text-white disabled:opacity-60"
        >
          {saving && <Loader2 className="size-4 animate-spin" />} Save
        </button>
      </div>

      {preview !== null && (
        <UpgradeSlideshow
          name={draft.name || "Untitled upgrade"}
          price={Number.isFinite(draft.price) ? draft.price : 0}
          currency={draft.currency}
          slides={clean().slides}
          startAt={preview}
          onClose={() => setPreview(null)}
        />
      )}
    </div>
  );
}
