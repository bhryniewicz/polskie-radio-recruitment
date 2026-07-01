"use client";

import { useCallback, useRef } from "react";
import Hls from "hls.js";

import { toPlayableUrl, toSubtitleUrl } from "@/lib/media-url";
import type { MediaAsset, MediaKind } from "@/lib/types";

interface MediaElementProps {
  asset: MediaAsset;
  kind: MediaKind;
  setMediaRef: (el: HTMLMediaElement | null) => void;
}

const isHlsSource = (src: string) => /\.m3u8($|\?)/i.test(src);

/**
 * Renders the native media element. `key` is tied to the playable src so React
 * remounts (and the player hook re-attaches) when the source or format changes.
 *
 * The current API serves progressive .wav/.mp4, but if a source is an HLS
 * playlist (.m3u8) we attach hls.js — except on browsers with native HLS
 * (Safari), which play it directly. A WebVTT <track> is attached when subtitles
 * are available; `crossOrigin` is required for the cross-origin track.
 */
export function MediaElement({ asset, kind, setMediaRef }: MediaElementProps) {
  const src = toPlayableUrl(asset.uri);
  const subtitleSrc = toSubtitleUrl(asset.uri);
  const hls = isHlsSource(src);
  const hlsRef = useRef<Hls | null>(null);

  // Combined ref: wires up HLS (when needed) and hands the element to usePlayer.
  const attach = useCallback(
    (el: HTMLMediaElement | null) => {
      hlsRef.current?.destroy();
      hlsRef.current = null;

      if (el && hls) {
        const nativeHls = el.canPlayType("application/vnd.apple.mpegurl");
        if (!nativeHls && Hls.isSupported()) {
          const instance = new Hls();
          instance.loadSource(src);
          instance.attachMedia(el);
          hlsRef.current = instance;
        } else {
          el.src = src;
        }
      }

      setMediaRef(el);
    },
    [src, hls, setMediaRef],
  );

  // For progressive sources React controls `src`; for HLS we set it in `attach`.
  const srcAttr = hls ? undefined : src;

  const track = subtitleSrc ? (
    <track kind="subtitles" srcLang="pl" label="Polski" src={subtitleSrc} />
  ) : null;

  if (kind === "video") {
    return (
      <video
        key={src}
        ref={attach}
        src={srcAttr}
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
      ref={attach}
      src={srcAttr}
      preload="metadata"
      crossOrigin="anonymous"
    >
      {track}
    </audio>
  );
}
