/**
 * VAYURA — Environmental Intelligence Platform
 * src/lib/api/openmeteoError.ts
 *
 * Shared upstream error classification helper for Open-Meteo backed API routes.
 */

import { NextResponse } from "next/server";

export interface OpenMeteoErrorMessages {
  rateLimit: string;
  timeout: string;
  fallback: string;
}

/**
 * Classifies an Open-Meteo upstream error into a sanitized client JSON response:
 * - HTTP 429 when upstream reports rate limiting (prevents unnecessary client retries)
 * - HTTP 504 when upstream request times out
 * - HTTP 502 for all other upstream or unknown failures
 */
export function openmeteoErrorResponse(
  error: unknown,
  messages: OpenMeteoErrorMessages
): NextResponse {
  const rawMessage = error instanceof Error ? error.message : "";
  const isRateLimit = rawMessage.includes("429");
  const isTimeout = rawMessage.includes("timed out");

  const status = isRateLimit ? 429 : isTimeout ? 504 : 502;
  const clientMessage = isRateLimit
    ? messages.rateLimit
    : isTimeout
      ? messages.timeout
      : messages.fallback;

  return NextResponse.json(
    {
      success: false,
      error: clientMessage,
    },
    { status }
  );
}
