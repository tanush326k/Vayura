/**
 * Caller key resolution helper for Gemini API rate limiting.
 *
 * Reads `X-Forwarded-For`, extracts the last non-empty trimmed comma-separated
 * token, and falls back to `"anonymous"` when no usable token exists.
 */

import type { NextRequest } from "next/server";

/**
 * Derives the rate-limit caller key from the incoming request.
 *
 * Strategy: reads only the `x-forwarded-for` header, splits on commas, trims
 * whitespace, discards empty tokens, and uses the LAST non-empty token.
 * When `prefix` is supplied, formats the key as `${prefix}:${key}`.
 *
 * Deployment trust assumption (Render):
 *   Render's reverse proxy appends the observed client IP to the right of the
 *   `X-Forwarded-For` list. Values to the left may be client-supplied or come
 *   from intermediate hops and are not trusted as the origin client IP.
 *
 *   This header extraction is NOT universally trustworthy outside this single-proxy
 *   append topology. If the deployment adds another proxy/CDN tier or uses a
 *   proxy that prepends rather than appends client IPs, this helper must be
 *   re-evaluated.
 *
 * Fallback: when `x-forwarded-for` is absent or yields no non-empty tokens,
 *   the base key defaults to `"anonymous"` so callers without an observed IP
 *   share a conservative fallback bucket.
 */
export function resolveCallerKey(request: NextRequest, prefix?: string): string {
  const forwarded = request.headers.get("x-forwarded-for");
  let baseKey = "anonymous";

  if (forwarded) {
    const tokens = forwarded
      .split(",")
      .map((segment) => segment.trim())
      .filter(Boolean);
    if (tokens.length > 0) {
      baseKey = tokens[tokens.length - 1];
    }
  }

  return prefix ? `${prefix}:${baseKey}` : baseKey;
}
