"use client";

import Image from "next/image";
import { Headphones, Play, Video } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { usePlayerSelection } from "@/components/player/player-context";
import { formatTime } from "@/lib/format";
import { episodeProductionUrl } from "@/lib/media-url";
import type { Episode } from "@/lib/types";

export function EpisodeCard({ episode }: { episode: Episode }) {
  const { selected, play } = usePlayerSelection();

  const hasAudio = Boolean(episode.externalAudioId);
  const hasVideo = Boolean(episode.externalVideoId);
  const hasMedia = hasAudio || hasVideo;
  const isActive = selected?.id === episode.id;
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

            <Button
              size="sm"
              variant={isActive ? "secondary" : "default"}
              className="ml-auto gap-1.5"
              disabled={!hasMedia}
              onClick={() => play(episode)}
            >
              <Play className="size-3.5" />
              {isActive ? "Odtwarzane" : hasMedia ? "Odtwórz" : "Brak mediów"}
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
