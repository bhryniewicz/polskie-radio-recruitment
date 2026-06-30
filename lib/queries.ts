import {
  infiniteQueryOptions,
  queryOptions,
  useInfiniteQuery,
} from "@tanstack/react-query";

import {
  DEFAULT_PAGE_SIZE,
  getAudioAsset,
  getEpisodes,
  getVideoAsset,
} from "./api";
import type { MediaKind } from "./types";

/** Centralised query keys to keep server prefetch and client hooks in sync. */
export const queryKeys = {
  episodes: (pageSize: number) => ["episodes", { pageSize }] as const,
  mediaAsset: (kind: MediaKind, id: string) =>
    ["media-asset", kind, id] as const,
};

/**
 * Infinite list of episodes ("Pokaż więcej"). Shared options object is used by
 * both the RSC prefetch (`prefetchInfiniteQuery`) and the client hook, so their
 * keys and behaviour cannot drift.
 */
export function episodesInfiniteOptions(pageSize: number = DEFAULT_PAGE_SIZE) {
  return infiniteQueryOptions({
    queryKey: queryKeys.episodes(pageSize),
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

/** Lazily-resolved playable asset for one episode (only when selected). */
export function mediaAssetOptions(kind: MediaKind, id: string | undefined) {
  return queryOptions({
    queryKey: queryKeys.mediaAsset(kind, id ?? "none"),
    queryFn: () =>
      kind === "audio" ? getAudioAsset(id!) : getVideoAsset(id!),
    enabled: Boolean(id),
  });
}
