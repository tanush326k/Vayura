/**
 * VAYURA — Air Quality Intelligence Platform
 * src/lib/aqi/breakpoints.ts
 *
 * Official Indian Central Pollution Control Board (CPCB) NAQI Breakpoints.
 * Source: "National Air Quality Index", Central Pollution Control Board,
 * Ministry of Environment, Forest & Climate Change, Government of India (2014-2015).
 */

import { AQICategory, PollutantCode } from "./types";

export interface BreakpointRange {
  readonly category: AQICategory;
  readonly concLow: number;
  readonly concHigh: number;
  readonly indexLow: number;
  readonly indexHigh: number;
}

export type PollutantBreakpoints = readonly BreakpointRange[];

/**
 * CPCB Breakpoints for all 8 National Air Quality Index pollutants.
 *
 * Units:
 * - PM2.5: µg/m³ (24-hour average)
 * - PM10:  µg/m³ (24-hour average)
 * - NO2:   µg/m³ (24-hour average)
 * - SO2:   µg/m³ (24-hour average)
 * - CO:    mg/m³ (8-hour average)
 * - O3:    µg/m³ (8-hour average)
 * - NH3:   µg/m³ (24-hour average)
 * - Pb:    µg/m³ (24-hour average)
 */
export const CPCB_BREAKPOINTS: Record<PollutantCode, PollutantBreakpoints> = {
  // PM2.5 (24-hour average in µg/m³)
  PM25: [
    { category: "Good",         concLow: 0,   concHigh: 30,  indexLow: 0,   indexHigh: 50 },
    { category: "Satisfactory", concLow: 31,  concHigh: 60,  indexLow: 51,  indexHigh: 100 },
    { category: "Moderate",     concLow: 61,  concHigh: 90,  indexLow: 101, indexHigh: 200 },
    { category: "Poor",         concLow: 91,  concHigh: 120, indexLow: 201, indexHigh: 300 },
    { category: "Very Poor",    concLow: 121, concHigh: 250, indexLow: 301, indexHigh: 400 },
    { category: "Severe",       concLow: 251, concHigh: 350, indexLow: 401, indexHigh: 500 },
  ],

  // PM10 (24-hour average in µg/m³)
  PM10: [
    { category: "Good",         concLow: 0,   concHigh: 50,  indexLow: 0,   indexHigh: 50 },
    { category: "Satisfactory", concLow: 51,  concHigh: 100, indexLow: 51,  indexHigh: 100 },
    { category: "Moderate",     concLow: 101, concHigh: 250, indexLow: 101, indexHigh: 200 },
    { category: "Poor",         concLow: 251, concHigh: 350, indexLow: 201, indexHigh: 300 },
    { category: "Very Poor",    concLow: 351, concHigh: 430, indexLow: 301, indexHigh: 400 },
    { category: "Severe",       concLow: 431, concHigh: 500, indexLow: 401, indexHigh: 500 },
  ],

  // NO2 (24-hour average in µg/m³)
  NO2: [
    { category: "Good",         concLow: 0,   concHigh: 40,  indexLow: 0,   indexHigh: 50 },
    { category: "Satisfactory", concLow: 41,  concHigh: 80,  indexLow: 51,  indexHigh: 100 },
    { category: "Moderate",     concLow: 81,  concHigh: 180, indexLow: 101, indexHigh: 200 },
    { category: "Poor",         concLow: 181, concHigh: 280, indexLow: 201, indexHigh: 300 },
    { category: "Very Poor",    concLow: 281, concHigh: 400, indexLow: 301, indexHigh: 400 },
    { category: "Severe",       concLow: 401, concHigh: 600, indexLow: 401, indexHigh: 500 },
  ],

  // SO2 (24-hour average in µg/m³)
  SO2: [
    { category: "Good",         concLow: 0,   concHigh: 40,  indexLow: 0,   indexHigh: 50 },
    { category: "Satisfactory", concLow: 41,  concHigh: 80,  indexLow: 51,  indexHigh: 100 },
    { category: "Moderate",     concLow: 81,  concHigh: 380, indexLow: 101, indexHigh: 200 },
    { category: "Poor",         concLow: 381, concHigh: 800, indexLow: 201, indexHigh: 300 },
    { category: "Very Poor",    concLow: 801, concHigh: 1600, indexLow: 301, indexHigh: 400 },
    { category: "Severe",       concLow: 1601, concHigh: 2000, indexLow: 401, indexHigh: 500 },
  ],

  // CO (8-hour average in mg/m³ — CPCB official standard)
  CO: [
    { category: "Good",         concLow: 0.0,  concHigh: 1.0,  indexLow: 0,   indexHigh: 50 },
    { category: "Satisfactory", concLow: 1.1,  concHigh: 2.0,  indexLow: 51,  indexHigh: 100 },
    { category: "Moderate",     concLow: 2.1,  concHigh: 10.0, indexLow: 101, indexHigh: 200 },
    { category: "Poor",         concLow: 10.1, concHigh: 17.0, indexLow: 201, indexHigh: 300 },
    { category: "Very Poor",    concLow: 17.1, concHigh: 34.0, indexLow: 301, indexHigh: 400 },
    { category: "Severe",       concLow: 34.1, concHigh: 50.0, indexLow: 401, indexHigh: 500 },
  ],

  // O3 (8-hour average in µg/m³)
  O3: [
    { category: "Good",         concLow: 0,   concHigh: 50,  indexLow: 0,   indexHigh: 50 },
    { category: "Satisfactory", concLow: 51,  concHigh: 100, indexLow: 51,  indexHigh: 100 },
    { category: "Moderate",     concLow: 101, concHigh: 168, indexLow: 101, indexHigh: 200 },
    { category: "Poor",         concLow: 169, concHigh: 208, indexLow: 201, indexHigh: 300 },
    { category: "Very Poor",    concLow: 209, concHigh: 748, indexLow: 301, indexHigh: 400 },
    { category: "Severe",       concLow: 749, concHigh: 1000, indexLow: 401, indexHigh: 500 },
  ],

  // NH3 (24-hour average in µg/m³)
  NH3: [
    { category: "Good",         concLow: 0,   concHigh: 200, indexLow: 0,   indexHigh: 50 },
    { category: "Satisfactory", concLow: 201, concHigh: 400, indexLow: 51,  indexHigh: 100 },
    { category: "Moderate",     concLow: 401, concHigh: 800, indexLow: 101, indexHigh: 200 },
    { category: "Poor",         concLow: 801, concHigh: 1200, indexLow: 201, indexHigh: 300 },
    { category: "Very Poor",    concLow: 1201, concHigh: 1800, indexLow: 301, indexHigh: 400 },
    { category: "Severe",       concLow: 1801, concHigh: 2400, indexLow: 401, indexHigh: 500 },
  ],

  // Pb (24-hour average in µg/m³)
  PB: [
    { category: "Good",         concLow: 0.0, concHigh: 0.5, indexLow: 0,   indexHigh: 50 },
    { category: "Satisfactory", concLow: 0.6, concHigh: 1.0, indexLow: 51,  indexHigh: 100 },
    { category: "Moderate",     concLow: 1.1, concHigh: 2.0, indexLow: 101, indexHigh: 200 },
    { category: "Poor",         concLow: 2.1, concHigh: 3.0, indexLow: 201, indexHigh: 300 },
    { category: "Very Poor",    concLow: 3.1, concHigh: 3.5, indexLow: 301, indexHigh: 400 },
    { category: "Severe",       concLow: 3.6, concHigh: 5.0, indexLow: 401, indexHigh: 500 },
  ],
};

