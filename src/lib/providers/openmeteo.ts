/**
 * VAYURA — Air Quality Intelligence Platform
 * src/lib/providers/openmeteo.ts
 *
 * Open-Meteo Air Quality API client adapter.
 * Fetches hourly atmospheric chemical model forecasts (PM2.5, PM10, CO, NO2, SO2, O3).
 *
 * STRICT SEPARATION:
 * Model forecasts are strictly marked as dataType: "FORECAST"
 * and NEVER confused with ground observations.
 *
 * UNIT CONVERSION:
 * Open-Meteo provides Carbon Monoxide in µg/m³.
 * This adapter safely converts CO to mg/m³ as mandated by Indian CPCB standards.
 */

import { canonicalizePollutantCode, normalizeMeasurement } from "../aqi/normalize";
import { PollutantCode } from "../aqi/types";
import {
  GeoCoordinates,
  HourlyForecastEntry,
  UnifiedForecastResponse,
} from "../data/types";

const OPEN_METEO_AQ_URL = "https://air-quality-api.open-meteo.com/v1/air-quality";
const DEFAULT_TIMEOUT_MS = 20000;

export interface OpenMeteoHourlyResponse {
  latitude: number;
  longitude: number;
  generationtime_ms?: number;
  utc_offset_seconds?: number;
  timezone?: string;
  hourly: {
    time: string[];
    pm10?: (number | null)[];
    pm2_5?: (number | null)[];
    carbon_monoxide?: (number | null)[];
    nitrogen_dioxide?: (number | null)[];
    sulphur_dioxide?: (number | null)[];
    ozone?: (number | null)[];
  };
  hourly_units?: {
    pm10?: string;
    pm2_5?: string;
    carbon_monoxide?: string;
    nitrogen_dioxide?: string;
    sulphur_dioxide?: string;
    ozone?: string;
  };
}

export class OpenMeteoAdapter {
  private baseUrl: string;
  private timeoutMs: number;

  constructor(options?: { baseUrl?: string; timeoutMs?: number }) {
    this.baseUrl = options?.baseUrl ?? OPEN_METEO_AQ_URL;
    this.timeoutMs = options?.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  }

  private async fetchWithTimeout(url: string): Promise<Response> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeoutMs);

    try {
      const response = await fetch(url, {
        headers: {
          Accept: "application/json",
          "User-Agent": "Vayura-EverydayAirIntelligence/1.0",
        },
        signal: controller.signal,
      });

      if (response.status === 429) {
        throw new Error("Open-Meteo API rate limit reached (HTTP 429)");
      }

      if (!response.ok) {
        throw new Error(
          `Open-Meteo API request failed with status ${response.status}: ${response.statusText}`
        );
      }

      return response;
    } catch (err: unknown) {
      if (err instanceof Error && err.name === "AbortError") {
        throw new Error(`Open-Meteo API request timed out after ${this.timeoutMs}ms`);
      }
      throw err;
    } finally {
      clearTimeout(timeoutId);
    }
  }

  /**
   * Retrieves hourly air quality forecast for a coordinate pair.
   *
   * @param coords Target geographic location
   * @param days Number of forecast days (1 - 7, default 2)
   */
  async getHourlyForecast(
    coords: GeoCoordinates,
    days: number = 2
  ): Promise<UnifiedForecastResponse> {
    const forecastDays = Math.min(7, Math.max(1, Math.round(days)));
    const url = `${this.baseUrl}?latitude=${coords.latitude}&longitude=${coords.longitude}&hourly=pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone&forecast_days=${forecastDays}&timezone=auto`;

    const response = await this.fetchWithTimeout(url);
    const data: OpenMeteoHourlyResponse = await response.json();

    const hourlyEntries: HourlyForecastEntry[] = [];
    const times = data.hourly?.time || [];

    for (let i = 0; i < times.length; i++) {
      const timeStr = times[i];
      const pollutants: Record<string, number | null> = {};
      const units: Record<string, "ug/m3" | "mg/m3"> = {};

      // Map PM2.5
      const rawPm25 = data.hourly.pm2_5?.[i];
      if (rawPm25 !== null && rawPm25 !== undefined && Number.isFinite(rawPm25)) {
        pollutants.PM25 = Number(rawPm25.toFixed(2));
        units.PM25 = "ug/m3";
      }

      // Map PM10
      const rawPm10 = data.hourly.pm10?.[i];
      if (rawPm10 !== null && rawPm10 !== undefined && Number.isFinite(rawPm10)) {
        pollutants.PM10 = Number(rawPm10.toFixed(2));
        units.PM10 = "ug/m3";
      }

      // Map NO2
      const rawNo2 = data.hourly.nitrogen_dioxide?.[i];
      if (rawNo2 !== null && rawNo2 !== undefined && Number.isFinite(rawNo2)) {
        pollutants.NO2 = Number(rawNo2.toFixed(2));
        units.NO2 = "ug/m3";
      }

      // Map SO2
      const rawSo2 = data.hourly.sulphur_dioxide?.[i];
      if (rawSo2 !== null && rawSo2 !== undefined && Number.isFinite(rawSo2)) {
        pollutants.SO2 = Number(rawSo2.toFixed(2));
        units.SO2 = "ug/m3";
      }

      // Map Ozone (O3)
      const rawO3 = data.hourly.ozone?.[i];
      if (rawO3 !== null && rawO3 !== undefined && Number.isFinite(rawO3)) {
        pollutants.O3 = Number(rawO3.toFixed(2));
        units.O3 = "ug/m3";
      }

      // Map Carbon Monoxide (CO):
      // Open-Meteo returns CO in µg/m³; CPCB expects mg/m³
      const rawCO = data.hourly.carbon_monoxide?.[i];
      if (rawCO !== null && rawCO !== undefined && Number.isFinite(rawCO)) {
        const normalizedCO = normalizeMeasurement({
          pollutant: "CO",
          concentration: rawCO,
          unit: "ug/m3",
        });
        if (normalizedCO) {
          pollutants.CO = normalizedCO.concentration;
          units.CO = normalizedCO.standardUnit;
        }
      }

      hourlyEntries.push({
        timestamp: new Date(timeStr).toISOString(),
        pollutants: pollutants as Record<PollutantCode, number | null>,
        units: units as Record<PollutantCode, "ug/m3" | "mg/m3">,
        dataType: "FORECAST",
      });
    }

    return {
      provider: "Open-Meteo",
      model: "CAMS / ECMWF Atmospheric Chemistry",
      coordinates: {
        latitude: data.latitude,
        longitude: data.longitude,
      },
      retrievalTimestamp: new Date().toISOString(),
      dataType: "FORECAST",
      forecastDays,
      hourly: hourlyEntries,
      attribution: {
        name: "Open-Meteo / Copernicus Atmosphere Monitoring Service (CAMS)",
        provider: "Open-Meteo",
        url: "https://open-meteo.com/en/docs/air-quality-api",
        license: "Creative Commons Attribution 4.0 International (CC BY 4.0)",
        disclaimer: "Atmospheric numerical model forecast. Not a physical ground measurement.",
      },
    };
  }
}

export const defaultOpenMeteo = new OpenMeteoAdapter();
