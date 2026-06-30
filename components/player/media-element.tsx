"use client";

import { toPlayableUrl } from "@/lib/media-url";
import type { MediaAsset, MediaKind } from "@/lib/types";

interface MediaElementProps {
  asset: MediaAsset;
  kind: MediaKind;
  setMediaRef: (el: HTMLMediaElement | null) => void;
}

/**
 * Renders the native media element. `key` is tied to the playable src so React
 * remounts (and the player hook re-attaches) when the source or format changes.
 */
export function MediaElement({ asset, kind, setMediaRef }: MediaElementProps) {
  const src = toPlayableUrl(asset.uri);

  if (kind === "video") {
    return (
      <video
        key={src}
        ref={setMediaRef}
        src={src}
        preload="metadata"
        playsInline
        className="size-full object-contain"
      />
    );
  }

  return (
    <audio key={src} ref={setMediaRef} src={src} preload="metadata" />
  );
}
