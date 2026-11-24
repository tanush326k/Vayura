/**
 * VAYURA — Air Quality Intelligence Platform
 * src/lib/aqi/cpcb.ts
 *
 * Deterministic Indian CPCB National Air Quality Index (NAQI) calculation engine.
 * Pure TypeScript implementation with zero external runtime dependencies.
 *
 * Conforms strictly to official Central Pollution Control Board (CPCB) documentation:
 * - "How AQI is Calculated": https://airquality.cpcb.gov.in/ccr_docs/How_AQI_Calculated.pdf
 * - "National Air Quality Index" Report (2014-2015).
 */

import {
  AQICalculationStatus,
  AQICategory,
  CPCB_CATEGORIES,
  CPCBAQIResult,
  DataQualityStatus,
  EnvironmentalDataType,
  NormalizedPollutantReading,
  POLLUTANT_REGISTRY,
  PollutantCode,
  SubIndexResult,
} from "./types";
import { findBreakpointRange } from "./breakpoints";

/**
 * Calculates the individual pollutant sub-index using CPCB linear interpolation.
 *
 * Formula:
 *   I_p = [ (I_hi - I_lo) / (B_hi - B_lo) ] * (C_p - B_lo) + I_lo
 *
 * Where:
 *   C_p  = pollutant concentration
 *   B_hi = upper breakpoint concentration
 *   B_lo = lower breakpoint concentration
 *   I_hi = upper sub-index corresponding to B_hi
 *   I_lo = lower sub-index corresponding to B_lo
 *
 * @param pollutant The pollutant code (e.g. 'PM25', 'CO')
 * @param concentration The concentration in CPCB standard units (mg/m³ for CO, µg/m³ for others)
 * @param qualityStatus Optional quality status flag (defaults to 'VALID')
 * @returns SubIndexResult or null if input is invalid
 */
export function calculateSubIndex(
  pollutant: PollutantCode,
  concentration: number,
  qualityStatus: DataQualityStatus = "VALID"
): SubIndexResult | null {
  // Guard against invalid inputs (negative, NaN, non-finite)
  if (
    concentration === null ||
    concentration === undefined ||
    typeof concentration !== "number" ||
    isNaN(concentration) ||
    !Number.isFinite(concentration) ||
    concentration < 0
  ) {
    return null;
  }

  const lookup = findBreakpointRange(pollutant, concentration);
  if (!lookup) {
    return null;
  }

  const { range, isAboveMaxRange } = lookup;
  const { concLow, concHigh, indexLow, indexHigh } = range;

  let exactSubIndex: number;
  let isClamped = false;

  if (isAboveMaxRange) {
    // Value exceeds the highest defined breakpoint (Severe)
    // As per CPCB standards, the AQI scale caps at 500 for Severe
    exactSubIndex = 500;
    isClamped = true;
  } else {
    // Standard linear interpolation
    const concDelta = concHigh - concLow;
    if (concDelta === 0) {
      exactSubIndex = indexLow;
    } else {
      const concOffset = Math.max(0, concentration - concLow);
      exactSubIndex = ((indexHigh - indexLow) / concDelta) * concOffset + indexLow;
    }

    // Safeguard clamping within 0 to 500
    if (exactSubIndex > 500) {
      exactSubIndex = 500;
      isClamped = true;
    } else if (exactSubIndex < 0) {
      exactSubIndex = 0;
    }
  }

  // CPCB rounds sub-index to nearest integer
  const subIndex = Math.round(exactSubIndex);

  // Derive category and color from the rounded subIndex
  const catDetails = getCategoryFromAQI(subIndex);
  const metadata = POLLUTANT_REGISTRY[pollutant];

  return {
    pollutant,
    concentration,
    standardUnit: metadata.standardUnit,
    subIndex,
    exactSubIndex: Number(exactSubIndex.toFixed(4)),
    category: catDetails.category,
    colorHex: catDetails.colorHex,
    breakpoint: {
      concLow,
      concHigh,
      indexLow,
      indexHigh,
    },
    isClamped,
    qualityStatus,
  };
}

