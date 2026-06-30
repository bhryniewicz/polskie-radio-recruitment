"use client";

import { useCallback, useRef, useState } from "react";

export interface PlayerState {
  playing: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  muted: boolean;
  /** Non-null when the native element fired an `error` event. */
  error: string | null;
}

export interface Player {
  state: PlayerState;
  /** Callback ref to attach to the native `<audio>`/`<video>` element. */
  setMediaRef: (el: HTMLMediaElement | null) => void;
  togglePlay: () => void;
  seek: (time: number) => void;
  setVolume: (volume: number) => void;
  toggleMute: () => void;
}

const INITIAL_STATE: PlayerState = {
  playing: false,
  currentTime: 0,
  duration: 0,
  volume: 1,
  muted: false,
  error: null,
};

/**
 * Headless audio/video controller built directly on a native media element —
 * no third-party player. Uses a callback ref so it survives the element being
 * swapped (e.g. toggling audio ↔ video), carrying volume/mute across swaps.
 */
export function usePlayer(): Player {
  const elementRef = useRef<HTMLMediaElement | null>(null);
  const detachRef = useRef<(() => void) | null>(null);
  // Persisted across element swaps so the new element inherits the settings.
  const settingsRef = useRef({ volume: 1, muted: false });

  const [state, setState] = useState<PlayerState>(INITIAL_STATE);

  const setMediaRef = useCallback((el: HTMLMediaElement | null) => {
    detachRef.current?.();
    detachRef.current = null;
    elementRef.current = el;
    if (!el) return;

    // Apply carried-over volume/mute to the freshly mounted element.
    el.volume = settingsRef.current.volume;
    el.muted = settingsRef.current.muted;

    const onLoaded = () =>
      setState((s) => ({ ...s, duration: el.duration || 0, error: null }));
    const onTime = () =>
      setState((s) => ({ ...s, currentTime: el.currentTime }));
    const onPlay = () => setState((s) => ({ ...s, playing: true }));
    const onPause = () => setState((s) => ({ ...s, playing: false }));
    const onEnded = () =>
      setState((s) => ({ ...s, playing: false, currentTime: 0 }));
    const onVolume = () => {
      settingsRef.current = { volume: el.volume, muted: el.muted };
      setState((s) => ({ ...s, volume: el.volume, muted: el.muted }));
    };
    const onError = () =>
      setState((s) => ({
        ...s,
        playing: false,
        error: "Nie udało się odtworzyć tego materiału.",
      }));

    el.addEventListener("loadedmetadata", onLoaded);
    el.addEventListener("durationchange", onLoaded);
    el.addEventListener("timeupdate", onTime);
    el.addEventListener("play", onPlay);
    el.addEventListener("pause", onPause);
    el.addEventListener("ended", onEnded);
    el.addEventListener("volumechange", onVolume);
    el.addEventListener("error", onError);

    // Reset transport state for the new source.
    setState((s) => ({
      ...s,
      playing: false,
      currentTime: 0,
      duration: el.duration || 0,
      error: null,
    }));

    detachRef.current = () => {
      el.removeEventListener("loadedmetadata", onLoaded);
      el.removeEventListener("durationchange", onLoaded);
      el.removeEventListener("timeupdate", onTime);
      el.removeEventListener("play", onPlay);
      el.removeEventListener("pause", onPause);
      el.removeEventListener("ended", onEnded);
      el.removeEventListener("volumechange", onVolume);
      el.removeEventListener("error", onError);
    };
  }, []);

  const togglePlay = useCallback(() => {
    const el = elementRef.current;
    if (!el) return;
    if (el.paused) {
      el.play().catch(() =>
        setState((s) => ({
          ...s,
          playing: false,
          error: "Odtwarzanie zostało zablokowane.",
        })),
      );
    } else {
      el.pause();
    }
  }, []);

  const seek = useCallback((time: number) => {
    const el = elementRef.current;
    if (!el) return;
    el.currentTime = time;
    setState((s) => ({ ...s, currentTime: time }));
  }, []);

  const setVolume = useCallback((volume: number) => {
    const el = elementRef.current;
    settingsRef.current = { ...settingsRef.current, volume, muted: false };
    if (el) {
      el.volume = volume;
      if (volume > 0) el.muted = false;
    }
    setState((s) => ({ ...s, volume, muted: false }));
  }, []);

  const toggleMute = useCallback(() => {
    const el = elementRef.current;
    if (!el) return;
    el.muted = !el.muted;
  }, []);

  return { state, setMediaRef, togglePlay, seek, setVolume, toggleMute };
}
