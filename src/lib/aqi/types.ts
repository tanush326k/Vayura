/**
 * VAYURA — Air Quality Intelligence Platform
 * src/lib/aqi/types.ts
 *
 * Strongly-typed definitions and schemas for the Indian CPCB AQI Engine
 * and environmental measurement normalizations.
 */

import { z } from "zod";

/**
 * The 8 standard pollutants defined under the Indian National Air Quality Index (NAQI).
 */
export const PollutantCodeSchema = z.enum([
  "PM25",
  "PM10",
  "NO2",
  "SO2",
  "CO",
  "O3",
  "NH3",
  "PB",
]);

export type PollutantCode = z.infer<typeof PollutantCodeSchema>;

/**
 * Human-readable display labels and metadata for NAQI pollutants.
 *
 * NOTE: The pollutant averaging period (e.g. 8-hour for CO and O3; 24-hour for PM2.5, PM10, etc.)
 * is the time window over which concentration averages are calculated.
 *
 * In contrast, the minimum data availability requirement specifies the minimum duration
 * of valid monitoring data needed in a 24-hour cycle to compute a valid sub-index.
 * As per official CPCB documentation (How_AQI_Calculated.pdf), a minimum of 16 hours of data
 * is necessary for calculating the sub-index for each pollutant.
 */
export interface PollutantMetadata {
  readonly code: PollutantCode;
  readonly name: string;
  readonly formula: string;
  readonly standardUnit: "ug/m3" | "mg/m3";
  readonly standardAveragingPeriod: "24h" | "8h" | "1h";
  readonly minDataAvailabilityHours: number; // Minimum hours of monitoring data required in a 24h cycle
}

export const POLLUTANT_REGISTRY: Record<PollutantCode, PollutantMetadata> = {
  PM25: {
    code: "PM25",
    name: "Particulate Matter 2.5",
    formula: "PM2.5",
    standardUnit: "ug/m3",
    standardAveragingPeriod: "24h",
    minDataAvailabilityHours: 16, // Official CPCB requirement: >= 16h of 24h
  },
  PM10: {
    code: "PM10",
    name: "Particulate Matter 10",
    formula: "PM10",
    standardUnit: "ug/m3",
    standardAveragingPeriod: "24h",
    minDataAvailabilityHours: 16,
  },
  NO2: {
    code: "NO2",
    name: "Nitrogen Dioxide",
    formula: "NO₂",
    standardUnit: "ug/m3",
    standardAveragingPeriod: "24h",
    minDataAvailabilityHours: 16,
  },
  SO2: {
    code: "SO2",
    name: "Sulfur Dioxide",
    formula: "SO₂",
    standardUnit: "ug/m3",
    standardAveragingPeriod: "24h",
    minDataAvailabilityHours: 16,
  },
  CO: {
    code: "CO",
    name: "Carbon Monoxide",
    formula: "CO",
    standardUnit: "mg/m3", // CPCB defines CO in mg/m3
    standardAveragingPeriod: "8h", // Moving 8h average window
    minDataAvailabilityHours: 16, // CPCB requires >= 16h of data across the day to declare daily sub-index
  },
  O3: {
    code: "O3",
    name: "Ozone",
    formula: "O₃",
    standardUnit: "ug/m3",
    standardAveragingPeriod: "8h", // Moving 8h average window (1h for peak levels > 200 µg/m³)
    minDataAvailabilityHours: 16, // CPCB requires >= 16h of data across the day to declare daily sub-index
  },
  NH3: {
    code: "NH3",
    name: "Ammonia",
    formula: "NH₃",
    standardUnit: "ug/m3",
    standardAveragingPeriod: "24h",
    minDataAvailabilityHours: 16,
  },
  PB: {
    code: "PB",
    name: "Lead",
    formula: "Pb",
    standardUnit: "ug/m3",
    standardAveragingPeriod: "24h",
    minDataAvailabilityHours: 16,
  },
};

/**
 * Official Indian CPCB NAQI Categories.
 */
export const AQICategorySchema = z.enum([
  "Good",
  "Satisfactory",
  "Moderate",
  "Poor",
  "Very Poor",
  "Severe",
]);

export type AQICategory = z.infer<typeof AQICategorySchema>;

export interface AQICategoryDetails {
  readonly category: AQICategory;
  readonly aqiLow: number;
  readonly aqiHigh: number;
  readonly colorHex: string;
  readonly healthImpact: string;
}

