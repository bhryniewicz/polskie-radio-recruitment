import { z } from "zod";

/**
 * Schemas for a playable audio/video asset returned by the gateway. Validated
 * at the network boundary (player `api` layer). The single resource is wrapped
 * in `{ data }`.
 */

const transcriptionSchema = z
  .object({
    vttUri: z.string().nullish(),
  })
  .nullish();

export const mediaAssetSchema = z.object({
  id: z.string(),
  title: z.string().nullish(),
  uri: z.string(),
  durationSeconds: z.number().nullish(),
  transcription: transcriptionSchema,
});

export type MediaAsset = z.infer<typeof mediaAssetSchema>;

export const mediaAssetEnvelopeSchema = z.object({
  data: mediaAssetSchema,
});

/** Discriminates which native element the player should render. */
export type MediaKind = "audio" | "video";
