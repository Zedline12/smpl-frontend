"use client";
import { SongSettings } from "./SongSettings";

/** The maker under the hero: the song DJ (a video clip is made in VideoClipSidebar). */
export function ArtistStudioPanel() {
  return (
    <section className="overflow-hidden rounded-[20px] sm:rounded-[28px] border border-white/[0.08] bg-white/[0.03] p-4 shadow-[0_30px_80px_-40px_rgba(0,0,0,0.9)] backdrop-blur-xl sm:p-6 lg:p-8">
      <SongSettings />
    </section>
  );
}