export const CPCB_CATEGORIES: Record<AQICategory, AQICategoryDetails> = {
  Good: {
    category: "Good",
    aqiLow: 0,
    aqiHigh: 50,
    colorHex: "#009966",
    healthImpact: "Minimal impact",
  },
  Satisfactory: {
    category: "Satisfactory",
    aqiLow: 51,
    aqiHigh: 100,
    colorHex: "#58A637",
    healthImpact: "Minor breathing discomfort to sensitive people",
  },
  Moderate: {
    category: "Moderate",
    aqiLow: 101,
    aqiHigh: 200,
    colorHex: "#FFDE33",
    healthImpact: "Breathing discomfort to the people with lungs, asthma and heart diseases",
  },
  Poor: {
    category: "Poor",
    aqiLow: 201,
    aqiHigh: 300,
    colorHex: "#FF9933",
    healthImpact: "Breathing discomfort to most people on prolonged exposure",
  },
  "Very Poor": {
    category: "Very Poor",
    aqiLow: 301,
    aqiHigh: 400,
    colorHex: "#CC0033",
    healthImpact: "Respiratory illness on prolonged exposure",
  },
  Severe: {
    category: "Severe",
    aqiLow: 401,
    aqiHigh: 500,
    colorHex: "#7E0023",
    healthImpact: "Affects healthy people and seriously impacts those with existing diseases",
  },
};

/**
 * Environmental Data Source Classification.
 */
export const EnvironmentalDataTypeSchema = z.enum([
  "OBSERVED", // Ground station observation (e.g. CPCB CAAQMS / SAFAR)
  "FORECAST", // Numerical meteorological or chemical model forecast (e.g. Open-Meteo)
  "ESTIMATED", // Spatially interpolated or estimated from satellite / model
]);

export type EnvironmentalDataType = z.infer<typeof EnvironmentalDataTypeSchema>;

/**
 * Data Quality Review Status.
 *
 * Ensures extreme values are retained and flagged for review with full traceability,
 * rather than silently discarded without audit history.
 */
export type DataQualityStatus =
  | "VALID" // Standard plausible ambient range
  | "PLAUSIBLE_SEVERE" // Extreme but real-world observed (e.g. severe smog episode)
  | "SUSPICIOUS_EXTREME" // Beyond typical physical thresholds; flagged for quality review
  | "STALE"; // Sensor timestamp exceeds freshness threshold (> 24 hours)

/**
 * Accepted input concentration units.
 */
export type PollutantInputUnit = "ug/m3" | "mg/m3" | "ppm" | "ppb";

/**
 * Raw or pre-normalized measurement input for a single pollutant.
 */
export interface RawPollutantMeasurement {
  pollutant: PollutantCode | string;
  concentration: number | null | undefined;
  unit: PollutantInputUnit | string;
  averagingPeriodHours?: number | null;
  dataAvailabilityHours?: number | null; // Valid hours of monitoring data collected over 24h cycle
}

/**
 * Normalized pollutant reading in CPCB standard units.
 */
export interface NormalizedPollutantReading {
  pollutant: PollutantCode;
  concentration: number; // In CPCB standard unit
  standardUnit: "ug/m3" | "mg/m3";
  averagingPeriodHours: number | null;
  dataAvailabilityHours: number | null;
  isDataAvailabilityValid: boolean; // true only when known availability meets the CPCB minimum
  qualityStatus: DataQualityStatus;
  isExtremeValue: boolean;
  qualityNotes?: string;
  rawInput: {
    concentration: number;
    unit: string;
  };
}

/**
 * Result of calculating the sub-index for a single pollutant.
 */
export interface SubIndexResult {
  pollutant: PollutantCode;
  concentration: number;
  standardUnit: "ug/m3" | "mg/m3";
  subIndex: number; // Integer rounded as per CPCB NAQI
  exactSubIndex: number; // Unrounded floating point for auditability
  category: AQICategory;
  colorHex: string;
  breakpoint: {
    concLow: number;
    concHigh: number;
    indexLow: number;
    indexHigh: number;
  };
  isClamped: boolean; // True if concentration exceeded maximum defined breakpoint (capped at 500)
  qualityStatus: DataQualityStatus;
}

/**
 * Status of overall AQI calculation.
 */
export type AQICalculationStatus =
  | "SUCCESS" // Overall AQI successfully computed
  | "INSUFFICIENT_POLLUTANTS" // Less than 3 valid pollutants available
  | "MISSING_PARTICULATE" // Neither PM2.5 nor PM10 is available
  | "INSUFFICIENT_DATA_AVAILABILITY" // Data availability fell below 16h requirement
  | "INSUFFICIENT_MEASUREMENT_METADATA" // Missing or incompatible averaging period or data availability metadata
  | "INVALID_INPUT"; // Malformed or negative input values

/**
 * Complete CPCB AQI Engine output.
 */
export interface CPCBAQIResult {
  status: AQICalculationStatus;
  aqi: number | null; // CPCB AQI = max(subIndices)
  category: AQICategory | null;
  dominantPollutant: PollutantCode | null;
  dominantPollutants: PollutantCode[]; // Handles ties where multiple share maximum sub-index
  subIndices: Partial<Record<PollutantCode, SubIndexResult>>;
  availablePollutantsCount: number;
  hasRequiredParticulate: boolean; // PM2.5 or PM10 present
  meetsMinimumCriteria: boolean; // >= 3 pollutants and at least one PM
  hasFlaggedReadings: boolean; // True if any reading has SUSPICIOUS_EXTREME flag
  flaggedPollutants: PollutantCode[];
  dataType: EnvironmentalDataType;
  timestamp: string; // ISO 8601
  message: string;
  calculationLog: string[];
}
