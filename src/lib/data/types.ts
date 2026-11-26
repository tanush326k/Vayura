/**
 * VAYURA — Air Quality Intelligence Platform
 * src/lib/data/types.ts
 *
 * Unified environmental data model, schemas, and API request contracts.
 * Strictly separates model-derived current estimates, forecasts, and ground observations.
 */

import { z } from "zod";
import {
  CPCBAQIResult,
  PollutantCodeSchema,
} from "../aqi/types";

// ============================================================================
// Core Measurement & Observation Types
// ============================================================================

export const QualityStatusSchema = z.enum([
  "VALID",
  "PLAUSIBLE_SEVERE",
  "SUSPICIOUS_EXTREME",
  "STALE",
]);

export type UnifiedQualityStatus = z.infer<typeof QualityStatusSchema>;

/**
 * Standard data attribution block ensuring legal and scientific compliance.
 */
export const DataAttributionSchema = z.object({
  name: z.string(),
  provider: z.string(),
  url: z.string().url().optional(),
  license: z.string().optional(),
  disclaimer: z.string().optional(),
});

export type DataAttribution = z.infer<typeof DataAttributionSchema>;

/**
 * Geographic coordinate pair.
 */
export const GeoCoordinatesSchema = z.object({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
});

export type GeoCoordinates = z.infer<typeof GeoCoordinatesSchema>;

/**
 * Unified single pollutant observation from a physical ground monitoring station.
 */
export const UnifiedObservationSchema = z.object({
  pollutant: PollutantCodeSchema,
  concentration: z.number(),
  unit: z.enum(["ug/m3", "mg/m3"]),
  sourceProvider: z.string(),
  stationId: z.string().optional(),
  stationName: z.string().optional(),
  coordinates: GeoCoordinatesSchema.optional(),
  measurementTimestamp: z.string(),
  retrievalTimestamp: z.string(),
  dataType: z.literal("OBSERVED"),
  averagingPeriodHours: z.number().positive().nullable(),
  dataAvailabilityHours: z.number().nonnegative().nullable(),
  qualityStatus: QualityStatusSchema,
  attribution: DataAttributionSchema.optional(),
});

export type UnifiedObservation = z.infer<typeof UnifiedObservationSchema>;

/**
 * Metadata for an optional physical monitoring station (if separately queried).
 */
export const StationMetadataSchema = z.object({
  id: z.string(),
  name: z.string(),
  provider: z.string(),
  coordinates: GeoCoordinatesSchema,
  distanceKm: z.number().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  country: z.string().default("IN"),
  pollutantsMonitored: z.array(PollutantCodeSchema),
  lastUpdated: z.string().optional(),
  attribution: DataAttributionSchema.optional(),
});

export type StationMetadata = z.infer<typeof StationMetadataSchema>;

// ============================================================================
// Forecast & Model Air Quality Types
// ============================================================================

/**
 * Single hourly forecast record.
 */
export const HourlyForecastEntrySchema = z.object({
  timestamp: z.string(),
  pollutants: z.record(PollutantCodeSchema, z.number().nullable()),
  units: z.record(PollutantCodeSchema, z.enum(["ug/m3", "mg/m3"])),
  usAqi: z.number().nullable().optional(),
  europeanAqi: z.number().nullable().optional(),
  uvIndex: z.number().nullable().optional(),
  dataType: z.literal("FORECAST"),
});

export type HourlyForecastEntry = z.infer<typeof HourlyForecastEntrySchema>;

/**
 * Unified air quality forecast payload.
 */
export const UnifiedForecastResponseSchema = z.object({
  provider: z.string(),
  model: z.string().optional(),
  coordinates: GeoCoordinatesSchema,
  retrievalTimestamp: z.string(),
  dataType: z.literal("FORECAST"),
  forecastDays: z.number().int().positive(),
  hourly: z.array(HourlyForecastEntrySchema),
  attribution: DataAttributionSchema,
});

export type UnifiedForecastResponse = z.infer<typeof UnifiedForecastResponseSchema>;

/**
 * Current instantaneous atmospheric model snapshot for a location.
 */
export interface CurrentModelSnapshot {
  timestamp: string;
  usAqi: number | null;
  europeanAqi: number | null;
  uvIndex: number | null;
  dust: number | null;
  pollutants: Partial<Record<z.infer<typeof PollutantCodeSchema>, number>>;
  units: Partial<Record<z.infer<typeof PollutantCodeSchema>, "ug/m3" | "mg/m3">>;
  dataType: "ESTIMATED";
}

