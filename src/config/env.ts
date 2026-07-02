/**
 * Centralised access to public runtime configuration. Each `process.env`
 * member is referenced statically so Next can inline the value into the client
 * bundle at build time.
 */
export const env = {
  API_BASE_URL: process.env.NEXT_PUBLIC_API_BASE_URL,
  MEDIA_BASE_URL: process.env.NEXT_PUBLIC_MEDIA_BASE_URL,
} as const;
