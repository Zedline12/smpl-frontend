"use client";

import type { ReactNode } from "react";
import { AudioLines, Film, Image as ImageIcon, Type } from "lucide-react";
import { cn } from "@/lib/utils";
import { cardClass } from "@/features/admin/components/data-viz/palette";
import { type as t } from "@/features/admin/components/type";
import { DEFAULT_THUMBNAILS, type Thumbnail } from "@/features/catalog/catalog";
import { describeRule, inputRule, type ModelSpec } from "@/features/catalog/model-specs";

import { getModel } from "@/features/generation/enums/models.enum";

/** Shared buttons and fields, on the admin kit. */
export const btn = {
  primary:
    "flex h-9 items-center gap-1.5 rounded-xl bg-[#f4f4f6] px-3.5 text-[13px] font-semibold text-[#0b0b0e] hover:bg-white disabled:opacity-40",
  secondary:
    "flex h-9 items-center gap-1.5 rounded-xl border border-white/10 px-3.5 text-[13px] font-semibold text-[#f4f4f6] hover:bg-white/[0.06] disabled:opacity-40",
  ghost:
    "flex h-9 items-center gap-1.5 rounded-xl px-3 text-[13px] font-medium text-[#c9c9d4] hover:bg-white/[0.06] hover:text-[#f4f4f6] disabled:opacity-40",
  icon: "flex size-8 items-center justify-center rounded-lg text-[#9a9aa8] transition-colors hover:bg-white/[0.06] hover:text-[#f4f4f6] disabled:opacity-25",
};
export const field =
  "h-10 w-full rounded-xl border border-white/10 bg-white/[0.03] px-3 text-[14px] text-[#f4f4f6] placeholder:text-[#9a9aa8] focus:border-white/25 focus:outline-none";

export const KIND_ICON = { image: ImageIcon, video: Film, audio: AudioLines, text: Type } as const;

/** The card media: the admin's thumbnail, else the bundled default, else the model's icon. */
export function Thumb({
  id,
  thumbnail,
  name,
  className,
  children,
}: {
  id: string;
  thumbnail?: Thumbnail | null;
  /** For the monogram when there's no media and no icon. */
  name?: string;
  className?: string;
  children?: ReactNode;
}) {
  const shown = thumbnail ?? DEFAULT_THUMBNAILS[id] ?? null;
  const svg = getModel(id)?.svg;
  return (
    <div className={cn("relative overflow-hidden bg-white/[0.04]", className)}>
      {shown?.type === "video" ? (
        <video key={shown.url} src={shown.url} autoPlay muted loop playsInline className="absolute inset-0 h-full w-full object-cover" />
      ) : shown ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img loading="lazy" decoding="async" key={shown.url} src={shown.url} alt="" className="absolute inset-0 h-full w-full object-cover" />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center bg-[radial-gradient(120%_90%_at_50%_0%,rgba(107,65,255,0.35),rgba(234,75,255,0.12)_45%,transparent_75%)]">
          {svg ? (
            <span className="opacity-90 [&>svg]:size-9" aria-hidden>
              {svg}
            </span>
          ) : (
            <span className="text-[40px] leading-none font-bold text-[#f4f4f6]/85" aria-hidden>
              {(name ?? id).trim().charAt(0).toUpperCase()}
            </span>
          )}
        </div>
      )}
      {children}
    </div>
  );
}

/** Visible / Hidden as a dot chip; clickable when `onToggle` is given. `overlay`: dark, for on top of a picture. */
export function VisibilityPill({
  enabled,
  onToggle,
  busy,
  overlay,
}: {
  enabled: boolean;
  onToggle?: () => void;
  busy?: boolean;
  overlay?: boolean;
}) {
  const cls = cn(
    t.pill,
    "gap-1.5 pl-2",
    overlay ? "bg-[rgba(11,11,14,0.78)] backdrop-blur" : enabled ? "bg-emerald-500/15" : "bg-white/[0.08]",
    enabled ? "text-emerald-300" : "text-[#c9c9d4]",
    onToggle && "transition-opacity hover:opacity-80 disabled:opacity-50",
  );
  const body = (
    <>
      <span className={cn("size-[7px] rounded-full", enabled ? "bg-emerald-300" : "bg-[#9a9aa8]")} aria-hidden />
      {enabled ? "Visible" : "Hidden"}
    </>
  );
  return onToggle ? (
    <button type="button" className={cls} onClick={onToggle} disabled={busy} title={enabled ? "Shown to users: click to hide" : "Hidden: click to show"}>
      {body}
    </button>
  ) : (
    <span className={cls}>{body}</span>
  );
}

