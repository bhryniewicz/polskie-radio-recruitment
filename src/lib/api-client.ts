import { env } from "@/config/env";

/**
 * Shared HTTP client for the Polskie Radio CMS gateway. Owns URL construction,
 * fetch options and HTTP error mapping so feature `api` modules only deal with
 * paths and validation. Runs on both server (RSC prefetch) and client
 * (TanStack Query), relying only on the public base URL and global fetch.
 */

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
  if (!env.API_BASE_URL) {
    throw new ApiError("NEXT_PUBLIC_API_BASE_URL is not configured");
  }
  return env.API_BASE_URL.replace(/\/$/, "");
}

export async function getJson(path: string): Promise<unknown> {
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
