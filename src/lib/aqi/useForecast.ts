/**
 * VAYURA — Environmental Intelligence Platform
 * src/lib/aqi/useForecast.ts
 */

import { useEffect, useRef, useState } from "react";
import type { UnifiedForecastResponse } from "@/lib/data/types";
import { coordCacheKey, getClientCached, setClientCached } from "@/lib/cache/clientSessionCache";

export interface ForecastState {
  data: UnifiedForecastResponse | null;
  loading: boolean;
  error: string | undefined;
}

export interface ForecastCoords {
  lat: number;
  lon: number;
}

const CLIENT_FC_TTL_MS = 300_000; // 5 minutes

export function useForecast(
  coords: ForecastCoords | null,
  refreshToken = 0
): ForecastState {
  const [state, setState] = useState<ForecastState>({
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

    const cacheKey = coordCacheKey("fc", coords.lat, coords.lon);
    const isSameLocation = lastCoordsKey.current === cacheKey;
    lastCoordsKey.current = cacheKey;

    if (refreshToken === 0) {
      const cached = getClientCached<UnifiedForecastResponse>(cacheKey);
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

    const url = `/api/forecast?lat=${encodeURIComponent(coords.lat)}&lon=${encodeURIComponent(coords.lon)}&days=2`;

    const runFetch = async (attempt: number): Promise<void> => {
      try {
        const res = await fetch(url, { signal: controller.signal });
        if ((res.status === 502 || res.status === 504) && attempt === 0) {
          await new Promise((r) => setTimeout(r, 450));
          if (controller.signal.aborted) return;
          return await runFetch(1);
        }

        const json = (await res.json()) as { success: boolean; error?: string } & Partial<UnifiedForecastResponse>;
        if (inflightKey.current !== key) return;

        if (!res.ok || !json.success) {
          setState((prev) => ({
            data: isSameLocation ? prev.data : null,
            loading: false,
            error: json.error ?? "Failed to load forecast.",
          }));
        } else {
          const { success: _s, error: _e, ...rest } = json as Record<string, unknown>;
          const parsed = rest as unknown as UnifiedForecastResponse;
          setClientCached(cacheKey, parsed, CLIENT_FC_TTL_MS);
          setState({
            data: parsed,
            loading: false,
            error: undefined,
          });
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
              : "Network error while loading forecast.",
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
