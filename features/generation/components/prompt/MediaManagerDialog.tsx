"use client";

import dynamic from "next/dynamic";
import { useState, type ComponentProps } from "react";
import { checkPicked, type ReplaceMedia } from "@/features/generation/media-fix-store";
import type { MediaManagerDialog as Impl } from "./MediaManagerDialog.impl";

/** Loaded on first open: it's large (uploads, editors, library tabs) and many pages only maybe open it. */
const LazyDialog = dynamic(() => import("./MediaManagerDialog.impl").then((m) => m.MediaManagerDialog), {
  ssr: false,
});

type Props = ComponentProps<typeof Impl> & {
  /**
   * Check picked files against what this model takes in this input field
   * (features/generation/media-limits.ts). A file it can't take opens the fix popup
   * (upscale or choose another); `replace` swaps it (default: the Create store).
   */
  checkFor?: { model: string; field: string; replace?: ReplaceMedia };
};

/**
 * The upload / library picker. Its code downloads the first time it opens; after that
 * it stays mounted, so an upload started in it keeps going while it's closed.
 */
export function MediaManagerDialog({ checkFor, ...props }: Props) {
  const [everOpened, setEverOpened] = useState(props.open);
  if (props.open && !everOpened) setEverOpened(true);
  if (!everOpened) return null;
  const onSelect = checkFor
    ? (urls: string[]) => {
        props.onSelect(urls);
        void checkPicked(checkFor, urls);
      }
    : props.onSelect;
  return <LazyDialog {...props} onSelect={onSelect} />;
}
