/**
 * VAYURA — Environmental Intelligence Platform
 * src/lib/aqi/useWeather.ts
 */

import type { LocationWeatherPayload } from "@/lib/data/types";
import {
  type CoordFetchConfig,
  type CoordFetchState,
  extractApiErrorMessage,
  isSuccessObject,
  useCachedCoordFetch,
} from "./useCachedCoordFetch";

export type WeatherState = CoordFetchState<LocationWeatherPayload>;

const CLIENT_WX_TTL_MS = 180_000; // 3 minutes

function isWeatherPayload(raw: unknown): raw is LocationWeatherPayload {
  return isSuccessObject(raw) && "current" in raw && Boolean(raw.current);
}

const WEATHER_CONFIG: CoordFetchConfig<LocationWeatherPayload> = {
  cachePrefix: "wx",
  ttlMs: CLIENT_WX_TTL_MS,
  buildUrl: (lat, lon) =>
    `/api/weather?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}`,
  parseResponse: (resOk, raw) => {
    if (!resOk || !isWeatherPayload(raw)) {
      return {
        ok: false,
        error: extractApiErrorMessage(
          raw,
          "Unable to load atmospheric weather context."
        ),
      };
    }
    return { ok: true, data: raw };
  },
  networkError: "Weather context temporarily unavailable.",
};

export function useWeather(
  coords: { lat: number; lon: number } | null,
  refreshToken = 0
): WeatherState {
  return useCachedCoordFetch(coords, refreshToken, WEATHER_CONFIG);
}
