"use client";
import { AiModelsEnum } from "@/features/generation/enums/models.enum";
import { useState, type ReactNode } from "react";
import { Check } from "lucide-react";
import { SingleMediaSlot } from "@/components/CreateSidebar";
import { SettingsSelect } from "@/components/SettingsSelect";
import { MediaManagerDialog } from "@/features/generation/components/prompt/MediaManagerDialog";
import { PromptTools } from "@/features/generation/components/prompt/PromptTools";
import {
  ArtistVideoClipInputConst,
  type ArtistVideoClipAspectRatio,
  type ArtistVideoClipResolution,
} from "@/features/generation/types/models/artist-video-clip.type";
import { cn } from "@/lib/utils";
import { type ClipCharacter, useClipScenes } from "../../api/clip-scenes";
import { useVideoClipBuilder } from "../../hooks/useVideoClipBuilder";
import { AudioWindowPicker } from "../AudioWindowPicker";
import { ArtistModeSwitch } from "./ArtistModeSwitch";
import { CLIP_TYPE_OPTIONS, ClipMoodPicker } from "./ClipInputs";
import { LyricsStylePanel } from "./LyricsStylePanel";
import { PlaceChooser } from "./PlaceChooser";
import { GenerateButton } from "./StudioCard";

const c = ArtistVideoClipInputConst;
const asOptions = (values: readonly string[]) => values.map((v) => ({ label: v, value: v }));

function Section({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-2 px-0.5">
        <span className="text-[10px] font-semibold tracking-widest text-muted-foreground uppercase">{title}</span>
        {hint && <span className="text-[11px] text-white/40">{hint}</span>}
      </div>
      {children}
    </div>
  );
}