/**
 * Returns the official CPCB category and color for a given AQI value.
 */
export function getCategoryFromAQI(aqi: number): {
  category: AQICategory;
  colorHex: string;
} {
  if (aqi <= 50) return { category: "Good", colorHex: CPCB_CATEGORIES.Good.colorHex };
  if (aqi <= 100) return { category: "Satisfactory", colorHex: CPCB_CATEGORIES.Satisfactory.colorHex };
  if (aqi <= 200) return { category: "Moderate", colorHex: CPCB_CATEGORIES.Moderate.colorHex };
  if (aqi <= 300) return { category: "Poor", colorHex: CPCB_CATEGORIES.Poor.colorHex };
  if (aqi <= 400) return { category: "Very Poor", colorHex: CPCB_CATEGORIES["Very Poor"].colorHex };
  return { category: "Severe", colorHex: CPCB_CATEGORIES.Severe.colorHex };
}

/**
 * Calculates the overall Indian CPCB AQI from a collection of normalized pollutant readings.
 *
 * Implements all official CPCB NAQI criteria:
 * 1. Calculate individual sub-indices for all valid pollutants.
 * 2. Enforce the Minimum 16-hour Data Availability Rule:
 *    - As per CPCB documentation, >= 16 hours of data in 24 hours is required for each pollutant.
 * 3. Enforce the Minimum 3 Pollutants Rule:
 *    - Overall AQI requires at least 3 valid pollutant sub-indices.
 * 4. Enforce Mandatory Particulate Matter:
 *    - At least one of PM2.5 or PM10 must be monitored.
 * 5. Overall AQI = max(subIndices).
 * 6. Identify dominant/prominent pollutant(s).
 * 7. Provide complete sub-index breakdown even when overall AQI cannot be declared.
 * 8. Retain and flag extreme values with full traceability.
 *
 * @param readings Array of normalized pollutant readings
 * @param options Calculation options (dataType, timestamp)
 */
