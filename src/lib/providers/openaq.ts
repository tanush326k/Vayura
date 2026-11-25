/**
 * VAYURA — Air Quality Intelligence Platform
 * src/lib/providers/openaq.ts
 *
 * OpenAQ API v3 client adapter.
 * Handles location discovery, station metadata, and real-time physical observations.
 *
 * Ground rules:
 * - Real measurements only. Zero data synthesis.
 * - Authenticated with X-API-Key if OPENAQ_API_KEY is configured.
 * - Handles rate limits (HTTP 429), timeouts, and upstream server errors gracefully.
 */

import {
  canonicalizePollutantCode,
  canonicalizeUnit,
  normalizeMeasurement,
} from "../aqi/normalize";
import { PollutantCode, DataQualityStatus } from "../aqi/types";
import {
  GeoCoordinates,
  StationMetadata,
  UnifiedObservation,
} from "../data/types";
import { calculateHaversineDistanceKm } from "../data/geo";

const OPENAQ_BASE_URL = "https://api.openaq.org/v3";
const DEFAULT_TIMEOUT_MS = 20000;

export interface OpenAQLocationResult {
  id: number;
  name: string;
  locality?: string;
  timezone?: string;
  country?: {
    code: string;
    name: string;
  };
  coordinates?: {
    latitude: number;
    longitude: number;
  };
  sensors?: Array<{
    id: number;
    name: string;
    parameter?: {
      id: number;
      name: string;
      units: string;
      displayName?: string;
    };
  }>;
  datetimeLast?: {
    utc: string;
    local: string;
  };
}

export interface OpenAQLatestMeasurement {
  coordinates?: {
    latitude: number;
    longitude: number;
  };
  datetime?: {
    utc: string;
    local: string;
  };
  parameter?: {
    id: number;
    name: string;
    units: string;
    displayName?: string;
  };
  value: number;
  period?: {
    label?: string;
    interval?: string;
  };
  sensorId?: number;
}

export class OpenAQAdapter {
  private baseUrl: string;
  private apiKey?: string;
  private timeoutMs: number;

  constructor(options?: { baseUrl?: string; apiKey?: string; timeoutMs?: number }) {
    this.baseUrl = options?.baseUrl ?? OPENAQ_BASE_URL;
    this.apiKey = options?.apiKey ?? process.env.OPENAQ_API_KEY;
    this.timeoutMs = options?.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  }

  private getHeaders(): Record<string, string> {
    const headers: Record<string, string> = {
      Accept: "application/json",
      "User-Agent": "Vayura-EverydayAirIntelligence/1.0",
    };
    if (this.apiKey) {
      headers["X-API-Key"] = this.apiKey;
    }
    return headers;
  }

