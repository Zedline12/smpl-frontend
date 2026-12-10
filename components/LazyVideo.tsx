"use client";
import { AspectRatio, cssAspectRatio } from "@/features/media/types/media";
import { useState } from "react";
import { useInViewPlay } from "@/hooks/useInViewPlay";

/**
 * A grid video. Autoplaying previews only load and play while on screen (pausing when
 * they scroll away); until then the poster (the small first-frame thumbnail) shows.
 * Videos with controls load just their metadata until played.
 */
export default function LazyVideo({
  src,
  poster,
  options: {
    aspectRatio = "16:9",
    height,
    autoplay = false,
    loop = false,
    muted = false,
    controls = true,
  },
}: {
  src: string;
  poster?: string | null;
  options: {
    aspectRatio?: AspectRatio;
    width?: number;
    height?: number;
    autoplay?: boolean;
    loop?: boolean;
    muted?: boolean;
    controls?: boolean;
  };
}) {
  const [loaded, setLoaded] = useState(false);
  const { ref, seen } = useInViewPlay<HTMLVideoElement>(autoplay);

  return (
    <div style={{ height, aspectRatio: cssAspectRatio(aspectRatio) }} className="relative w-full overflow-hidden rounded-xl bg-white/[0.04]">
      {!loaded && !poster && <div className="absolute inset-0 animate-pulse bg-white/[0.06]" />}
      <video
        ref={ref}
        src={src}
        poster={poster ?? undefined}
        loop={loop}
        muted={muted || autoplay}
        controls={controls}
        playsInline
        // Previews: nothing until on screen. Others: just enough to show the length / a frame.
        preload={autoplay ? (seen ? "auto" : "none") : "metadata"}
        className="absolute inset-0 h-full w-full object-cover"
        onLoadedData={() => setLoaded(true)}
      />
    </div>
  );
}
