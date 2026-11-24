/**
 * VAYURA — Air Quality Intelligence Platform
 * src/lib/data/types.ts
 *
 * Unified environmental data model, schemas, and API request contracts.
 * Strictly separates real ground observations from model forecasts.
 */

import { z } from "zod";
import {
  DataQualityStatus,
  EnvironmentalDataType,
  EnvironmentalDataTypeSchema,
  PollutantCode,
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
  measurementTimestamp: z.string(), // ISO 8601
  retrievalTimestamp: z.string(), // ISO 8601
  dataType: z.literal("OBSERVED"),
  averagingPeriodHours: z.number().positive().nullable(),
  dataAvailabilityHours: z.number().nonnegative().nullable(),
  qualityStatus: QualityStatusSchema,
  attribution: DataAttributionSchema.optional(),
});

export type UnifiedObservation = z.infer<typeof UnifiedObservationSchema>;

/**
 * Metadata for a physical air quality monitoring station.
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
  lastUpdated: z.string().optional(), // ISO 8601
  attribution: DataAttributionSchema.optional(),
});

export type StationMetadata = z.infer<typeof StationMetadataSchema>;

// ============================================================================
// Forecast Types (Strictly separated from observations)
// ============================================================================

/**
 * Single hourly forecast record.
 */
export const HourlyForecastEntrySchema = z.object({
  timestamp: z.string(), // ISO 8601
  pollutants: z.record(PollutantCodeSchema, z.number().nullable()),
  units: z.record(PollutantCodeSchema, z.enum(["ug/m3", "mg/m3"])),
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

// ============================================================================
// API Request Validation Schemas
// ============================================================================

/**
 * Query schema for /api/stations.
 */
export const StationsQuerySchema = z.object({
  lat: z.coerce
    .number()
    .min(-90, "Latitude must be between -90 and 90")
    .max(90, "Latitude must be between -90 and 90"),
  lon: z.coerce
    .number()
    .min(-180, "Longitude must be between -180 and 180")
    .max(180, "Longitude must be between -180 and 180"),
  radius: z.coerce
    .number()
    .positive("Radius must be positive")
    .max(100, "Maximum search radius is 100 km")
    .default(25),
});

export type StationsQuery = z.infer<typeof StationsQuerySchema>;

/**
 * Query schema for /api/air-quality.
 * Supports querying by coordinates (lat, lon) OR by specific stationId.
 */
export const AirQualityQuerySchema = z
  .object({
    lat: z.coerce.number().min(-90).max(90).optional(),
    lon: z.coerce.number().min(-180).max(180).optional(),
    stationId: z.string().trim().min(1).optional(),
    radius: z.coerce.number().positive().max(100).default(25).optional(),
  })
  .refine(
    (data) => {
      const hasCoords = data.lat !== undefined && data.lon !== undefined;
      const hasStation = data.stationId !== undefined && data.stationId.length > 0;
      return hasCoords || hasStation;
    },
    {
      message: "Either stationId or both lat and lon coordinates must be provided",
    }
  );

export type AirQualityQuery = z.infer<typeof AirQualityQuerySchema>;

/**
 * Query schema for /api/forecast.
 */
export const ForecastQuerySchema = z.object({
  lat: z.coerce
    .number()
    .min(-90, "Latitude must be between -90 and 90")
    .max(90, "Latitude must be between -90 and 90"),
  lon: z.coerce
    .number()
    .min(-180, "Longitude must be between -180 and 180")
    .max(180, "Longitude must be between -180 and 180"),
  days: z.coerce
    .number()
    .int("Days must be an integer")
    .min(1, "Forecast days must be at least 1")
    .max(7, "Forecast days cannot exceed 7")
    .default(2),
});

export type ForecastQuery = z.infer<typeof ForecastQuerySchema>;
