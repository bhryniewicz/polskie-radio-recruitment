import { z } from "zod";

/**
 * Shared domain schemas for podcast episodes. Validated at the network boundary
 * (in the episodes `api` layer) so the rest of the app can trust the shapes.
 * Schemas are lenient about extra fields (zod strips unknown keys) and only
 * require what the UI consumes.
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
