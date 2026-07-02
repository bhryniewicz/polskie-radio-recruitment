import {
  infiniteQueryOptions,
  useInfiniteQuery,
} from "@tanstack/react-query";

import { getJson } from "@/lib/api-client";
import { episodeListSchema, type EpisodeList } from "@/types/episode";

export const DEFAULT_PAGE_SIZE = 20;

export const episodesKey = (pageSize: number) =>
  ["episodes", { pageSize }] as const;

/** Paginated podcast episodes (read models). */
export async function getEpisodes(
  pageNumber: number,
  pageSize: number = DEFAULT_PAGE_SIZE,
): Promise<EpisodeList> {
  const json = await getJson(
    `/podcast-episodes/read-models?pageNumber=${pageNumber}&pageSize=${pageSize}`,
  );
  return episodeListSchema.parse(json);
}

/**
 * Infinite list of episodes ("Pokaż więcej"). Shared options object is used by
 * both the RSC prefetch (`prefetchInfiniteQuery`) and the client hook, so their
 * keys and behaviour cannot drift.
 */
export function episodesInfiniteOptions(pageSize: number = DEFAULT_PAGE_SIZE) {
  return infiniteQueryOptions({
    queryKey: episodesKey(pageSize),
    queryFn: ({ pageParam }) => getEpisodes(pageParam, pageSize),
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage.pageNumber < lastPage.totalPages
        ? lastPage.pageNumber + 1
        : undefined,
  });
}

export function useEpisodes(pageSize: number = DEFAULT_PAGE_SIZE) {
  return useInfiniteQuery(episodesInfiniteOptions(pageSize));
}