/** The user's own image, or one of "our artists" (admin list). */
function CharacterPicker({
  value,
  characters,
  optional,
  onChange,
}: {
  value?: string;
  characters: ClipCharacter[];
  optional: boolean;
  onChange: (url: string | null) => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <SingleMediaSlot
        label={optional ? "Character (optional)" : "Character"}
        url={value}
        onOpenPicker={() => setOpen(true)}
        onClear={() => onChange(null)}
        description={characters.length ? "Upload an image, or choose one of our artists below" : undefined}
      />
      {characters.length > 0 && (
        <Section title="Our artists">
          <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Our artists">
            {characters.map((ch) => {
              const on = value === ch.imageUrl;
              return (
                <button
                  key={ch.id}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => onChange(on ? null : ch.imageUrl)}
                  className={cn(
                    "relative aspect-[3/4] overflow-hidden rounded-xl border transition-colors",
                    on ? "border-primary ring-1 ring-primary" : "border-white/10 hover:border-white/30",
                  )}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={ch.imageUrl} alt="" loading="lazy" decoding="async" className="absolute inset-0 size-full object-cover" />
                  <span className="absolute inset-x-0 bottom-0 truncate bg-gradient-to-t from-black/85 to-transparent px-2 pt-5 pb-1.5 text-left text-[11px] font-semibold text-white">
                    {ch.name}
                  </span>
                  {on && (
                    <span className="absolute top-1.5 right-1.5 flex size-5 items-center justify-center rounded-full bg-primary text-white">
                      <Check className="size-3" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </Section>
      )}
      <MediaManagerDialog
        open={open}
        onOpenChange={(o) => !o && setOpen(false)}
        selectedImage={value}
        onSelect={(urls: string[]) => {
          onChange(urls[0] ?? null);
          setOpen(false);
        }}
        maxSelections={1}
        mediaType="image"
        checkFor={{ model: AiModelsEnum.SMPL_ARTIST_VIDEO_CLIP, field: "images" }}
      />
    </>
  );
}

/** Make a video clip: the create sidebar (like /create/video) with the clip's inputs. */
export function VideoClipSidebar() {
  const clip = useVideoClipBuilder();
  const scenes = useClipScenes();
  const { state, set, type } = clip;
  const video = type === "video";
  /** Lyrics on a ready-made video: nothing is generated, so no prompt or mood. */
  const premade = !!clip.backgroundVideoId;

  const pickType = (next: typeof type) => {
    if (next === type) return;
    set("type", next);
    // Each type's usual place for the lines: over the scene, or under the character.
    set("lyricsPosition", next === "video" ? "bottom" : "center");
    set("backgroundDim", null);
  };

  return (
    <aside className="flex h-full flex-col overflow-hidden border-r border-border bg-white/[0.025] [--bg-card:var(--background-light)] [--bg-elevated:var(--background-lighter)] [--card:var(--background-light)] [&_button:not(:disabled)]:cursor-pointer">
      <div className="flex shrink-0 flex-col border-b border-border">
        <div className="p-3 pb-1">
          <ArtistModeSwitch compact />
        </div>
        <div className="flex w-full" role="tablist" aria-label="Clip type">
          {CLIP_TYPE_OPTIONS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={t.id === type}
              disabled={clip.pending}
              onClick={() => pickType(t.id)}
              className={cn(
                "flex-1 border-b-2 py-3 text-xs font-semibold transition-colors",
                t.id === type ? "border-white text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="custom-scrollbar flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain p-3 [&>*]:shrink-0">
        <Section title="Song" hint={`4–${clip.maxClipSeconds}s`}>
          <AudioWindowPicker
            compact
            value={clip.audio}
            onChange={clip.changeAudio}
            disabled={clip.pending}
            maxSeconds={clip.maxClipSeconds}
          />
        </Section>

        {video ? (
          <CharacterPicker
            value={state.images[0]}
            characters={scenes.characters}
            optional={!!state.prompt.trim()}
            onChange={(url) => set("images", url ? [url] : [])}
          />
        ) : (
          <Section title="The place">
            <PlaceChooser clip={clip} scenes={scenes} />
          </Section>
        )}

        {!premade && (
          <Section title="Prompt" hint="Optional">
            <div className="relative">
              <textarea
                value={state.prompt}
                onChange={(e) => set("prompt", e.target.value)}
                maxLength={c.maxPromptLength}
                rows={4}
                aria-label="Your prompt (optional)"
                placeholder={
                  video
                    ? "Leave it empty and your character vibes to the song's mood"
                    : "e.g. neon signs, empty road, warm lights"
                }
                className="w-full resize-none rounded-[10px] border px-4 pt-3 pb-12 text-sm leading-normal transition-colors focus:border-primary/50 focus:outline-none"
                style={{ backgroundColor: "var(--bg-card)", color: "var(--fg-1)" }}
              />
              <PromptTools className="absolute bottom-2 left-2" tooltipAlign="left" />
            </div>
          </Section>
        )}

        {/* A Video clip's own prompt replaces the mood's fixed one. */}
        {!premade && !(video && state.prompt.trim()) && (
          <Section title="Mood" hint={clip.pickedFromSong ? "From your song" : undefined}>
            <ClipMoodPicker compact hideLabel value={clip.picks.mood} onChange={(mood) => set("mood", mood)} disabled={clip.pending} />
          </Section>
        )}

        {video && (
          <Section title="Settings">
            <div className="grid grid-cols-2 gap-2">
              <SettingsSelect
                label="Resolution"
                value={clip.resolution}
                options={asOptions(c.resolutions)}
                onChange={(v) => set("resolution", v as ArtistVideoClipResolution)}
              />
              <SettingsSelect
                label="Aspect Ratio"
                value={clip.aspectRatio}
                options={asOptions(c.aspectRatios)}
                onChange={(v) => set("aspectRatio", v as ArtistVideoClipAspectRatio)}
              />
            </div>
          </Section>
        )}

        <LyricsStylePanel clip={clip} />
      </div>

      <div className="shrink-0 border-t border-border p-3">
        <GenerateButton
          label={clip.label}
          credits={clip.creditsCost}
          onClick={() => void clip.generate()}
          disabled={!clip.canGenerate}
          hint={clip.costError ?? clip.missing}
          needsProject={!!clip.user && !clip.templateMode}
        />
      </div>
    </aside>
  );
}
