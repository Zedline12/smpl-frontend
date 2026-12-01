"use client";
import { useEffect } from "react";
import { useAiGenerationControlStore } from "@/stores/useAiGenerationControlStore";
import { GenerationTypeEnum } from "@/features/generation/types/generation";
import { ArtistStudioPanel } from "@/features/artist/components/studio/ArtistStudioPanel";
import { ArtistLibrary } from "@/features/artist/components/studio/ArtistLibrary";
import { VideoClipSidebar } from "@/features/artist/components/studio/VideoClipSidebar";
import { ClipLibrary } from "@/features/artist/components/studio/ClipLibrary";
import { PlayerBar } from "@/features/artist/components/studio/PlayerBar";
import { SpectrumBackdrop } from "@/features/artist/components/studio/SpectrumBackdrop";
import {
  useArtistMode,
  useArtistSection,
} from "@/features/artist/components/studio/ArtistModeSwitch";
import {
  ArtistSectionTabs,
  ArtistSidebar,
} from "@/features/artist/components/studio/ArtistSidebar";
import { ArtistHero } from "@/features/artist/components/studio/ArtistHero";
import { SONG_MODEL } from "@/features/artist/hooks/useSongBuilder";
import { CLIP_MODEL } from "@/features/artist/hooks/useVideoClipBuilder";
import {
  useArtistPlayerStore,
  useCurrentTrack,
} from "@/features/artist/stores/useArtistPlayerStore";

/**
 * The Artist page. Sections (`?view=`): Home, the song studio with its library below, or
 * (`?tab=clip`) the video clip sidebar with the clips next to it; Your songs; Your clips.
 */
export default function ArtistPage() {
  const { model, setMediaType, setModel } = useAiGenerationControlStore();
  const hasTrack = !!useCurrentTrack();
  const [tabMode] = useArtistMode();
  const [section] = useArtistSection();
  // Your clips / Your songs pick their model (recreate from there works like on Home).
  const mode = section === "clips" ? "clip" : section === "songs" ? "song" : tabMode;
  const home = section === "home";
  const pageModel = mode === "clip" ? CLIP_MODEL : SONG_MODEL;

  // Recreate can load another model; this page works on the song or the clip model.
  useEffect(() => {
    if (model === pageModel) return;
    // setMediaType resets the model to the media type's default, so set the model after it.
    setMediaType(
      mode === "clip" ? GenerationTypeEnum.VIDEO : GenerationTypeEnum.AUDIO,
    );
    setModel(pageModel);
  }, [model, mode, pageModel, setMediaType, setModel]);

  useEffect(
    () => () => {
      setMediaType(GenerationTypeEnum.AUDIO);
      useArtistPlayerStore.getState().reset();
    },
    [setMediaType],
  );

  // The settings read the selected model's state; wait until it's selected (it drives the cost).
  const ready = model === pageModel;

  if (home && mode === "clip")
    return (
      <div className="relative flex h-full">
        <ArtistSidebar />
        {/* Phones: the sidebar (most of the screen) with the clips below it, one scroll. */}
        <div className="min-w-0 flex-1 overflow-y-auto md:grid md:grid-cols-[minmax(300px,22%)_1fr] md:overflow-hidden">
          <div className="px-3 pb-3 md:hidden">
            <ArtistSectionTabs />
          </div>
          <div
            className={`mx-3 h-[80dvh] min-w-0 overflow-hidden rounded-2xl border border-border md:mx-0 md:h-full md:rounded-none md:border-0 ${hasTrack ? "md:pb-24" : ""}`}
          >
            {ready && <VideoClipSidebar />}
          </div>
          <div className="relative min-w-0 md:h-full md:overflow-y-auto md:[scrollbar-width:thin]">
            <div className={`px-3 pt-5 sm:px-6 ${hasTrack ? "pb-28" : "pb-10"}`}>
              <ClipLibrary full />
            </div>
          </div>
        </div>
        <PlayerBar />
      </div>
    );

  return (
    // The sidebar is a full-height rail on the left; only the body scrolls.
    <div className="relative flex h-full">
      <ArtistSidebar />
      <div className="relative min-w-0 flex-1 overflow-y-auto [scrollbar-width:thin]">
        <SpectrumBackdrop />
        <div
          className={`relative z-10 mx-auto flex w-full max-w-[1600px] flex-col gap-6 px-3 pt-3 sm:px-6 md:gap-8 md:pt-6 lg:px-8 ${hasTrack ? "pb-28" : "pb-10"}`}
        >
          <ArtistSectionTabs />
          {home && <ArtistHero />}
          {home && ready && <ArtistStudioPanel />}
          {section === "clips" ? (
            <ClipLibrary full />
          ) : section === "songs" ? (
            <ArtistLibrary full />
          ) : (
            <ArtistLibrary />
          )}
        </div>
      </div>


      <PlayerBar />
    </div>
  );
}
