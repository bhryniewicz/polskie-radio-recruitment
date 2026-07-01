"use client";

import { useState, type KeyboardEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import Image from "next/image";
import { AlertCircle, Headphones, Loader2, Video, X } from "lucide-react";

import { usePlayerSelection } from "@/components/player/player-context";
import { MediaElement } from "@/components/player/media-element";
import { PlayerControls } from "@/components/player/player-controls";
import { usePlayer } from "@/components/player/use-player";
import { Button } from "@/components/ui/button";
import { mediaAssetOptions } from "@/lib/queries";
import { episodeProductionUrl } from "@/lib/media-url";
import type { Episode, MediaKind } from "@/lib/types";

export function MiniPlayer() {
  const { selected, close } = usePlayerSelection();
  if (!selected) return null;
  // Key by episode id so player + format state reset on each new selection.
  return (
    <MiniPlayerPanel key={selected.id} episode={selected} onClose={close} />
  );
}

function MiniPlayerPanel({
  episode,
  onClose,
}: {
  episode: Episode;
  onClose: () => void;
}) {
  const hasAudio = Boolean(episode.externalAudioId);
  const hasVideo = Boolean(episode.externalVideoId);

  const [kind, setKind] = useState<MediaKind>(hasAudio ? "audio" : "video");
  const externalId =
    kind === "audio" ? episode.externalAudioId : episode.externalVideoId;

  const assetQuery = useQuery(mediaAssetOptions(kind, externalId ?? undefined));
  const player = usePlayer();

  // Keyboard shortcuts for the player region. We defer to native behaviour when
  // a control (button/slider/link) is focused so we don't double-handle keys.
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const interactive = (event.target as HTMLElement).closest(
      'button, a, input, [role="slider"]',
    );
    switch (event.key) {
      case " ":
        if (interactive) return;
        event.preventDefault();
        player.togglePlay();
        break;
      case "ArrowLeft":
        if (interactive) return;
        event.preventDefault();
        player.skip(-5);
        break;
      case "ArrowRight":
        if (interactive) return;
        event.preventDefault();
        player.skip(5);
        break;
      case "ArrowUp":
        if (interactive) return;
        event.preventDefault();
        player.adjustVolume(0.1);
        break;
      case "ArrowDown":
        if (interactive) return;
        event.preventDefault();
        player.adjustVolume(-0.1);
        break;
      case "m":
      case "M":
        player.toggleMute();
        break;
      case "c":
      case "C":
        if (player.state.hasCaptions) player.toggleCaptions();
        break;
    }
  };

  return (
    <div
      role="region"
      aria-label={`Odtwarzacz: ${episode.title}`}
      tabIndex={0}
      onKeyDown={onKeyDown}
      className="fixed inset-x-0 bottom-0 z-50 border-t bg-background/95 backdrop-blur outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset supports-backdrop-filter:bg-background/80"
    >
      <div className="mx-auto w-full max-w-6xl px-4 py-3 sm:px-6">
        {/* Header: meta + format toggle + close */}
        <div className="mb-3 flex items-center gap-3">
          <div className="relative size-11 shrink-0 overflow-hidden rounded-md bg-muted">
            {episode.mainImage ? (
              <Image
                src={episode.mainImage.uri}
                alt={episode.mainImage.title ?? episode.title}
                fill
                sizes="44px"
                className="object-cover"
              />
            ) : (
              <div className="flex size-full items-center justify-center text-muted-foreground">
                <Headphones className="size-5" />
              </div>
            )}
          </div>

          <div className="min-w-0 flex-1">
            <a
              href={episodeProductionUrl(episode.podcastSlug, episode.slug)}
              target="_blank"
              rel="noopener noreferrer"
              className="block truncate text-sm font-medium hover:underline"
            >
              {episode.title}
            </a>
            <p className="truncate text-xs text-muted-foreground">
              {episode.podcastTitle}
            </p>
          </div>

          {hasAudio && hasVideo && (
            <div
              role="radiogroup"
              aria-label="Format odtwarzania"
              className="flex shrink-0 overflow-hidden rounded-md border"
            >
              <FormatButton
                active={kind === "audio"}
                onClick={() => setKind("audio")}
                icon={<Headphones className="size-3.5" />}
                label="Audio"
              />
              <FormatButton
                active={kind === "video"}
                onClick={() => setKind("video")}
                icon={<Video className="size-3.5" />}
                label="Wideo"
              />
            </div>
          )}

          <Button
            size="icon"
            variant="ghost"
            className="size-8 shrink-0"
            onClick={onClose}
            aria-label="Zamknij odtwarzacz"
          >
            <X className="size-4" />
          </Button>
        </div>

        {/* Video stage (only for video format, once the asset resolves) */}
        {kind === "video" && assetQuery.isSuccess && (
          <div className="mb-3 flex justify-center">
            <div className="relative aspect-video max-h-[38vh] w-full max-w-xl overflow-hidden rounded-lg bg-black">
              <MediaElement
                asset={assetQuery.data}
                kind="video"
                setMediaRef={player.setMediaRef}
              />
              {player.state.captionsOn && player.state.captionText && (
                <CaptionOverlay text={player.state.captionText} />
              )}
            </div>
          </div>
        )}

        {/* Hidden audio element lives in the DOM so the hook can control it */}
        {kind === "audio" && assetQuery.isSuccess && (
          <MediaElement
            asset={assetQuery.data}
            kind="audio"
            setMediaRef={player.setMediaRef}
          />
        )}

        {/* Caption line for audio (video shows its own overlay above) */}
        {kind === "audio" &&
          player.state.captionsOn &&
          player.state.captionText && (
            <p className="mb-2 rounded-md bg-muted px-3 py-2 text-center text-sm whitespace-pre-line">
              {player.state.captionText}
            </p>
          )}

        {/* States */}
        {!externalId ? (
          <StatusRow
            icon={<AlertCircle className="size-4 text-muted-foreground" />}
            text="Ten format jest niedostępny dla tego odcinka."
          />
        ) : assetQuery.isPending ? (
          <StatusRow
            icon={<Loader2 className="size-4 animate-spin" />}
            text="Ładowanie odtwarzacza…"
          />
        ) : assetQuery.isError ? (
          <div className="flex items-center gap-3" role="alert">
            <StatusRow
              icon={<AlertCircle className="size-4 text-destructive" />}
              text="Nie udało się wczytać materiału."
            />
            <Button
              size="sm"
              variant="outline"
              onClick={() => assetQuery.refetch()}
            >
              Ponów
            </Button>
          </div>
        ) : player.state.error ? (
          <StatusRow
            role="alert"
            icon={<AlertCircle className="size-4 text-destructive" />}
            text={player.state.error}
          />
        ) : (
          <PlayerControls player={player} />
        )}
      </div>
    </div>
  );
}

function CaptionOverlay({ text }: { text: string }) {
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-2 flex justify-center px-3">
      <span className="rounded bg-black/70 px-2 py-1 text-center text-sm text-white whitespace-pre-line">
        {text}
      </span>
    </div>
  );
}

function FormatButton({
  active,
  onClick,
  icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={active}
      onClick={onClick}
      className={`flex items-center gap-1 px-2.5 py-1 text-xs font-medium transition-colors ${
        active
          ? "bg-primary text-primary-foreground"
          : "bg-transparent text-muted-foreground hover:bg-muted"
      }`}
    >
      {icon}
      {label}
    </button>
  );
}

function StatusRow({
  icon,
  text,
  role,
}: {
  icon: React.ReactNode;
  text: string;
  role?: "alert";
}) {
  return (
    <div
      role={role}
      aria-live="polite"
      className="flex items-center gap-2 py-2 text-sm text-muted-foreground"
    >
      {icon}
      {text}
    </div>
  );
}
