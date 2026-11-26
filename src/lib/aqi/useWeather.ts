/**
 * VAYURA — Environmental Intelligence Platform
 * src/lib/aqi/useWeather.ts
 */

import { useEffect, useRef, useState } from "react";
import type { LocationWeatherPayload } from "@/lib/data/types";
import { coordCacheKey, getClientCached, setClientCached } from "@/lib/cache/clientSessionCache";

export interface WeatherState {
  data: LocationWeatherPayload | null;
  loading: boolean;
  error: string | undefined;
}

const CLIENT_WX_TTL_MS = 180_000; // 3 minutes

export function useWeather(
  coords: { lat: number; lon: number } | null,
  refreshToken = 0
): WeatherState {
  const [state, setState] = useState<WeatherState>({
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

    const cacheKey = coordCacheKey("wx", coords.lat, coords.lon);
    const isSameLocation = lastCoordsKey.current === cacheKey;
    lastCoordsKey.current = cacheKey;

    if (refreshToken === 0) {
      const cached = getClientCached<LocationWeatherPayload>(cacheKey);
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

    const url = `/api/weather?lat=${encodeURIComponent(coords.lat)}&lon=${encodeURIComponent(coords.lon)}`;

    const runFetch = async (attempt: number): Promise<void> => {
      try {
        const res = await fetch(url, { signal: controller.signal });
        if ((res.status === 502 || res.status === 504) && attempt === 0) {
          await new Promise((r) => setTimeout(r, 450));
          if (controller.signal.aborted) return;
          return await runFetch(1);
        }

        const json = (await res.json()) as LocationWeatherPayload & { error?: string };
        if (inflightKey.current !== key) return;

        if (!res.ok || !json.success || !json.current) {
          setState((prev) => ({
            data: isSameLocation ? prev.data : null,
            loading: false,
            error: json.error ?? "Unable to load atmospheric weather context.",
          }));
        } else {
          setClientCached(cacheKey, json, CLIENT_WX_TTL_MS);
          setState({ data: json, loading: false, error: undefined });
        }
      } catch (err: unknown) {
        if (controller.signal.aborted) return;
        if (attempt === 0) {
          await new Promise((r) => setTimeout(r, 450));
          if (!controller.signal.aborted) return await runFetch(1);
        }
        setState((prev) => ({
          data: isSameLocation ? prev.data : null,
          loading: false,
          error:
            err instanceof Error && err.message !== "Failed to fetch"
              ? err.message
              : "Weather context temporarily unavailable.",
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