/**
 * Finds the appropriate CPCB breakpoint range for a given pollutant and concentration.
 *
 * Handles exact table boundaries, fractional concentrations falling in discrete gaps,
 * and values exceeding the maximum defined breakpoint (Severe tier).
 */
export function findBreakpointRange(
  pollutant: PollutantCode,
  concentration: number
): { range: BreakpointRange; isAboveMaxRange: boolean } | null {
  if (concentration < 0 || !Number.isFinite(concentration)) {
    return null;
  }

  const ranges = CPCB_BREAKPOINTS[pollutant];
  if (!ranges || ranges.length === 0) {
    return null;
  }

  // Check each category range
  for (let i = 0; i < ranges.length; i++) {
    const range = ranges[i]!;
    const prevRange = i > 0 ? ranges[i - 1] : null;

    // Direct match within [concLow, concHigh]
    if (concentration >= range.concLow && concentration <= range.concHigh) {
      return { range, isAboveMaxRange: false };
    }

    // Handle fractional concentration in the gap between prevRange.concHigh and range.concLow
    // e.g., between 30 and 31 for PM2.5.
    if (prevRange && concentration > prevRange.concHigh && concentration < range.concLow) {
      // Split the gap at the midpoint
      const midPoint = (prevRange.concHigh + range.concLow) / 2;
      if (concentration <= midPoint) {
        return { range: prevRange, isAboveMaxRange: false };
      } else {
        return { range, isAboveMaxRange: false };
      }
    }
  }

  // If concentration exceeds the highest breakpoint (Severe)
  const lastRange = ranges[ranges.length - 1]!;
  if (concentration > lastRange.concHigh) {
    return { range: lastRange, isAboveMaxRange: true };
  }

  return null;
}
