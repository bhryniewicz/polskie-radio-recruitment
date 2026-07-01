/**
 * The asset endpoints return a `uri` whose host (`dev-cms-gateway.polskieradio.pl`)
 * is firewalled to Polskie Radio's internal network and 301-redirects public
 * browsers to the homepage. The actual bytes are served by a SEPARATE public CDN
 * (`cdn6.polskieradio.pl`) under the SAME `/cms/dev/...` path. This host is
 * independent of the API host (NEXT_PUBLIC_API_BASE_URL serves JSON metadata),
 * so it has its own env var and defaults to the known public CDN.
 */
const DEFAULT_MEDIA_ORIGIN = "https://cdn6.polskieradio.pl";

function mediaOrigin(): string {
  const base = process.env.NEXT_PUBLIC_MEDIA_BASE_URL;
  if (base) {
    try {
      return new URL(base).origin;
    } catch {
      /* fall through to default */
    }
  }
  return DEFAULT_MEDIA_ORIGIN;
}

/** Rewrite an asset `uri` onto the public, range-capable CDN host. */
export function toPlayableUrl(uri: string): string {
  try {
    const { pathname, search } = new URL(uri);
    return `${mediaOrigin()}${pathname}${search}`;
  } catch {
    // Not an absolute URL — assume it is already a usable path/relative URL.
    return uri;
  }
}

/**
 * WebVTT subtitles for an asset. NOTE: the asset's `transcription.vttUri` field
 * 404s; the real file lives next to the media file. So we take the media `uri`,
 * swap its filename for `transcription.vtt`, and rewrite onto the CDN host.
 */
export function toSubtitleUrl(mediaUri: string): string | null {
  try {
    const url = new URL(mediaUri);
    const dir = url.pathname.replace(/\/[^/]*$/, "");
    return `${mediaOrigin()}${dir}/transcription.vtt`;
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
