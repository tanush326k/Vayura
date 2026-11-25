/**
 * VAYURA — Air Quality Intelligence Platform
 * src/lib/aqi/useAirQuality.ts
 *
 * React hook that fetches AQI data for a given station from GET /api/air-quality.
 * Returns the raw CPCBAQIResult; no AQI calculation is performed on the client.
 */

import { useEffect, useRef, useState } from 'react';
import type { CPCBAQIResult } from '@/lib/aqi/types';

export interface AirQualityState {
  data: CPCBAQIResult | null;
  loading: boolean;
  error: string | undefined;
}

/**
 * Fetches air quality data for the given stationId.
 * Returns { data, loading, error }.
 *
 * - Cancels in-flight requests when stationId changes or the component unmounts.
 * - Stale responses (from a superseded stationId) are discarded.
 * - No polling; call with a new stationId to refresh.
 */
export function useAirQuality(stationId: string | null): AirQualityState {
  const [state, setState] = useState<AirQualityState>({
    data: null,
    loading: false,
    error: undefined,
  });

  // Track the stationId the in-flight request was issued for.
  const inflight = useRef<string | null>(null);

  useEffect(() => {
    if (!stationId) {
      setState({ data: null, loading: false, error: undefined });
      return;
    }

    const controller = new AbortController();
    inflight.current = stationId;

    setState({ data: null, loading: true, error: undefined });

    const url = `/api/air-quality?stationId=${encodeURIComponent(stationId)}`;

    fetch(url, { signal: controller.signal })
      .then((res) => res.json())
      .then((json: { success: boolean; aqi?: CPCBAQIResult; error?: string }) => {
        // Discard if a newer request has already been issued.
        if (inflight.current !== stationId) return;

        if (!json.success || !json.aqi) {
          setState({
            data: null,
            loading: false,
            error: json.error ?? 'Failed to load air quality data.',
          });
        } else {
          setState({ data: json.aqi, loading: false, error: undefined });
        }
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return; // Expected — do not update state.
        const message =
          err instanceof Error ? err.message : 'An unexpected error occurred.';
        setState({ data: null, loading: false, error: message });
      });

    return () => {
      controller.abort();
    };
  }, [stationId]);

  return state;
}
