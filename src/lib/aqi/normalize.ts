/**
 * VAYURA — Air Quality Intelligence Platform
 * src/lib/aqi/normalize.ts
 *
 * Environmental measurement normalization, unit conversions, and data quality classification
 * for Indian CPCB National Air Quality Index (NAQI).
 *
 * Grounded in CPCB technical documentation:
 * - Carbon Monoxide conversion from µg/m³ to mg/m³.
 * - Gaseous volumetric ppm/ppb conversion using standard molar volume.
 * - Multi-tiered data quality classification ensuring extreme readings are flagged
 *   for review rather than silently discarded without traceability.
 */

import {
  DataQualityStatus,
  EnvironmentalDataType,
  NormalizedPollutantReading,
  POLLUTANT_REGISTRY,
  PollutantCode,
  PollutantInputUnit,
  RawPollutantMeasurement,
} from "./types";

/**
 * Molecular weights of gaseous pollutants (g/mol) at standard conditions
 * (25°C, 1 atm, molar volume = 24.45 L).
 */
const MOLECULAR_WEIGHTS: Partial<Record<PollutantCode, number>> = {
  CO: 28.01,
  NO2: 46.01,
  SO2: 64.06,
  O3: 48.0,
  NH3: 17.03,
};

const STANDARD_MOLAR_VOLUME = 24.45; // L/mol at 25°C and 101.325 kPa

/**
 * Plausible severe pollution episode thresholds (e.g. intense winter smog peaks, stubble burning).
 */
const PLAUSIBLE_SEVERE_THRESHOLDS: Record<PollutantCode, number> = {
  PM25: 1000, // µg/m³
  PM10: 2000, // µg/m³
  NO2: 1000, // µg/m³
  SO2: 2000, // µg/m³
  CO: 50, // mg/m³
  O3: 1000, // µg/m³
  NH3: 2000, // µg/m³
  PB: 20, // µg/m³
};

/**
 * Physical sensor plausibility thresholds.
 * Values above these thresholds are retained and flagged as SUSPICIOUS_EXTREME for auditability.
 */
const SUSPICIOUS_EXTREME_THRESHOLDS: Record<PollutantCode, number> = {
  PM25: 5000, // µg/m³
  PM10: 10000, // µg/m³
  NO2: 5000, // µg/m³
  SO2: 5000, // µg/m³
  CO: 200, // mg/m³
  O3: 3000, // µg/m³
  NH3: 5000, // µg/m³
  PB: 100, // µg/m³
};

/**
 * Canonicalizes pollutant string identifiers into standard PollutantCode.
 */
export function canonicalizePollutantCode(input: string): PollutantCode | null {
  if (!input || typeof input !== "string") return null;

  const cleaned = input.trim().toUpperCase().replace(/[\.\-_\s]/g, "");

  switch (cleaned) {
    case "PM25":
    case "PM2.5":
      return "PM25";
    case "PM10":
      return "PM10";
    case "NO2":
      return "NO2";
    case "SO2":
      return "SO2";
    case "CO":
      return "CO";
    case "O3":
    case "OZONE":
      return "O3";
    case "NH3":
      return "NH3";
    case "PB":
    case "LEAD":
      return "PB";
    default:
      return null;
  }
}

/**
 * Canonicalizes unit strings into supported standard input unit format.
 */
export function canonicalizeUnit(input: string): PollutantInputUnit | null {
  if (!input || typeof input !== "string") return null;

  const cleaned = input
    .trim()
    .toLowerCase()
    .replace(/\^3/g, "3")
    .replace(/[³]/g, "3")
    .replace(/[µ]/g, "u")
    .replace(/\s+/g, "");

  if (cleaned === "ug/m3" || cleaned === "ugm3") return "ug/m3";
  if (cleaned === "mg/m3" || cleaned === "mgm3") return "mg/m3";
  if (cleaned === "ppm") return "ppm";
  if (cleaned === "ppb") return "ppb";

  return null;
}

/**
 * Converts a raw concentration to the CPCB standard unit for that pollutant.
 *
 * CPCB Standard Units:
 * - CO: mg/m³
 * - PM2.5, PM10, NO2, SO2, O3, NH3, Pb: µg/m³
 */
