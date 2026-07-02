import { queryOptions } from "@tanstack/react-query";

import { getJson } from "@/lib/api-client";
import {
  mediaAssetEnvelopeSchema,
  type MediaAsset,
  type MediaKind,
} from "@/features/player/types/media-asset";

/** Resolve a playable audio asset by its `externalAudioId`. */
export async function getAudioAsset(id: string): Promise<MediaAsset> {
  const json = await getJson(`/audio/${id}`);
  return mediaAssetEnvelopeSchema.parse(json).data;
}

/** Resolve a playable video asset by its `externalVideoId`. */
export async function getVideoAsset(id: string): Promise<MediaAsset> {
  const json = await getJson(`/video/${id}`);
  return mediaAssetEnvelopeSchema.parse(json).data;
}

export const mediaAssetKey = (kind: MediaKind, id: string) =>
  ["media-asset", kind, id] as const;

/** Lazily-resolved playable asset for one episode (only when selected). */
export function mediaAssetOptions(kind: MediaKind, id: string | undefined) {
  return queryOptions({
    queryKey: mediaAssetKey(kind, id ?? "none"),
    queryFn: () => (kind === "audio" ? getAudioAsset(id!) : getVideoAsset(id!)),
    enabled: Boolean(id),
  });
}
