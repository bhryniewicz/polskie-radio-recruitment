"use client";

import {
  Captions,
  CaptionsOff,
  Pause,
  Play,
  Volume2,
  VolumeX,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { formatTime } from "@/utils/format";
import { useMediaController } from "@/context/media-controller-context";

/** base-ui Slider reports `number | readonly number[]`; we always use one thumb. */
function single(value: number | readonly number[]): number {
  return Array.isArray(value) ? value[0] : (value as number);
}

export function PlayerControls() {
  const { state, togglePlay, seek, setVolume, toggleMute, toggleCaptions } =
    useMediaController();
  const {
    playing,
    currentTime,
    duration,
    volume,
    muted,
    hasCaptions,
    captionsOn,
  } = state;

  return (
    <div className="flex w-full items-center gap-3">
      <Button
        size="icon"
        variant="default"
        className="size-10 shrink-0 rounded-full"
        onClick={togglePlay}
        aria-label={playing ? "Pauza" : "Odtwórz"}
      >
        {playing ? <Pause className="size-5" /> : <Play className="size-5" />}
      </Button>

      <span className="w-10 shrink-0 text-right text-xs text-muted-foreground tabular-nums">
        {formatTime(currentTime)}
      </span>

      <Slider
        value={[Math.min(currentTime, duration || 0)]}
        min={0}
        max={duration || 0}
        step={1}
        onValueChange={(value) => seek(single(value))}
        aria-label="Pasek postępu"
        className="flex-1"
      />

      <span className="w-10 shrink-0 text-xs text-muted-foreground tabular-nums">
        {formatTime(duration)}
      </span>

      {hasCaptions && (
        <Button
          size="icon"
          variant="ghost"
          className="size-9 shrink-0"
          onClick={toggleCaptions}
          aria-label="Napisy"
          aria-pressed={captionsOn}
          title="Napisy"
        >
          {captionsOn ? (
            <Captions className="size-5" />
          ) : (
            <CaptionsOff className="size-5" />
          )}
        </Button>
      )}

      <div className="group hidden items-center sm:flex">
        <Button
          size="icon"
          variant="ghost"
          className="size-9 shrink-0"
          onClick={toggleMute}
          aria-label={muted ? "Wyłącz wyciszenie" : "Wycisz"}
        >
          {muted || volume === 0 ? (
            <VolumeX className="size-5" />
          ) : (
            <Volume2 className="size-5" />
          )}
        </Button>
        <div className="w-0 overflow-hidden opacity-0 transition-all duration-200 group-hover:w-24 group-hover:opacity-100 group-focus-within:w-24 group-focus-within:opacity-100">
          <Slider
            value={[muted ? 0 : volume]}
            min={0}
            max={1}
            step={0.05}
            onValueChange={(value) => setVolume(single(value))}
            aria-label="Głośność"
            className="w-24 pl-2"
          />
        </div>
      </div>
    </div>
  );
}
