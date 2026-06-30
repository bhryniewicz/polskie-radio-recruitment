"use client";

import { AlertCircle } from "lucide-react";

import { EpisodeCard } from "@/components/episode-card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useEpisodes } from "@/lib/queries";

export function EpisodeList() {
  const {
    data,
    error,
    isPending,
    isError,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    refetch,
  } = useEpisodes();

  if (isPending) {
    return <EpisodeListSkeleton />;
  }

  if (isError) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-8 text-center">
        <AlertCircle className="size-6 text-destructive" />
        <div>
          <p className="font-medium">Nie udało się pobrać odcinków.</p>
          <p className="text-sm text-muted-foreground">
            {error instanceof Error ? error.message : "Nieznany błąd."}
          </p>
        </div>
        <Button variant="outline" onClick={() => refetch()}>
          Spróbuj ponownie
        </Button>
      </div>
    );
  }

  const episodes = data.pages.flatMap((page) => page.data);

  if (episodes.length === 0) {
    return (
      <p className="rounded-lg border bg-muted/30 p-8 text-center text-muted-foreground">
        Brak odcinków do wyświetlenia.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {episodes.map((episode) => (
          <li key={episode.id}>
            <EpisodeCard episode={episode} />
          </li>
        ))}
      </ul>

      {hasNextPage && (
        <div className="flex justify-center">
          <Button
            variant="outline"
            onClick={() => fetchNextPage()}
            disabled={isFetchingNextPage}
          >
            {isFetchingNextPage ? "Ładowanie…" : "Pokaż więcej"}
          </Button>
        </div>
      )}
    </div>
  );
}

function EpisodeListSkeleton() {
  return (
    <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
      {Array.from({ length: 6 }).map((_, i) => (
        <li key={i}>
          <div className="flex gap-4 rounded-xl border p-4">
            <Skeleton className="size-20 shrink-0 rounded-md sm:size-24" />
            <div className="flex flex-1 flex-col gap-2">
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-3 w-1/2" />
              <div className="mt-auto flex gap-2 pt-3">
                <Skeleton className="h-5 w-16 rounded-full" />
                <Skeleton className="ml-auto h-8 w-24 rounded-md" />
              </div>
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}
