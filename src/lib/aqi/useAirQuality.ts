/**
 * VAYURA — Environmental Intelligence Platform
 * src/lib/aqi/useAirQuality.ts
 */

import type { LocationAirQualityPayload } from "@/lib/data/types";
import {
  type CoordFetchConfig,
  type CoordFetchState,
  type CoordPoint,
  extractApiErrorMessage,
  isSuccessObject,
  useCachedCoordFetch,
} from "./useCachedCoordFetch";

export type AirQualityCoords = CoordPoint;
export type AirQualityState = CoordFetchState<LocationAirQualityPayload>;

const CLIENT_AQ_TTL_MS = 180_000; // 3 minutes

function isAirQualityPayload(raw: unknown): raw is LocationAirQualityPayload {
  return isSuccessObject(raw) && "aqi" in raw && Boolean(raw.aqi);
}

const AIR_QUALITY_CONFIG: CoordFetchConfig<LocationAirQualityPayload> = {
  cachePrefix: "aq",
  ttlMs: CLIENT_AQ_TTL_MS,
  buildUrl: (lat, lon) =>
    `/api/air-quality?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}`,
  parseResponse: (resOk, raw) => {
    if (!resOk || !isAirQualityPayload(raw)) {
      return {
        ok: false,
        error: extractApiErrorMessage(
          raw,
          "Unable to retrieve air quality data for this location."
        ),
      };
    }
    return { ok: true, data: raw };
  },
  networkError: "Network error while loading air quality data. Please try again.",
};

export function useAirQuality(
  coords: AirQualityCoords | null,
  refreshToken = 0
): AirQualityState {
  return useCachedCoordFetch(coords, refreshToken, AIR_QUALITY_CONFIG);
}