/** A dark chip for on top of a picture (media type, internal…). */
export const overlayChip =
  "inline-flex items-center gap-1 rounded-full bg-[rgba(11,11,14,0.78)] px-2.5 py-0.5 text-[11px] font-semibold text-[#f4f4f6] backdrop-blur";

/** Page sections on a detail page: underlined tabs (lists keep the kit's SegmentedTabs). */
export function UnderlineTabs<T extends string>({
  tabs,
  value,
  onChange,
}: {
  tabs: { id: T; label: ReactNode }[];
  value: T;
  onChange: (id: T) => void;
}) {
  return (
    <div role="tablist" className="flex gap-6 overflow-x-auto border-b border-white/[0.08]">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          role="tab"
          aria-selected={tab.id === value}
          onClick={() => onChange(tab.id)}
          className={cn(
            "-mb-px shrink-0 border-b-2 pb-3 text-[14px] whitespace-nowrap transition-colors",
            tab.id === value
              ? "border-[#f4f4f6] font-semibold text-[#f4f4f6]"
              : "border-transparent font-medium text-[#9a9aa8] hover:text-[#f4f4f6]",
          )}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}

function Chips({ items }: { items: readonly (string | number)[] }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {items.map((i) => (
        <span key={String(i)} className="rounded-lg border border-white/[0.08] bg-white/[0.03] px-2.5 py-0.5 text-[13px] font-medium text-[#f4f4f6] tabular-nums">
          {i}
        </span>
      ))}
    </div>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid gap-2 py-3 sm:grid-cols-[160px_minmax(0,1fr)] sm:items-start">
      <p className={cn("pt-0.5", t.label)}>{label}</p>
      <div className={t.body}>{children}</div>
    </div>
  );
}

/** Durations as a range when they're consecutive ("3–30 s"), else a list. */
function durationText(d: readonly number[]) {
  const sorted = [...d].sort((a, b) => a - b);
  const consecutive = sorted.every((v, i) => i === 0 || v - sorted[i - 1] === 1);
  return consecutive && sorted.length > 2 ? [`${sorted[0]}–${sorted[sorted.length - 1]} s`] : sorted.map((s) => `${s} s`);
}

