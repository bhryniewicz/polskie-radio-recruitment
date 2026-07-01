/**
 * The asset endpoints return a `uri` whose host (`dev-cms-gateway.polskieradio.pl`)
 * is internal-only and 301-redirects browsers to the homepage. The actual bytes
 * are served by the public gateway host with the SAME path. We derive that host
 * from NEXT_PUBLIC_API_BASE_URL (dropping the `/dev-proxy` path segment) so the
 * playable origin always tracks the configured environment.
 */
function playableOrigin(): string {
  const base = process.env.NEXT_PUBLIC_API_BASE_URL;
  if (base) {
    try {
      return new URL(base).origin;
    } catch {
      /* fall through to default */
    }
  }
  return "https://cms-gateway.polskieradio.pl";
}

/** Rewrite an asset `uri` onto the public, range-capable gateway host. */
export function toPlayableUrl(uri: string): string {
  try {
    const { pathname, search } = new URL(uri);
    return `${playableOrigin()}${pathname}${search}`;
  } catch {
    // Not an absolute URL — assume it is already a usable path/relative URL.
    return uri;
  }
}

/**
 * WebVTT subtitles for an asset. NOTE: the asset's `transcription.vttUri` field
 * 404s; the real file lives next to the media file. So we take the media `uri`,
 * swap its filename for `transcription.vtt`, and rewrite onto the playable host.
 */
export function toSubtitleUrl(mediaUri: string): string | null {
  try {
    const url = new URL(mediaUri);
    const dir = url.pathname.replace(/\/[^/]*$/, "");
    return `${playableOrigin()}${dir}/transcription.vtt`;
  } catch {
    return null;
  }
}

/** Production episode page on polskieradio.pl (we do not build our own page). */
export function episodeProductionUrl(
  podcastSlug: string,
  slug: string,
): string {
  return `https://www.polskieradio.pl/podcasty/${podcastSlug}/${slug}`;
}
