/**
 * VAYURA — Environmental Intelligence Platform
 * src/lib/aqi/useForecast.ts
 */

import type { UnifiedForecastResponse } from "@/lib/data/types";
import {
  type CoordFetchConfig,
  type CoordFetchState,
  type CoordPoint,
  extractApiErrorMessage,
  isSuccessObject,
  useCachedCoordFetch,
} from "./useCachedCoordFetch";

export type ForecastState = CoordFetchState<UnifiedForecastResponse>;
export type ForecastCoords = CoordPoint;

const CLIENT_FC_TTL_MS = 300_000; // 5 minutes

type ForecastEnvelope = UnifiedForecastResponse & {
  success: true;
  error?: string;
};

function isForecastEnvelope(raw: unknown): raw is ForecastEnvelope {
  return isSuccessObject(raw);
}

const FORECAST_CONFIG: CoordFetchConfig<UnifiedForecastResponse> = {
  cachePrefix: "fc",
  ttlMs: CLIENT_FC_TTL_MS,
  buildUrl: (lat, lon) =>
    `/api/forecast?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}&days=2`,
  parseResponse: (resOk, raw) => {
    if (!resOk || !isForecastEnvelope(raw)) {
      return {
        ok: false,
        error: extractApiErrorMessage(raw, "Failed to load forecast."),
      };
    }
    const { success: _s, error: _e, ...forecastData } = raw;
    return { ok: true, data: forecastData };
  },
  networkError: "Network error while loading forecast.",
};

export function useForecast(
  coords: ForecastCoords | null,
  refreshToken = 0
): ForecastState {
  return useCachedCoordFetch(coords, refreshToken, FORECAST_CONFIG);
}
