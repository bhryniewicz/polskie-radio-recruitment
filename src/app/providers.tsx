"use client";

import { QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";

import { MiniPlayer } from "@/features/player/components/mini-player";
import { PlayerSelectionProvider } from "@/context/player-selection-context";
import { getQueryClient } from "@/lib/react-query";

export function Providers({ children }: { children: React.ReactNode }) {
  const queryClient = getQueryClient();

  return (
    <QueryClientProvider client={queryClient}>
      <PlayerSelectionProvider>
        {children}
        <MiniPlayer />
      </PlayerSelectionProvider>
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  );
}
