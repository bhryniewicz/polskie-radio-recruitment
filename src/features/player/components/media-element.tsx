"use client";

import { useState } from "react";

import { useMediaController } from "@/context/media-controller-context";
import { toPlayableUrl } from "../utils/media-url";
import type { MediaAsset, MediaKind } from "../types/media-asset";

interface MediaElementProps {
  asset: MediaAsset;
  kind: MediaKind;
}

/**
 * Renders the native media element. `key` is tied to the playable src so React
 * remounts (and the player hook re-attaches) when the source or format changes.
 * The API serves progressive files (.mp3/.wav/.mp4), so the native element plays
 * them directly. A WebVTT <track> is attached when subtitles are available;
 * `crossOrigin` is required for the cross-origin track.
 */
export function MediaElement({ asset, kind }: MediaElementProps) {
  const { setMediaRef } = useMediaController();

  // Play the file the API gives us as-is. Some audio assets return an
  // `audio.wav` uri whose bytes are MPEG-in-WAV (fmt code 0x0050) — undecodable
  // by browsers. Only when such a file actually errors do we fall back to the
  // `audio.mp3` twin in the same directory (proven at runtime, not assumed).
  // A file already served as .mp3/.mp4 plays immediately with no fallback.
  const originalSrc = toPlayableUrl(asset.uri);
  const mp3Src = /\.wav$/i.test(asset.uri ?? "")
    ? toPlayableUrl(asset.uri!.replace(/\.wav$/i, ".mp3"))
    : null;

  // Fallback state is scoped to the current asset: when `asset.uri` changes we
  // reset it during render (React's recommended pattern — no effect needed).
  const [fallback, setFallback] = useState<{ uri: string; useMp3: boolean }>({
    uri: asset.uri,
    useMp3: false,
  });
  if (fallback.uri !== asset.uri) {
    setFallback({ uri: asset.uri, useMp3: false });
  }
  const useMp3 = fallback.useMp3;

  const src = useMp3 && mp3Src ? mp3Src : originalSrc;
  const onSrcError = () => {
    if (!useMp3 && mp3Src) setFallback({ uri: asset.uri, useMp3: true });
  };

  const subtitleSrc = toPlayableUrl(asset.transcription?.vttUri);

  const track = subtitleSrc ? (
    <track kind="subtitles" srcLang="pl" label="Polski" src={subtitleSrc} />
  ) : null;

  if (kind === "video") {
    return (
      <video
        key={src}
        ref={setMediaRef}
        src={src ?? undefined}
        onError={onSrcError}
        preload="metadata"
        playsInline
        crossOrigin="anonymous"
        className="size-full object-contain"
      >
        {track}
      </video>
    );
  }

  return (
    <audio
      key={src}
      ref={setMediaRef}
      src={src ?? undefined}
      onError={onSrcError}
      preload="metadata"
      crossOrigin="anonymous"
    >
      {track}
    </audio>
  );
}
