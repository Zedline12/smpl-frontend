export type MediaInfo = { width: number; height: number; duration: number };

/** Size (and length, for videos) of a picked file, read by the browser; null if it can't. */
export function readMediaInfo(url: string, type: "image" | "video"): Promise<MediaInfo | null> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(null), 15_000);
    const done = (info: MediaInfo | null) => {
      clearTimeout(timer);
      resolve(info);
    };
    if (type === "image") {
      const img = new window.Image();
      img.onload = () => done({ width: img.naturalWidth, height: img.naturalHeight, duration: 0 });
      img.onerror = () => done(null);
      img.src = url;
      return;
    }
    const video = document.createElement("video");
    video.preload = "metadata";
    video.muted = true;
    video.onloadedmetadata = () => {
      done({
        width: video.videoWidth,
        height: video.videoHeight,
        duration: Number.isFinite(video.duration) ? video.duration : 0,
      });
      video.removeAttribute("src");
      video.load();
    };
    video.onerror = () => done(null);
    video.src = url;
  });
}
