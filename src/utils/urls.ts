/** Production episode page on polskieradio.pl (we do not build our own page). */
export function episodeProductionUrl(
  podcastSlug: string,
  slug: string,
): string {
  return `https://www.polskieradio.pl/podcasty/${podcastSlug}/${slug}`;
}
