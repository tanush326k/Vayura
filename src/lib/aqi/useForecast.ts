/**
 * VAYURA — Air Quality Intelligence Platform
 * src/lib/aqi/useForecast.ts
 *
 * React hook that fetches the hourly air quality forecast for a given
 * coordinate pair from GET /api/forecast?lat=…&lon=…&days=2.
 *
 * Returns the raw UnifiedForecastResponse; no AQI calculations on the client.
 *
 * Data-quality guardrails:
 * - Forecast data is strictly typed as dataType: "FORECAST".
 * - Loading, error, and absent-coordinate states are explicitly represented.
 * - Stale responses (from superseded coordinate pairs) are discarded.
 * - Requests are cancelled when coordinates change or the component unmounts.
 */

import { useEffect, useRef, useState } from "react";
import type { UnifiedForecastResponse } from "@/lib/data/types";

export interface ForecastState {
  data: UnifiedForecastResponse | null;
  loading: boolean;
  error: string | undefined;
}

export interface ForecastCoords {
  lat: number;
  lon: number;
}

/**
 * Fetches a 2-day hourly forecast for the given coordinates.
 * Pass `null` to suppress fetching (e.g. before location is known).
 */
export function useForecast(coords: ForecastCoords | null): ForecastState {
  const [state, setState] = useState<ForecastState>({
    data: null,
    loading: false,
    error: undefined,
  });

  // Track the coordinate key for the in-flight request so stale responses
  // from superseded fetches are dropped.
  const inflightKey = useRef<string | null>(null);

  useEffect(() => {
    if (!coords) {
      setState({ data: null, loading: false, error: undefined });
      return;
    }

    const key = `${coords.lat}:${coords.lon}`;
    const controller = new AbortController();
    inflightKey.current = key;

    setState({ data: null, loading: true, error: undefined });

    const url = `/api/forecast?lat=${encodeURIComponent(coords.lat)}&lon=${encodeURIComponent(coords.lon)}&days=2`;

    fetch(url, { signal: controller.signal })
      .then((res) => res.json())
      .then(
        (json: { success: boolean; error?: string } & Partial<UnifiedForecastResponse>) => {
          if (inflightKey.current !== key) return; // superseded

          if (!json.success) {
            setState({
              data: null,
              loading: false,
              error: json.error ?? "Failed to load forecast.",
            });
          } else {
            // Reconstruct UnifiedForecastResponse from the spread response.
            const { success: _s, error: _e, ...rest } = json as Record<string, unknown>;
            setState({
              data: rest as unknown as UnifiedForecastResponse,
              loading: false,
              error: undefined,
            });
          }
        }
      )
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setState({
          data: null,
          loading: false,
          error: err instanceof Error ? err.message : "An unexpected error occurred.",
        });
      });

    return () => {
      controller.abort();
    };
  }, [coords?.lat, coords?.lon]); // eslint-disable-line react-hooks/exhaustive-deps

  return state;
}