/**
 * Single recent hourly atmospheric model point (trailing up to 24h).
 */
export interface RecentHourlyAirEntry {
  timestamp: string;
  pollutants: Partial<Record<z.infer<typeof PollutantCodeSchema>, number>>;
  units: Partial<Record<z.infer<typeof PollutantCodeSchema>, "ug/m3" | "mg/m3">>;
  dataType: "ESTIMATED";
}

/**
 * Complete location-based air quality intelligence payload returned by GET /api/air-quality.
 */
export interface LocationAirQualityPayload {
  success: boolean;
  dataType: "ESTIMATED";
  provider: string;
  model: string;
  coordinates: GeoCoordinates;
  timezone?: string;
  elevation?: number;
  retrievalTimestamp: string;
  current: CurrentModelSnapshot;
  recentHourly?: RecentHourlyAirEntry[];
  aqi: CPCBAQIResult;
  attribution: DataAttribution;
}

/**
 * Current weather & atmospheric stability snapshot from Open-Meteo Weather API.
 */
export interface CurrentWeatherSnapshot {
  timestamp: string;
  temperatureC: number | null;
  apparentTemperatureC: number | null;
  relativeHumidityPct: number | null;
  windSpeedKmh: number | null;
  windDirectionDeg: number | null;
  surfacePressureHpa: number | null;
  cloudCoverPct: number | null;
  visibilityMeters: number | null;
  boundaryLayerHeightM: number | null;
  weatherCode: number | null;
  weatherLabel: string;
  dataType: "ESTIMATED";
}

export interface HourlyWeatherEntry {
  timestamp: string;
  temperatureC: number | null;
  relativeHumidityPct: number | null;
  windSpeedKmh: number | null;
  boundaryLayerHeightM: number | null;
  dataType: "FORECAST";
}

export interface LocationWeatherPayload {
  success: boolean;
  dataType: "ESTIMATED";
  provider: string;
  coordinates: GeoCoordinates;
  timezone?: string;
  retrievalTimestamp: string;
  current: CurrentWeatherSnapshot;
  hourly: HourlyWeatherEntry[];
  attribution: DataAttribution;
}

/**
 * Geocoding search candidate returned by GET /api/geocode.
 */
export interface GeocodeLocationResult {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  country?: string;
  countryCode?: string;
  admin1?: string;
  elevation?: number;
  timezone?: string;
}

// ============================================================================
// API Request Validation Schemas
// ============================================================================

/**
 * Query schema for /api/air-quality.
 * Location-first: requires both lat and lon coordinates.
 */
export const AirQualityQuerySchema = z.object({
  lat: z.preprocess(
    (val) => (val === null || val === "" || val === undefined ? undefined : Number(val)),
    z
      .number({ required_error: "Latitude is required" })
      .min(-90, "Latitude must be between -90 and 90")
      .max(90, "Latitude must be between -90 and 90")
  ),
  lon: z.preprocess(
    (val) => (val === null || val === "" || val === undefined ? undefined : Number(val)),
    z
      .number({ required_error: "Longitude is required" })
      .min(-180, "Longitude must be between -180 and 180")
      .max(180, "Longitude must be between -180 and 180")
  ),
});

export type AirQualityQuery = z.infer<typeof AirQualityQuerySchema>;

/**
 * Query schema for /api/forecast.
 */
export const ForecastQuerySchema = z.object({
  lat: z.preprocess(
    (val) => (val === null || val === "" || val === undefined ? undefined : Number(val)),
    z
      .number({ required_error: "Latitude is required" })
      .min(-90, "Latitude must be between -90 and 90")
      .max(90, "Latitude must be between -90 and 90")
  ),
  lon: z.preprocess(
    (val) => (val === null || val === "" || val === undefined ? undefined : Number(val)),
    z
      .number({ required_error: "Longitude is required" })
      .min(-180, "Longitude must be between -180 and 180")
      .max(180, "Longitude must be between -180 and 180")
  ),
  days: z.preprocess(
    (val) => (val === null || val === "" || val === undefined ? 2 : Number(val)),
    z
      .number()
      .int("Days must be an integer")
      .min(1, "Forecast days must be at least 1")
      .max(7, "Forecast days cannot exceed 7")
      .default(2)
  ),
});

export type ForecastQuery = z.infer<typeof ForecastQuerySchema>;
