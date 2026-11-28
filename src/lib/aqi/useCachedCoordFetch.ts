/**
 * VAYURA — Environmental Intelligence Platform
 * src/lib/aqi/useCachedCoordFetch.ts
 */

import { useEffect, useRef, useState } from "react";
import { coordCacheKey, getClientCached, setClientCached } from "@/lib/cache/clientSessionCache";

export interface CoordPoint {
  lat: number;
  lon: number;
}

export interface CoordFetchState<T> {
  data: T | null;
  loading: boolean;
  error: string | undefined;
}

export type CoordParseResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };

export interface CoordFetchConfig<T> {
  cachePrefix: string;
  ttlMs: number;
  buildUrl: (lat: number, lon: number) => string;
  parseResponse: (resOk: boolean, raw: unknown) => CoordParseResult<T>;
  networkError: string;
}

export function extractApiErrorMessage(raw: unknown, fallback: string): string {
  if (
    typeof raw === "object" &&
    raw !== null &&
    "error" in raw &&
    typeof raw.error === "string" &&
    raw.error.length > 0
  ) {
    return raw.error;
  }
  return fallback;
}

export function isSuccessObject(
  raw: unknown
): raw is Record<string, unknown> & { success: true; error?: string } {
  return (
    typeof raw === "object" &&
    raw !== null &&
    "success" in raw &&
    raw.success === true
  );
}

/**
 * Shared coordinate-scoped fetch hook with session TTL caching, AbortController
 * cancellation, stale-response guarding, and single 450ms retry for 502/504/network errors.
 */
export function useCachedCoordFetch<T>(
  coords: CoordPoint | null,
  refreshToken: number,
  config: CoordFetchConfig<T>
): CoordFetchState<T> {
  const [state, setState] = useState<CoordFetchState<T>>({
    data: null,
    loading: false,
    error: undefined,
  });

  const inflightKey = useRef<string | null>(null);
  const lastCoordsKey = useRef<string | null>(null);

  const lat = coords?.lat;
  const lon = coords?.lon;

  useEffect(() => {
    if (lat === undefined || lon === undefined) {
      lastCoordsKey.current = null;
      setState({ data: null, loading: false, error: undefined });
      return;
    }

    const cacheKey = coordCacheKey(config.cachePrefix, lat, lon);
    const isSameLocation = lastCoordsKey.current === cacheKey;
    lastCoordsKey.current = cacheKey;

    if (refreshToken === 0) {
      const cached = getClientCached<T>(cacheKey);
      if (cached) {
        setState({ data: cached, loading: false, error: undefined });
        return;
      }
    }

    const key = `${cacheKey}:${refreshToken}`;
    const controller = new AbortController();
    inflightKey.current = key;

    setState((prev) => ({
      data: isSameLocation ? prev.data : null,
      loading: true,
      error: undefined,
    }));

    const url = config.buildUrl(lat, lon);

    const runFetch = async (attempt: number): Promise<void> => {
      try {
        const res = await fetch(url, { signal: controller.signal });
        if ((res.status === 502 || res.status === 504) && attempt === 0) {
          await new Promise((r) => setTimeout(r, 450));
          if (controller.signal.aborted) return;
          return await runFetch(1);
        }

        const json: unknown = await res.json();
        if (inflightKey.current !== key) return;

        const parsed = config.parseResponse(res.ok, json);
        if (!parsed.ok) {
          setState((prev) => ({
            data: isSameLocation ? prev.data : null,
            loading: false,
            error: parsed.error,
          }));
        } else {
          setClientCached(cacheKey, parsed.data, config.ttlMs);
          setState({ data: parsed.data, loading: false, error: undefined });
        }
      } catch (err: unknown) {
        if (controller.signal.aborted) return;
        if (attempt === 0) {
          await new Promise((r) => setTimeout(r, 450));
          if (!controller.signal.aborted) return await runFetch(1);
        }
        const message =
          err instanceof Error && err.message !== "Failed to fetch"
            ? err.message
            : config.networkError;
        setState((prev) => ({
          data: isSameLocation ? prev.data : null,
          loading: false,
          error: message,
        }));
      }
    };

    void runFetch(0);

    return () => {
      controller.abort();
    };
  }, [lat, lon, refreshToken, config]);

  return state;
}