export function convertToStandardUnit(
  pollutant: PollutantCode,
  concentration: number,
  inputUnit: PollutantInputUnit
): { concentration: number; standardUnit: "ug/m3" | "mg/m3" } | null {
  if (!Number.isFinite(concentration) || concentration < 0) {
    return null;
  }

  const meta = POLLUTANT_REGISTRY[pollutant];
  if (!meta) return null;

  // Case 1: Carbon Monoxide (Target is mg/m³)
  if (pollutant === "CO") {
    if (inputUnit === "mg/m3") {
      return { concentration, standardUnit: "mg/m3" };
    }
    if (inputUnit === "ug/m3") {
      // OpenWeatherMap returns CO in µg/m³ -> divide by 1000 to get mg/m³
      return { concentration: concentration / 1000, standardUnit: "mg/m3" };
    }
    if (inputUnit === "ppm") {
      // mg/m³ = ppm * (MW / 24.45)
      const mw = MOLECULAR_WEIGHTS.CO!;
      return { concentration: concentration * (mw / STANDARD_MOLAR_VOLUME), standardUnit: "mg/m3" };
    }
    if (inputUnit === "ppb") {
      const mw = MOLECULAR_WEIGHTS.CO!;
      return { concentration: (concentration / 1000) * (mw / STANDARD_MOLAR_VOLUME), standardUnit: "mg/m3" };
    }
    return null;
  }

  // Case 2: Particulates and Heavy Metals (PM2.5, PM10, Pb) — Target is µg/m³
  if (pollutant === "PM25" || pollutant === "PM10" || pollutant === "PB") {
    if (inputUnit === "ug/m3") {
      return { concentration, standardUnit: "ug/m3" };
    }
    if (inputUnit === "mg/m3") {
      // 1 mg/m³ = 1000 µg/m³
      return { concentration: concentration * 1000, standardUnit: "ug/m3" };
    }
    // Gaseous volumetric units (ppm, ppb) are invalid for solid particulates
    return null;
  }

  // Case 3: Gaseous pollutants (NO2, SO2, O3, NH3) — Target is µg/m³
  if (inputUnit === "ug/m3") {
    return { concentration, standardUnit: "ug/m3" };
  }
  if (inputUnit === "mg/m3") {
    return { concentration: concentration * 1000, standardUnit: "ug/m3" };
  }

  const mw = MOLECULAR_WEIGHTS[pollutant];
  if (!mw) return null;

  if (inputUnit === "ppm") {
    // mg/m³ = ppm * (MW / 24.45) => µg/m³ = mg/m³ * 1000
    const mgM3 = concentration * (mw / STANDARD_MOLAR_VOLUME);
    return { concentration: mgM3 * 1000, standardUnit: "ug/m3" };
  }
  if (inputUnit === "ppb") {
    // ppb = ppm / 1000
    const mgM3 = (concentration / 1000) * (mw / STANDARD_MOLAR_VOLUME);
    return { concentration: mgM3 * 1000, standardUnit: "ug/m3" };
  }

  return null;
}

/**
 * Normalizes a single raw measurement into standard CPCB format.
 *
 * Implements Data Quality Guard:
 * - Rejects non-numeric, negative, or unconvertible values (returns null).
 * - Identifies extreme readings and flags them as SUSPICIOUS_EXTREME with audit notes
 *   instead of silently discarding them without traceability.
 */
export function normalizeMeasurement(
  raw: RawPollutantMeasurement
): NormalizedPollutantReading | null {
  // If concentration is missing, keep it missing
  if (raw.concentration === null || raw.concentration === undefined) {
    return null;
  }

  const pollutant = canonicalizePollutantCode(raw.pollutant);
  if (!pollutant) return null;

  const unit = canonicalizeUnit(raw.unit);
  if (!unit) return null;

  // Convert to standard unit
  const converted = convertToStandardUnit(pollutant, raw.concentration, unit);
  if (!converted) return null;

  // Data Quality Review Classification
  let qualityStatus: DataQualityStatus = "VALID";
  let isExtremeValue = false;
  let qualityNotes: string | undefined = undefined;

  const severeThreshold = PLAUSIBLE_SEVERE_THRESHOLDS[pollutant];
  const extremeThreshold = SUSPICIOUS_EXTREME_THRESHOLDS[pollutant];

  if (converted.concentration > extremeThreshold) {
    // Retain extreme values with audit flag rather than silently discarding
    qualityStatus = "SUSPICIOUS_EXTREME";
    isExtremeValue = true;
    qualityNotes = `Concentration (${converted.concentration} ${converted.standardUnit}) exceeds plausible physical threshold (${extremeThreshold} ${converted.standardUnit}). Retained and flagged for quality review.`;
  } else if (converted.concentration > severeThreshold) {
    qualityStatus = "PLAUSIBLE_SEVERE";
    isExtremeValue = true;
    qualityNotes = `High concentration consistent with severe pollution episode.`;
  }

  const meta = POLLUTANT_REGISTRY[pollutant];
  const averagingPeriodHours = raw.averagingPeriodHours ?? null; // Preserve unknown

  // Data availability: CPCB requires >= 16 hours across the 24h cycle for all pollutants
  const dataAvailabilityHours = raw.dataAvailabilityHours ?? null;
  const isDataAvailabilityValid =
    typeof dataAvailabilityHours === 'number' &&
    dataAvailabilityHours >= meta.minDataAvailabilityHours;

  return {
    pollutant,
    concentration: Number(converted.concentration.toFixed(3)),
    standardUnit: converted.standardUnit,
    averagingPeriodHours,
    dataAvailabilityHours,
    isDataAvailabilityValid,
    qualityStatus,
    isExtremeValue,
    qualityNotes,
    rawInput: {
      concentration: raw.concentration,
      unit: raw.unit,
    },
  };
}

