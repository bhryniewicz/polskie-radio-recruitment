import { HydrationBoundary, dehydrate } from "@tanstack/react-query";

import { EpisodeList } from "@/components/episode-list";
import { episodesInfiniteOptions } from "@/lib/queries";
import { getQueryClient } from "@/lib/query-client";

export default async function Home() {
  // Prefetch the first page (20 episodes) on the server, then hand the cache to
  // the client so the list renders immediately without a loading flash.
  const queryClient = getQueryClient();
  await queryClient.prefetchInfiniteQuery(episodesInfiniteOptions());

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 pb-28 sm:px-6">
      <header className="mb-8">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          Podcasty Polskie Radio
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Przeglądaj odcinki i odtwarzaj audio lub wideo.
        </p>
      </header>

      <HydrationBoundary state={dehydrate(queryClient)}>
        <EpisodeList />
      </HydrationBoundary>
    </main>
  );
}
