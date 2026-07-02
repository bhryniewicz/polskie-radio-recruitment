"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import type { Episode } from "@/types/episode";

interface PlayerSelection {
  selected: Episode | null;
  /** Whether the active episode is currently playing (live transport state). */
  playing: boolean;
  /** Select an episode for playback (opens the mini-player). */
  play: (episode: Episode) => void;
  /** Clear selection (closes the mini-player). */
  close: () => void;
  /** Toggle play/pause of the active episode. */
  toggle: () => void;
  /** Wiring used by the mini-player to expose its live transport state. */
  bindPlayer: (controls: { playing: boolean; togglePlay: () => void }) => void;
}

const PlayerSelectionContext = createContext<PlayerSelection | null>(null);

export function PlayerSelectionProvider({ children }: { children: ReactNode }) {
  const [selected, setSelected] = useState<Episode | null>(null);
  const [playing, setPlaying] = useState<boolean>(false);
  const toggleRef = useRef<() => void>(() => {});

  const bindPlayer = useCallback(
    (controls: { playing: boolean; togglePlay: () => void }) => {
      toggleRef.current = controls.togglePlay;
      setPlaying(controls.playing);
    },
    [],
  );

  const value = useMemo<PlayerSelection>(
    () => ({
      selected,
      playing,
      play: setSelected,
      close: () => {
        setSelected(null);
        setPlaying(false);
      },
      toggle: () => toggleRef.current(),
      bindPlayer,
    }),
    [selected, playing, bindPlayer],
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
