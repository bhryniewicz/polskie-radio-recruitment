import { z } from "zod";

/**
 * Zod schemas for the Polskie Radio CMS gateway responses.
 *
 * We validate at the network boundary so the rest of the app can trust the
 * shapes. Schemas are intentionally lenient about extra fields (zod strips
 * unknown keys by default) and only require what the UI actually consumes.
 */

export const imageSchema = z.object({
  uri: z.string(),
  title: z.string().nullish(),
});

export const episodeSchema = z.object({
  id: z.string(),
  title: z.string(),
  slug: z.string(),
  podcastSlug: z.string(),
  podcastTitle: z.string(),
  audioDuration: z.number().nullable(),
  videoDuration: z.number().nullable(),
  externalAudioId: z.string().nullable(),
  externalVideoId: z.string().nullable(),
  mainImage: imageSchema.nullable(),
});

export type Episode = z.infer<typeof episodeSchema>;

/** List endpoints wrap rows in `{ data, total, pageNumber, pageSize, totalPages }`. */
export const episodeListSchema = z.object({
  data: z.array(episodeSchema),
  total: z.number(),
  pageNumber: z.number(),
  pageSize: z.number(),
  totalPages: z.number(),
});

export type EpisodeList = z.infer<typeof episodeListSchema>;

const transcriptionSchema = z
  .object({
    vttUri: z.string().nullish(),
  })
  .nullish();

/** Audio/video asset payload. The single resource is wrapped in `{ data }`. */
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
