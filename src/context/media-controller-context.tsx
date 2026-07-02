"use client";

import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
  type ReactNode,
} from "react";

export interface MediaControllerState {
  playing: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  muted: boolean;
  /** A WebVTT text track is attached to the current element. */
  hasCaptions: boolean;
  captionsOn: boolean;
  /** Text of the currently active cue (empty when none / captions off). */
  captionText: string;
  /** Non-null when the native element fired an `error` event. */
  error: string | null;
}

export interface MediaController {
  state: MediaControllerState;
  /** Callback ref to attach to the native `<audio>`/`<video>` element. */
  setMediaRef: (el: HTMLMediaElement | null) => void;
  togglePlay: () => void;
  seek: (time: number) => void;
  /** Seek relative to the current position (seconds, may be negative). */
  skip: (delta: number) => void;
  setVolume: (volume: number) => void;
  /** Change volume relative to current (clamped 0–1). */
  adjustVolume: (delta: number) => void;
  toggleMute: () => void;
  toggleCaptions: () => void;
}

const INITIAL_STATE: MediaControllerState = {
  playing: false,
  currentTime: 0,
  duration: 0,
  volume: 1,
  muted: false,
  hasCaptions: false,
  captionsOn: false,
  captionText: "",
  error: null,
};

/**
 * Shares a single headless media controller with the mini-player subtree so
 * `<MediaElement>`, `<PlayerControls>` and the panel itself each read the same
 * transport state via `useMediaController()` — no prop drilling.
 */
const MediaControllerContext = createContext<MediaController | null>(null);

/**
 * Owns a single media controller built directly on a native media element — no
 * third-party player. Uses a callback ref so it survives the element being
 * swapped (e.g. toggling audio ↔ video), carrying volume/mute across swaps.
 *
 * Runs once here; components read the shared instance through the
 * `useMediaController` hook rather than receiving it as a prop.
 */