  /**
   * Helper fetch with timeout and structured error handling.
   */
  private async fetchWithTimeout(url: string): Promise<Response> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeoutMs);

    try {
      const response = await fetch(url, {
        headers: this.getHeaders(),
        signal: controller.signal,
      });

      if (response.status === 429) {
        throw new Error("OpenAQ API rate limit exceeded (HTTP 429)");
      }

      if (!response.ok) {
        throw new Error(
          `OpenAQ API request failed with status ${response.status}: ${response.statusText}`
        );
      }

      return response;
    } catch (err: unknown) {
      if (err instanceof Error && err.name === "AbortError") {
        throw new Error(`OpenAQ API request timed out after ${this.timeoutMs}ms`);
      }
      throw err;
    } finally {
      clearTimeout(timeoutId);
    }
  }

  /**
   * Discovers monitoring locations near the given coordinates within radius.
   *
   * @param center Latitude and longitude of query location
   * @param radiusKm Radius in kilometers (converted to meters for OpenAQ v3)
   */
  async getNearbyLocations(
    center: GeoCoordinates,
    radiusKm: number = 25
  ): Promise<StationMetadata[]> {
    const radiusMeters = Math.min(100000, Math.max(1000, Math.round(radiusKm * 1000)));
    const url = `${this.baseUrl}/locations?coordinates=${center.latitude},${center.longitude}&radius=${radiusMeters}&limit=20`;

    const response = await this.fetchWithTimeout(url);
    const json = await response.json();

    const results: OpenAQLocationResult[] = json.results || [];

    const stations: StationMetadata[] = results
      .filter((loc) => loc.coordinates?.latitude && loc.coordinates?.longitude)
      .map((loc) => {
        const coords: GeoCoordinates = {
          latitude: loc.coordinates!.latitude,
          longitude: loc.coordinates!.longitude,
        };

        const distanceKm = calculateHaversineDistanceKm(center, coords) ?? undefined;

        // Extract monitored pollutants
        const monitored: PollutantCode[] = [];
        if (Array.isArray(loc.sensors)) {
          for (const s of loc.sensors) {
            const pCode = canonicalizePollutantCode(s.parameter?.name || s.name);
            if (pCode && !monitored.includes(pCode)) {
              monitored.push(pCode);
            }
          }
        }

        return {
          id: String(loc.id),
          name: loc.name || `Station ${loc.id}`,
          provider: "OpenAQ",
          coordinates: coords,
          distanceKm,
          city: loc.locality || undefined,
          country: loc.country?.code || "IN",
          pollutantsMonitored: monitored,
          lastUpdated: loc.datetimeLast?.utc || undefined,
          attribution: {
            name: "OpenAQ Community Platform",
            provider: "OpenAQ",
            url: `https://openaq.org/locations/${loc.id}`,
            license: "Open Data Commons Open Database License (ODbL)",
          },
        };
      });

    // Sort by proximity
    stations.sort((a, b) => (a.distanceKm ?? Infinity) - (b.distanceKm ?? Infinity));
    return stations;
  }

  /**
   * Fetches latest measurements for a specific location ID.
   */
  async getLatestMeasurements(locationId: string): Promise<UnifiedObservation[]> {
    const url = `${this.baseUrl}/locations/${locationId}/latest`;
    const response = await this.fetchWithTimeout(url);
    const json = await response.json();

    const results: OpenAQLatestMeasurement[] = json.results || [];
    const observations: UnifiedObservation[] = [];
    const nowMs = Date.now();
    const STALE_THRESHOLD_MS = 24 * 60 * 60 * 1000; // 24 hours

    for (const item of results) {
      const pName = item.parameter?.name;
      if (!pName) continue;

      const pCode = canonicalizePollutantCode(pName);
      if (!pCode) continue;

      const unit = canonicalizeUnit(item.parameter?.units || "ug/m3");
      if (!unit) continue;

      // Normalize using Vayura CPCB normalizer
      const normalized = normalizeMeasurement({
        pollutant: pCode,
        concentration: item.value,
        unit,
      });

      if (!normalized) continue;

      const measurementTimestamp = item.datetime?.utc || new Date().toISOString();
      const measurementTimeMs = new Date(measurementTimestamp).getTime();

      // Check if reading is stale
      let qualityStatus: DataQualityStatus = normalized.qualityStatus;
      if (nowMs - measurementTimeMs > STALE_THRESHOLD_MS) {
        qualityStatus = "STALE";
      }

      const obs: UnifiedObservation = {
        pollutant: normalized.pollutant,
        concentration: normalized.concentration,
        unit: normalized.standardUnit,
        sourceProvider: "OpenAQ",
        stationId: String(locationId),
        coordinates: item.coordinates
          ? {
              latitude: item.coordinates.latitude,
              longitude: item.coordinates.longitude,
            }
          : undefined,
        measurementTimestamp,
        retrievalTimestamp: new Date().toISOString(),
        dataType: "OBSERVED",
        averagingPeriodHours: normalized.averagingPeriodHours,
        dataAvailabilityHours: normalized.dataAvailabilityHours,
        qualityStatus,
        attribution: {
          name: "OpenAQ Community Platform",
          provider: "OpenAQ",
          url: `https://openaq.org/locations/${locationId}`,
          license: "Open Data Commons Open Database License (ODbL)",
        },
      };

      observations.push(obs);
    }

    return observations;
  }
}

export const defaultOpenAQ = new OpenAQAdapter();
