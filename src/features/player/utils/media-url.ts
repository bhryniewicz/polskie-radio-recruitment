import { env } from "@/config/env";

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
  const base = env.MEDIA_BASE_URL;
  if (base) {
    try {
      return new URL(base).origin;
    } catch {
      /* fall through to default */
    }
  }
  return DEFAULT_MEDIA_ORIGIN;
}

/**
 * Rewrite an asset URL onto the public, range-capable media CDN. Works for both
 * the media `uri` and the `transcription.vttUri` — the API returns both on the
 * internal-only gateway host, and the vttUri is additionally missing the
 * `/cms/dev` path segment the files actually live under.
 *
 * One rule for both: take the pathname, ensure the `/cms/dev` prefix (a no-op
 * for the media uri, which already has it), and point it at the CDN origin.
 * Query strings are dropped — the CDN keys purely off the path.
 *
 * Returns null for a missing input, which conveniently gates the optional
 * subtitle track (no `vttUri` → no `<track>`).
 */
export function toPlayableUrl(uri: string | null | undefined): string | null {
  if (!uri) return null;
  try {
    const { pathname } = new URL(uri);
    const path = pathname.startsWith("/cms/dev")
      ? pathname
      : `/cms/dev${pathname}`;
    return `${mediaOrigin()}${path}`;
  } catch {
    // Not an absolute URL — assume it is already a usable path/relative URL.
    return uri;
  }
}
