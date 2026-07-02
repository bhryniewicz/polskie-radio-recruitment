"use client";

import Image from "next/image";
import { Headphones, Pause, Play, Video } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { usePlayerSelection } from "@/context/player-selection-context";
import { formatTime } from "@/utils/format";
import { episodeProductionUrl } from "@/utils/urls";
import type { Episode } from "@/types/episode";

export function EpisodeCard({ episode }: { episode: Episode }) {
  const { selected, playing, play, toggle } = usePlayerSelection();

  const hasAudio = Boolean(episode.externalAudioId);
  const hasVideo = Boolean(episode.externalVideoId);
  const hasMedia = hasAudio || hasVideo;
  const isActive = selected?.id === episode.id;
  const isPlaying = isActive && playing;
  const duration = episode.audioDuration ?? episode.videoDuration;

  return (
    <Card
      className={`overflow-hidden py-0 transition-colors ${
        isActive ? "ring-2 ring-primary" : ""
      }`}
    >
      <CardContent className="flex gap-4 p-4">
        <div className="relative size-20 shrink-0 overflow-hidden rounded-md bg-muted sm:size-24">
          {episode.mainImage ? (
            <Image
              src={episode.mainImage.uri}
              alt={episode.mainImage.title ?? episode.title}
              fill
              sizes="96px"
              className="object-cover"
            />
          ) : (
            <div className="flex size-full items-center justify-center text-muted-foreground">
              <Headphones className="size-6" />
            </div>
          )}

          {hasMedia && (
            <button
              type="button"
              data-active={isActive}
              onClick={() => (isActive ? toggle() : play(episode))}
              aria-label={isPlaying ? "Wstrzymaj" : "Odtwórz"}
              className="group absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition-opacity hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-none data-[active=true]:opacity-100"
            >
              <span className="flex size-9 items-center justify-center rounded-full bg-white/90 text-black shadow-sm transition-transform group-hover:scale-105">
                {isPlaying ? (
                  <Pause className="size-4 fill-current" />
                ) : (
                  <Play className="size-4 translate-x-px fill-current" />
                )}
              </span>
            </button>
          )}
        </div>

        <div className="flex min-w-0 flex-1 flex-col">
          <a
            href={episodeProductionUrl(episode.podcastSlug, episode.slug)}
            target="_blank"
            rel="noopener noreferrer"
            className="line-clamp-2 font-medium leading-snug hover:underline"
          >
            {episode.title}
          </a>
          <p className="mt-0.5 truncate text-sm text-muted-foreground">
            {episode.podcastTitle}
          </p>

          <div className="mt-auto flex flex-wrap items-center gap-2 pt-3">
            {hasAudio && (
              <Badge variant="secondary" className="gap-1">
                <Headphones className="size-3" /> Audio
              </Badge>
            )}
            {hasVideo && (
              <Badge variant="secondary" className="gap-1">
                <Video className="size-3" /> Wideo
              </Badge>
            )}
            {duration != null && (
              <span className="text-xs text-muted-foreground tabular-nums">
                {formatTime(duration)}
              </span>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
