"use client";

import {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import type { Episode } from "@/lib/types";

interface PlayerSelection {
  selected: Episode | null;
  /** Select an episode for playback (opens the mini-player). */
  play: (episode: Episode) => void;
  /** Clear selection (closes the mini-player). */
  close: () => void;
}

const PlayerSelectionContext = createContext<PlayerSelection | null>(null);

export function PlayerSelectionProvider({ children }: { children: ReactNode }) {
  const [selected, setSelected] = useState<Episode | null>(null);

  const value = useMemo<PlayerSelection>(
    () => ({
      selected,
      play: setSelected,
      close: () => setSelected(null),
    }),
    [selected],
  );

  return (
    <PlayerSelectionContext.Provider value={value}>
      {children}
    </PlayerSelectionContext.Provider>
  );
}

export function usePlayerSelection(): PlayerSelection {
  const ctx = useContext(PlayerSelectionContext);
  if (!ctx) {
    throw new Error(
      "usePlayerSelection must be used within a PlayerSelectionProvider",
    );
  }
  return ctx;
}