export function MediaControllerProvider({ children }: { children: ReactNode }) {
  const elementRef = useRef<HTMLMediaElement | null>(null);
  const detachRef = useRef<(() => void) | null>(null);
  // Persisted across element swaps so the new element inherits the settings.
  const settingsRef = useRef<{ volume: number; muted: boolean }>({
    volume: 1,
    muted: false,
  });
  // Carries playback position + play intent across element swaps (audio ↔
  // video) within the same episode. Starts with `playing: true` so the first
  // mount autoplays (the selection itself was a user gesture).
  const intentRef = useRef<{ time: number; playing: boolean }>({
    time: 0,
    playing: true,
  });
  // Captions on/off persists across element swaps too.
  const captionsRef = useRef<{ on: boolean }>({ on: false });

  const [state, setState] = useState<MediaControllerState>(INITIAL_STATE);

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
    const onTime = () => {
      intentRef.current.time = el.currentTime;
      setState((s) => ({ ...s, currentTime: el.currentTime }));
    };
    const onPlay = () => {
      intentRef.current.playing = true;
      setState((s) => ({ ...s, playing: true }));
    };
    const onPause = () => {
      intentRef.current.playing = false;
      setState((s) => ({ ...s, playing: false }));
    };
    const onEnded = () => {
      intentRef.current = { time: 0, playing: false };
      setState((s) => ({ ...s, playing: false, currentTime: 0 }));
    };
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

    // Restore the saved position and resume once the new element can seek.
    const onReady = () => {
      const { time, playing } = intentRef.current;
      if (time > 0 && Math.abs(el.currentTime - time) > 0.5) {
        try {
          el.currentTime = time;
        } catch {
          /* element not seekable yet — ignore */
        }
      }
      if (playing && el.paused) {
        // Autoplay may be blocked; fall back to paused silently (no error).
        el.play().catch(() =>
          setState((s) => ({ ...s, playing: false })),
        );
      }
    };

    // --- WebVTT captions -----------------------------------------------------
    // A <track> child produces a TextTrack. We keep mode "hidden" (loads cues
    // without native rendering) when on, and render the active cue ourselves so
    // both <audio> and <video> get captions with consistent styling.
    const onCueChange = (event: Event) => {
      const track = event.target as TextTrack;
      const cues = track.activeCues;
      const text =
        cues && cues.length
          ? Array.from(cues)
              .map((cue) => (cue as VTTCue).text)
              .join("\n")
          : "";
      setState((s) => ({
        ...s,
        captionText: captionsRef.current.on ? text : "",
      }));
    };
    const setupTrack = (track: TextTrack) => {
      track.mode = captionsRef.current.on ? "hidden" : "disabled";
      track.addEventListener("cuechange", onCueChange);
    };
    const onAddTrack = (event: TrackEvent) => {
      if (event.track) setupTrack(event.track);
      setState((s) => ({ ...s, hasCaptions: el.textTracks.length > 0 }));
    };
    el.textTracks.addEventListener("addtrack", onAddTrack);
    Array.from(el.textTracks).forEach(setupTrack);

    el.addEventListener("loadedmetadata", onLoaded);
    el.addEventListener("durationchange", onLoaded);
    el.addEventListener("loadedmetadata", onReady, { once: true });
    el.addEventListener("timeupdate", onTime);
    el.addEventListener("play", onPlay);
    el.addEventListener("pause", onPause);
    el.addEventListener("ended", onEnded);
    el.addEventListener("volumechange", onVolume);
    el.addEventListener("error", onError);

    // Seed transport state from the carried-over intent (avoids a 0:00 flash
    // when swapping formats), then `onReady` performs the actual seek/resume.
    setState((s) => ({
      ...s,
      playing: intentRef.current.playing,
      currentTime: intentRef.current.time,
      duration: el.duration || 0,
      hasCaptions: el.textTracks.length > 0,
      captionsOn: captionsRef.current.on,
      captionText: "",
      error: null,
    }));

    // Metadata may already be available (e.g. cached) — restore immediately.
    if (el.readyState >= 1) onReady();

    detachRef.current = () => {
      el.textTracks.removeEventListener("addtrack", onAddTrack);
      Array.from(el.textTracks).forEach((track) =>
        track.removeEventListener("cuechange", onCueChange),
      );
      el.removeEventListener("loadedmetadata", onLoaded);
      el.removeEventListener("durationchange", onLoaded);
      el.removeEventListener("loadedmetadata", onReady);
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

  const skip = useCallback((delta: number) => {
    const el = elementRef.current;
    if (!el) return;
    const max = Number.isFinite(el.duration) ? el.duration : Infinity;
    el.currentTime = Math.min(Math.max(0, el.currentTime + delta), max);
    setState((s) => ({ ...s, currentTime: el.currentTime }));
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

  const adjustVolume = useCallback(
    (delta: number) => {
      const el = elementRef.current;
      if (!el) return;
      setVolume(Math.min(1, Math.max(0, el.volume + delta)));
    },
    [setVolume],
  );

  const toggleMute = useCallback(() => {
    const el = elementRef.current;
    if (!el) return;
    el.muted = !el.muted;
  }, []);

  const toggleCaptions = useCallback(() => {
    const on = !captionsRef.current.on;
    captionsRef.current.on = on;
    const el = elementRef.current;
    if (el) {
      Array.from(el.textTracks).forEach((track) => {
        track.mode = on ? "hidden" : "disabled";
      });
    }
    setState((s) => ({
      ...s,
      captionsOn: on,
      captionText: on ? s.captionText : "",
    }));
  }, []);

  const controller: MediaController = {
    state,
    setMediaRef,
    togglePlay,
    seek,
    skip,
    setVolume,
    adjustVolume,
    toggleMute,
    toggleCaptions,
  };

  return (
    <MediaControllerContext.Provider value={controller}>
      {children}
    </MediaControllerContext.Provider>
  );
}

/**
 * Read the shared media controller. Any component rendered inside
 * `MediaControllerProvider` can call this to drive/observe playback without the
 * controller being threaded through props.
 */
export function useMediaController(): MediaController {
  const ctx = useContext(MediaControllerContext);
  if (!ctx) {
    throw new Error(
      "useMediaController must be used within a MediaControllerProvider",
    );
  }
  return ctx;
}
