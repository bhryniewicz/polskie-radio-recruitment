import {
  episodeListSchema,
  mediaAssetEnvelopeSchema,
  type EpisodeList,
  type MediaAsset,
} from "./types";

/**
 * Central service layer for the Polskie Radio CMS gateway. Every network call
 * to the API goes through here: it owns URL construction, fetch options, HTTP
 * error mapping and zod validation, so components/hooks never touch fetch.
 *
 * Runs on both server (RSC prefetch) and client (TanStack Query), so it relies
 * only on the public base URL and the global fetch.
 */

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

/** Error thrown for any non-2xx response or transport failure. */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

function baseUrl(): string {
  if (!API_BASE_URL) {
    throw new ApiError("NEXT_PUBLIC_API_BASE_URL is not configured");
  }
  return API_BASE_URL.replace(/\/$/, "");
}

async function getJson(path: string): Promise<unknown> {
  let res: Response;
  try {
    res = await fetch(`${baseUrl()}${path}`, {
      headers: { Accept: "application/json" },
    });
  } catch {
    throw new ApiError(`Network error while requesting ${path}`);
  }

  if (!res.ok) {
    throw new ApiError(
      `Request to ${path} failed with status ${res.status}`,
      res.status,
    );
  }

  try {
    return await res.json();
  } catch {
    throw new ApiError(`Invalid JSON in response from ${path}`, res.status);
  }
}

export const DEFAULT_PAGE_SIZE = 20;

/** Paginated podcast episodes (read models). */
export async function getEpisodes(
  pageNumber: number,
  pageSize: number = DEFAULT_PAGE_SIZE,
): Promise<EpisodeList> {
  const json = await getJson(
    `/podcast-episodes/read-models?pageNumber=${pageNumber}&pageSize=${pageSize}`,
  );
  return episodeListSchema.parse(json);
}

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