export function calculateCPCBAQI(
  readings: NormalizedPollutantReading[],
  options?: {
    dataType?: EnvironmentalDataType;
    timestamp?: string;
  }
): CPCBAQIResult {
  const calculationLog: string[] = [];
  const dataType = options?.dataType ?? "OBSERVED";
  const timestamp = options?.timestamp ?? new Date().toISOString();

  calculationLog.push(`Starting CPCB AQI calculation at ${timestamp} (type: ${dataType})`);

  if (!Array.isArray(readings) || readings.length === 0) {
    calculationLog.push("No readings provided.");
    return {
      status: "INVALID_INPUT",
      aqi: null,
      category: null,
      dominantPollutant: null,
      dominantPollutants: [],
      subIndices: {},
      availablePollutantsCount: 0,
      hasRequiredParticulate: false,
      meetsMinimumCriteria: false,
      hasFlaggedReadings: false,
      flaggedPollutants: [],
      dataType,
      timestamp,
      message: "No pollutant measurements were provided.",
      calculationLog,
    };
  }

  const validSubIndices: Partial<Record<PollutantCode, SubIndexResult>> = {};
  const flaggedPollutants: PollutantCode[] = [];
  let pm25Present = false;
  let pm10Present = false;
  let dataAvailabilityFailuresCount = 0;
  let averagingPeriodFailuresCount = 0;
  let particulateMeasurementProvided = false;
  let particulateAveragingPeriodFailure = false;
  let particulateDataAvailabilityFailure = false;

  for (const reading of readings) {
    const meta = POLLUTANT_REGISTRY[reading.pollutant];
    if (!meta) {
      calculationLog.push(`Skipping unknown pollutant: ${reading.pollutant}`);
      continue;
    }

    const isParticulate = reading.pollutant === "PM25" || reading.pollutant === "PM10";
    if (isParticulate) particulateMeasurementProvided = true;

    // CPCB sub-indices require pollutant-specific averaging periods.
    // O3 uses 1-hour averaging for concentrations above 200 µg/m³; otherwise 8-hour.
    const expectedAveragingPeriodHours =
      reading.pollutant === "O3" && reading.concentration > 200
        ? 1
        : meta.standardAveragingPeriod === "24h"
          ? 24
          : meta.standardAveragingPeriod === "8h"
            ? 8
            : 1;
    const hasValidAveragingPeriod =
      typeof reading.averagingPeriodHours === "number" &&
      Number.isFinite(reading.averagingPeriodHours) &&
      reading.averagingPeriodHours === expectedAveragingPeriodHours;

    if (!hasValidAveragingPeriod) {
      calculationLog.push(
        `Pollutant ${reading.pollutant} discarded: averaging period (${reading.averagingPeriodHours ?? "unknown"}h) does not match required CPCB period (${expectedAveragingPeriodHours}h).`
      );
      averagingPeriodFailuresCount++;
      if (isParticulate) particulateAveragingPeriodFailure = true;
    }

    // Require known, finite monitoring availability of at least the pollutant-specific minimum.
    const hasValidDataAvailability =
      reading.isDataAvailabilityValid === true &&
      typeof reading.dataAvailabilityHours === "number" &&
      Number.isFinite(reading.dataAvailabilityHours) &&
      reading.dataAvailabilityHours >= meta.minDataAvailabilityHours;

    if (!hasValidDataAvailability) {
      calculationLog.push(
        `Pollutant ${reading.pollutant} discarded: data availability (${reading.dataAvailabilityHours ?? "unknown"}h) does not meet CPCB minimum (${meta.minDataAvailabilityHours}h).`
      );
      dataAvailabilityFailuresCount++;
      if (isParticulate) particulateDataAvailabilityFailure = true;
    }

    if (!hasValidAveragingPeriod || !hasValidDataAvailability) continue;

    // Trace extreme data quality flags
    if (reading.qualityStatus === "SUSPICIOUS_EXTREME") {
      flaggedPollutants.push(reading.pollutant);
      calculationLog.push(
        `QUALITY ALERT: ${reading.pollutant} concentration (${reading.concentration} ${reading.standardUnit}) is flagged as SUSPICIOUS_EXTREME: ${reading.qualityNotes}`
      );
    } else if (reading.qualityStatus === "PLAUSIBLE_SEVERE") {
      calculationLog.push(
        `Note: ${reading.pollutant} concentration (${reading.concentration} ${reading.standardUnit}) is in PLAUSIBLE_SEVERE range.`
      );
    }

    // Calculate sub-index (retaining quality flag)
    const subResult = calculateSubIndex(
      reading.pollutant,
      reading.concentration,
      reading.qualityStatus
    );

    if (!subResult) {
      calculationLog.push(
        `Failed to calculate sub-index for ${reading.pollutant} with concentration ${reading.concentration}`
      );
      continue;
    }

    validSubIndices[reading.pollutant] = subResult;
    calculationLog.push(
      `Calculated ${reading.pollutant} sub-index: ${subResult.subIndex} (${subResult.category}) from concentration ${subResult.concentration} ${subResult.standardUnit}`
    );

    if (reading.pollutant === "PM25") pm25Present = true;
    if (reading.pollutant === "PM10") pm10Present = true;
  }

  const availablePollutants = Object.keys(validSubIndices) as PollutantCode[];
  const availableCount = availablePollutants.length;
  const hasRequiredParticulate = pm25Present || pm10Present;
  const meetsMinimumCriteria = availableCount >= 3 && hasRequiredParticulate;
  const hasFlaggedReadings = flaggedPollutants.length > 0;

  calculationLog.push(
    `Valid pollutants available: ${availableCount} [${availablePollutants.join(", ")}]`
  );
  calculationLog.push(
    `Particulate matter (PM2.5 or PM10) present: ${hasRequiredParticulate}`
  );

  // Condition 1: Missing particulate matter
  if (!hasRequiredParticulate) {
    const status: AQICalculationStatus =
      particulateMeasurementProvided && particulateAveragingPeriodFailure
        ? "INSUFFICIENT_MEASUREMENT_METADATA"
        : particulateMeasurementProvided && particulateDataAvailabilityFailure
          ? "INSUFFICIENT_DATA_AVAILABILITY"
          : "MISSING_PARTICULATE";
    const message =
      status === "INSUFFICIENT_MEASUREMENT_METADATA"
        ? "Particulate measurements were supplied, but their averaging-period metadata is missing or incompatible with CPCB requirements. Overall AQI cannot be declared."
        : status === "INSUFFICIENT_DATA_AVAILABILITY"
          ? "Particulate measurements were supplied, but their monitoring data availability does not meet CPCB requirements. Overall AQI cannot be declared."
          : availableCount >= 3
            ? "CPCB NAQI requires at least one particulate matter indicator (PM2.5 or PM10) to be monitored. Individual sub-indices are provided for transparency, but overall AQI cannot be declared."
            : "CPCB NAQI requires at least one particulate matter indicator (PM2.5 or PM10) and minimum 3 pollutants.";

    calculationLog.push(`Calculation stopped: ${status}.`);
    return {
      status,
      aqi: null,
      category: null,
      dominantPollutant: null,
      dominantPollutants: [],
      subIndices: validSubIndices,
      availablePollutantsCount: availableCount,
      hasRequiredParticulate: false,
      meetsMinimumCriteria: false,
      hasFlaggedReadings,
      flaggedPollutants,
      dataType,
      timestamp,
      message,
      calculationLog,
    };
  }

  // Condition 2: Less than 3 pollutants available
  if (availableCount < 3) {
    const status: AQICalculationStatus =
      averagingPeriodFailuresCount > 0
        ? "INSUFFICIENT_MEASUREMENT_METADATA"
        : dataAvailabilityFailuresCount > 0
          ? "INSUFFICIENT_DATA_AVAILABILITY"
          : "INSUFFICIENT_POLLUTANTS";

    const message = `CPCB NAQI requires at least 3 pollutants (currently available: ${availableCount}). Individual sub-indices are provided for transparency, but overall AQI cannot be officially declared.`;

    calculationLog.push(
      `Calculation stopped: Only ${availableCount} valid pollutants (minimum 3 required).`
    );
    return {
      status,
      aqi: null,
      category: null,
      dominantPollutant: null,
      dominantPollutants: [],
      subIndices: validSubIndices,
      availablePollutantsCount: availableCount,
      hasRequiredParticulate: true,
      meetsMinimumCriteria: false,
      hasFlaggedReadings,
      flaggedPollutants,
      dataType,
      timestamp,
      message,
      calculationLog,
    };
  }

  // Criteria met: Overall AQI = max(subIndices)
  let maxSubIndex = -1;
  const dominantPollutants: PollutantCode[] = [];

  for (const pollutant of availablePollutants) {
    const subResult = validSubIndices[pollutant]!;
    if (subResult.subIndex > maxSubIndex) {
      maxSubIndex = subResult.subIndex;
      dominantPollutants.length = 0; // Clear previous
      dominantPollutants.push(pollutant);
    } else if (subResult.subIndex === maxSubIndex) {
      dominantPollutants.push(pollutant);
    }
  }

  const primaryDominant = dominantPollutants[0] ?? null;
  const catDetails = getCategoryFromAQI(maxSubIndex);

  calculationLog.push(
    `Overall CPCB AQI: ${maxSubIndex} (${catDetails.category}), Dominant pollutant(s): ${dominantPollutants.join(", ")}`
  );

  let message = `Official CPCB AQI is ${maxSubIndex} (${catDetails.category}) with ${primaryDominant} as the prominent pollutant.`;
  if (hasFlaggedReadings) {
    message += ` Note: One or more measurements (${flaggedPollutants.join(", ")}) were flagged as extreme for quality review.`;
  }

  return {
    status: "SUCCESS",
    aqi: maxSubIndex,
    category: catDetails.category,
    dominantPollutant: primaryDominant,
    dominantPollutants,
    subIndices: validSubIndices,
    availablePollutantsCount: availableCount,
    hasRequiredParticulate: true,
    meetsMinimumCriteria: true,
    hasFlaggedReadings,
    flaggedPollutants,
    dataType,
    timestamp,
    message,
    calculationLog,
  };
}
