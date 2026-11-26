/**
 * VAYURA — Environmental Intelligence Platform
 * src/lib/aqi/useAirQuality.ts
 */

import { useEffect, useRef, useState } from "react";
import type { LocationAirQualityPayload } from "@/lib/data/types";
import { coordCacheKey, getClientCached, setClientCached } from "@/lib/cache/clientSessionCache";

export interface AirQualityCoords {
  lat: number;
  lon: number;
}

export interface AirQualityState {
  data: LocationAirQualityPayload | null;
  loading: boolean;
  error: string | undefined;
}

const CLIENT_AQ_TTL_MS = 180_000; // 3 minutes

export function useAirQuality(
  coords: AirQualityCoords | null,
  refreshToken = 0
): AirQualityState {
  const [state, setState] = useState<AirQualityState>({
    data: null,
    loading: false,
    error: undefined,
  });

  const inflightKey = useRef<string | null>(null);
  const lastCoordsKey = useRef<string | null>(null);

  useEffect(() => {
    if (!coords) {
      lastCoordsKey.current = null;
      setState({ data: null, loading: false, error: undefined });
      return;
    }

    const cacheKey = coordCacheKey("aq", coords.lat, coords.lon);
    const isSameLocation = lastCoordsKey.current === cacheKey;
    lastCoordsKey.current = cacheKey;

    if (refreshToken === 0) {
      const cached = getClientCached<LocationAirQualityPayload>(cacheKey);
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

    const url = `/api/air-quality?lat=${encodeURIComponent(coords.lat)}&lon=${encodeURIComponent(coords.lon)}`;

    const runFetch = async (attempt: number): Promise<void> => {
      try {
        const res = await fetch(url, { signal: controller.signal });
        if ((res.status === 502 || res.status === 504) && attempt === 0) {
          await new Promise((r) => setTimeout(r, 450));
          if (controller.signal.aborted) return;
          return await runFetch(1);
        }

        const json = (await res.json()) as LocationAirQualityPayload & { error?: string };
        if (inflightKey.current !== key) return;

        if (!res.ok || !json.success || !json.aqi) {
          setState((prev) => ({
            data: isSameLocation ? prev.data : null,
            loading: false,
            error: json.error ?? "Unable to retrieve air quality data for this location.",
          }));
        } else {
          setClientCached(cacheKey, json, CLIENT_AQ_TTL_MS);
          setState({ data: json, loading: false, error: undefined });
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
            : "Network error while loading air quality data. Please try again.";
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
  }, [coords?.lat, coords?.lon, refreshToken]); // eslint-disable-line react-hooks/exhaustive-deps

  return state;
}