/** What an offering takes (each file input, with its rules) and makes (its options). */
export function SpecView({ id, spec }: { id: string; spec: ModelSpec | null }) {
  if (!spec)
    return (
      <div className={cn(cardClass, "p-5")}>
        <p className={t.helper}>No input rules recorded for this one. It runs on text or on a studio&apos;s own flow.</p>
      </div>
    );
  const o = spec.outputs;
  const required = spec.inputs.filter((i) => i.required).length;
  const kinds = [...new Set(spec.inputs.map((i) => i.kind))];
  const glance = [
    {
      label: "Files",
      value: !spec.inputs.length ? "None" : required ? `${required} required` : `${spec.inputs.length} optional`,
      foot: spec.inputs.length ? kinds.map((k) => `${k}s`).join(" and ") : o.promptRequired ? "prompt only" : "—",
    },
    { label: "Output", value: <span className="capitalize">{o.media}</span>, foot: o.audio ? "with sound" : " " },
    {
      label: "Resolution",
      value: o.resolutions?.length ? (o.resolutions.length > 1 ? `${o.resolutions[0]}–${o.resolutions[o.resolutions.length - 1]}` : o.resolutions[0]) : "—",
      foot: o.aspectRatios?.length ? `${o.aspectRatios.length} aspect ratio${o.aspectRatios.length === 1 ? "" : "s"}` : " ",
    },
    {
      label: "Length",
      value: o.durations?.length ? durationText(o.durations).join(", ") : o.durationNote ? "Follows input" : "—",
      foot: o.durations?.length ? "user picks" : " ",
    },
  ];
  return (
    <div className="flex flex-col gap-6">
      <section className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-white/[0.08] bg-white/[0.08] md:grid-cols-4">
        {glance.map((g) => (
          <div key={g.label} className="min-w-0 bg-[#131318] px-5 py-4">
            <p className={t.label}>{g.label}</p>
            <p className="mt-1.5 truncate text-[18px] font-semibold text-[#f4f4f6]">{g.value}</p>
            <p className={cn("mt-0.5 truncate", t.foot)}>{g.foot}</p>
          </div>
        ))}
      </section>
      <section className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between gap-3">
          <p className={t.sectionTitle}>Files it takes</p>
          <p className={t.foot}>Checked when picked and again before charging</p>
        </div>
        {spec.inputs.length === 0 ? (
          <div className={cn(cardClass, "p-5")}>
            <p className={t.helper}>{o.promptRequired ? "No files: a prompt only." : "No files."}</p>
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {spec.inputs.map((input) => {
              const Icon = KIND_ICON[input.kind];
              const facts = describeRule(inputRule(id, input), input.seconds);
              return (
                <div key={input.field} className={cn(cardClass, "flex flex-col gap-3.5 p-[18px]")}>
                  <div className="flex items-start gap-3">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-white/[0.06] text-[#c9c9d4]">
                      <Icon className="size-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className={cn("truncate", t.cardTitle, "text-[14px]")}>{input.label}</p>
                      <p className={t.foot}>
                        {input.max > 1 ? `Up to ${input.max} ${input.kind}s` : `1 ${input.kind}`}
                        {input.note && ` · ${input.note}`}
                        <span className="text-white/25"> · {input.field}</span>
                      </p>
                    </div>
                    <span
                      className={cn(
                        t.pill,
                        "shrink-0",
                        input.required ? "bg-amber-400/15 text-amber-200" : "bg-white/[0.06] text-[#9a9aa8]",
                      )}
                    >
                      {input.required ? "Required" : "Optional"}
                    </span>
                  </div>
                  {facts.length ? (
                    <dl className="flex flex-wrap gap-1.5">
                      {facts.map((f) => (
                        <div key={f.label} className="flex items-baseline gap-1.5 rounded-[10px] bg-white/[0.04] px-2.5 py-1.5 text-[12px]">
                          <dt className="font-semibold text-[#8a8a99]">{f.label}</dt>
                          <dd className="font-medium text-[#f4f4f6] tabular-nums">{f.value}</dd>
                        </div>
                      ))}
                    </dl>
                  ) : (
                    <p className={t.foot}>Any size the provider accepts.</p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <p className={t.sectionTitle}>What it makes</p>
        <div className={cn(cardClass, "divide-y divide-white/[0.05] px-5 py-1")}>
          <Row label="Output">
            <Chips items={[o.media.charAt(0).toUpperCase() + o.media.slice(1)]} />
          </Row>
          {o.resolutions?.length ? (
            <Row label="Resolutions">
              <Chips items={o.resolutions} />
            </Row>
          ) : null}
          {o.aspectRatios?.length ? (
            <Row label="Aspect ratios">
              <Chips items={o.aspectRatios} />
            </Row>
          ) : null}
          {o.durations?.length || o.durationNote ? (
            <Row label="Length">
              {o.durations?.length ? <Chips items={durationText(o.durations)} /> : null}
              {o.durationNote && <p className={cn(o.durations?.length && "mt-2")}>{o.durationNote}</p>}
            </Row>
          ) : null}
          {o.audio && (
            <Row label="Sound">
              <Chips items={[o.audio]} />
            </Row>
          )}
          {o.promptRequired !== undefined || o.maxPromptLength ? (
            <Row label="Prompt">
              <Chips
                items={[
                  o.promptRequired ? "Required" : "Optional",
                  ...(o.maxPromptLength ? [`up to ${o.maxPromptLength.toLocaleString("en-US")} characters`] : []),
                ]}
              />
            </Row>
          ) : null}
          {o.extras?.length ? (
            <Row label="Notes">
              <ul className="flex flex-col gap-1">
                {o.extras.map((e) => (
                  <li key={e}>{e}</li>
                ))}
              </ul>
            </Row>
          ) : null}
        </div>
      </section>
    </div>
  );
}