/**
 * Normalizes a collection of raw measurements, filtering out invalid inputs.
 */
export function normalizeMeasurements(
  rawList: RawPollutantMeasurement[]
): NormalizedPollutantReading[] {
  if (!Array.isArray(rawList)) return [];

  const results: NormalizedPollutantReading[] = [];
  const seenPollutants = new Set<PollutantCode>();

  for (const raw of rawList) {
    const normalized = normalizeMeasurement(raw);
    if (normalized) {
      // If duplicate measurements for the same pollutant exist, keep the latest
      if (seenPollutants.has(normalized.pollutant)) {
        const existingIdx = results.findIndex((r) => r.pollutant === normalized.pollutant);
        if (existingIdx >= 0) results[existingIdx] = normalized;
      } else {
        seenPollutants.add(normalized.pollutant);
        results.push(normalized);
      }
    }
  }

  return results;
}

/**
 * Normalizer specifically tailored for OpenWeatherMap Air Pollution API responses.
 *
 * OpenWeatherMap returns:
 *   components: {
 *     co: number;    // µg/m³ (MUST be converted to mg/m³)
 *     no2: number;   // µg/m³
 *     o3: number;    // µg/m³
 *     so2: number;   // µg/m³
 *     pm2_5: number; // µg/m³
 *     pm10: number;  // µg/m³
 *     nh3: number;   // µg/m³
 *   }
 */
export function normalizeOpenWeatherMap(components: {
  co?: number;
  no2?: number;
  o3?: number;
  so2?: number;
  pm2_5?: number;
  pm10?: number;
  nh3?: number;
}): NormalizedPollutantReading[] {
  const rawList: RawPollutantMeasurement[] = [];

  if (components.pm2_5 !== undefined && components.pm2_5 !== null) {
    rawList.push({ pollutant: "PM25", concentration: components.pm2_5, unit: "ug/m3" });
  }
  if (components.pm10 !== undefined && components.pm10 !== null) {
    rawList.push({ pollutant: "PM10", concentration: components.pm10, unit: "ug/m3" });
  }
  if (components.no2 !== undefined && components.no2 !== null) {
    rawList.push({ pollutant: "NO2", concentration: components.no2, unit: "ug/m3" });
  }
  if (components.so2 !== undefined && components.so2 !== null) {
    rawList.push({ pollutant: "SO2", concentration: components.so2, unit: "ug/m3" });
  }
  if (components.co !== undefined && components.co !== null) {
    // OpenWeatherMap CO is explicitly in µg/m³
    rawList.push({ pollutant: "CO", concentration: components.co, unit: "ug/m3" });
  }
  if (components.o3 !== undefined && components.o3 !== null) {
    rawList.push({ pollutant: "O3", concentration: components.o3, unit: "ug/m3" });
  }
  if (components.nh3 !== undefined && components.nh3 !== null) {
    rawList.push({ pollutant: "NH3", concentration: components.nh3, unit: "ug/m3" });
  }

  return normalizeMeasurements(rawList);
}

/**
 * Validates whether an environmental data payload contains forbidden reverse-engineered EPA data.
 *
 * Core Principle: Never reverse-engineer raw pollutant concentrations from rounded EPA AQI values.
 */
export function validateTraceability(metadata: {
  isReverseEngineeredEPA?: boolean;
  dataType?: EnvironmentalDataType;
}): { isValid: boolean; reason?: string } {
  if (metadata.isReverseEngineeredEPA) {
    return {
      isValid: false,
      reason:
        "Reverse-calculating raw concentrations from integer EPA AQI sub-indices violates VAYURA data integrity principles.",
    };
  }

  return { isValid: true };
}
