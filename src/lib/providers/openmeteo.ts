/**
 * VAYURA — Air Quality Intelligence Platform
 * src/lib/providers/openmeteo.ts
 *
 * Open-Meteo Air Quality API client adapter.
 * Primary location-based air quality intelligence & forecast provider (CAMS / ECMWF).
 *
 * STRICT SEPARATION:
 * - Current model snapshots and trailing model averages are strictly marked as dataType: "ESTIMATED".
 * - Forecast timeseries are strictly marked as dataType: "FORECAST".
 * - Never falsely labeled as physical ground-station observations ("OBSERVED").
 *
 * UNIT CONVERSION:
 * - Open-Meteo provides Carbon Monoxide in µg/m³.
 * - This adapter safely converts CO to mg/m³ for Indian CPCB scale compatibility.
 */

import dns from "node:dns";
import https from "node:https";
import { normalizeMeasurement } from "../aqi/normalize";
import { PollutantCode } from "../aqi/types";
import {
  CurrentModelSnapshot,
  CurrentWeatherSnapshot,
  GeoCoordinates,
  GeocodeLocationResult,
  HourlyForecastEntry,
  HourlyWeatherEntry,
  LocationWeatherPayload,
  RecentHourlyAirEntry,
  UnifiedForecastResponse,
} from "../data/types";

// Prefer IPv4 DNS results on Node.js runtimes where IPv6 routes to Open-Meteo stall for 10s+
if (typeof dns?.setDefaultResultOrder === "function") {
  try {
    dns.setDefaultResultOrder("ipv4first");
  } catch {
    // Ignore in restricted runtimes
  }
}

const OPEN_METEO_AQ_URL = "https://air-quality-api.open-meteo.com/v1/air-quality";
const OPEN_METEO_WEATHER_URL = "https://api.open-meteo.com/v1/forecast";
const OPEN_METEO_GEOCODE_URL = "https://geocoding-api.open-meteo.com/v1/search";
const DEFAULT_TIMEOUT_MS = 10000;

export interface OpenMeteoHourlyResponse {
  latitude: number;
  longitude: number;
  generationtime_ms?: number;
  utc_offset_seconds?: number;
  timezone?: string;
  elevation?: number;
  current?: {
    time: string;
    interval?: number;
    pm10?: number | null;
    pm2_5?: number | null;
    carbon_monoxide?: number | null;
    nitrogen_dioxide?: number | null;
    sulphur_dioxide?: number | null;
    ozone?: number | null;
    dust?: number | null;
    uv_index?: number | null;
    european_aqi?: number | null;
    us_aqi?: number | null;
  };
  hourly: {
    time: string[];
    pm10?: (number | null)[];
    pm2_5?: (number | null)[];
    carbon_monoxide?: (number | null)[];
    nitrogen_dioxide?: (number | null)[];
    sulphur_dioxide?: (number | null)[];
    ozone?: (number | null)[];
    european_aqi?: (number | null)[];
    us_aqi?: (number | null)[];
    uv_index?: (number | null)[];
  };
  hourly_units?: Record<string, string>;
}

export interface OpenMeteoLocationAirResult {
  provider: string;
  model: string;
  coordinates: GeoCoordinates;
  timezone?: string;
  elevation?: number;
  retrievalTimestamp: string;
  current: CurrentModelSnapshot;
  recentHourly?: RecentHourlyAirEntry[];
  /**
   * Trailing 24h / 8h model-derived averages aligned to CPCB averaging periods,
   * paired with exact non-null hour counts from the past 24h window.
   */
  trailingAverages: Array<{
    pollutant: PollutantCode;
    concentration: number;
    unit: "ug/m3" | "mg/m3";
    averagingPeriodHours: number;
    dataAvailabilityHours: number;
  }>;
  attribution: {
    name: string;
    provider: string;
    url: string;
    license: string;
    disclaimer: string;
  };
}

/**
 * Converts an Open-Meteo local timestamp (without offset, e.g. "2026-11-25T18:30")
 * into a proper UTC ISO 8601 string using utc_offset_seconds.
 */
function toIsoTimestamp(timeStr: string, utcOffsetSeconds = 0): string {
  // Already has timezone suffix ('Z' or ±HH:MM)
  if (/[zZ]|[+-]\d{2}:\d{2}$/.test(timeStr)) {
    return new Date(timeStr).toISOString();
  }
  const sign = utcOffsetSeconds >= 0 ? "+" : "-";
  const abs = Math.abs(utcOffsetSeconds);
  const hh = String(Math.floor(abs / 3600)).padStart(2, "0");
  const mm = String(Math.floor((abs % 3600) / 60)).padStart(2, "0");
  return new Date(`${timeStr}${sign}${hh}:${mm}`).toISOString();
}

function meanOfValid(values: (number | null | undefined)[]): { avg: number; count: number } | null {
  const valid = values.filter((v): v is number => v !== null && v !== undefined && Number.isFinite(v));
  if (valid.length === 0) return null;
  const sum = valid.reduce((acc, v) => acc + v, 0);
  return { avg: sum / valid.length, count: valid.length };
}

function wmoWeatherLabel(code: number | null | undefined): string {
  if (code === null || code === undefined || !Number.isFinite(code)) return "Atmospheric Model";
  if (code === 0) return "Clear Sky";
  if (code === 1) return "Mainly Clear";
  if (code === 2) return "Partly Cloudy";
  if (code === 3) return "Overcast";
  if (code === 45 || code === 48) return "Fog / Mist";
  if (code >= 51 && code <= 57) return "Drizzle";
  if (code >= 61 && code <= 67) return "Rain";
  if (code >= 71 && code <= 77) return "Snow";
  if (code >= 80 && code <= 82) return "Rain Showers";
  if (code >= 95) return "Thunderstorm";
  return "Variable Conditions";
}

export class OpenMeteoAdapter {
  private baseUrl: string;
  private weatherUrl: string;
  private geocodeUrl: string;
  private timeoutMs: number;

  constructor(options?: {
    baseUrl?: string;
    weatherUrl?: string;
    geocodeUrl?: string;
    timeoutMs?: number;
  }) {
    this.baseUrl = options?.baseUrl ?? OPEN_METEO_AQ_URL;
    this.weatherUrl = options?.weatherUrl ?? OPEN_METEO_WEATHER_URL;
    this.geocodeUrl = options?.geocodeUrl ?? OPEN_METEO_GEOCODE_URL;
    this.timeoutMs = options?.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  }

  private async fetchIpv4FallbackJson(url: string): Promise<Response | null> {
    if (typeof https?.get !== "function" || !url.startsWith("https://")) {
      return null;
    }
    return await new Promise<Response>((resolve, reject) => {
      const req = https.get(
        url,
        {
          family: 4,
          timeout: this.timeoutMs,
          headers: {
            Accept: "application/json",
            "User-Agent": "Vayura-EverydayAirIntelligence/1.0",
          },
        },
        (res) => {
          const chunks: Buffer[] = [];
          res.on("data", (c) => chunks.push(Buffer.isBuffer(c) ? c : Buffer.from(c)));
          res.on("end", () => {
            const text = Buffer.concat(chunks).toString("utf8");
            const status = res.statusCode ?? 502;
            resolve({
              ok: status >= 200 && status < 300,
              status,
              statusText: res.statusMessage ?? "",
              json: async () => JSON.parse(text),
              text: async () => text,
            } as unknown as Response);
          });
        }
      );
      req.on("timeout", () => {
        req.destroy(new Error(`Open-Meteo API request timed out after ${this.timeoutMs}ms`));
      });
      req.on("error", reject);
    });
  }

  private async fetchWithTimeout(url: string): Promise<Response> {
    let lastError: unknown;

    for (let attempt = 0; attempt < 2; attempt++) {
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

        if (response.status >= 500 && attempt === 0) {
          await new Promise((r) => setTimeout(r, 250));
          continue;
        }

        if (!response.ok) {
          throw new Error(
            `Open-Meteo API request failed with status ${response.status}: ${response.statusText}`
          );
        }

        return response;
      } catch (err: unknown) {
        if (err instanceof Error && err.message.includes("HTTP 429")) {
          throw err;
        }
        if (err instanceof Error && err.name === "AbortError") {
          lastError = new Error(`Open-Meteo API request timed out after ${this.timeoutMs}ms`);
        } else {
          lastError = err;
        }

        // Only try IPv4 node https rescue on real TypeError network failures (never on mocked fetch or explicit AbortError timeouts)
        const isMockedFetch = Boolean((globalThis.fetch as unknown as { mock?: unknown })?.mock);
        const isFetchNetworkErr =
          !isMockedFetch && err instanceof TypeError && err.message.toLowerCase().includes("fetch");

        if (attempt === 0 && isFetchNetworkErr) {
          try {
            const rescue = await this.fetchIpv4FallbackJson(url);
            if (rescue) {
              if (rescue.status === 429) {
                throw new Error("Open-Meteo API rate limit reached (HTTP 429)");
              }
              if (rescue.ok) {
                return rescue;
              }
            }
          } catch {
            // Fall through to retry loop
          }
          await new Promise((r) => setTimeout(r, 250));
          continue;
        }

        if (err instanceof Error && err.name === "AbortError") {
          throw lastError;
        }

        if (attempt === 1) {
          throw lastError;
        }
      } finally {
        clearTimeout(timeoutId);
      }
    }

    throw lastError instanceof Error
      ? lastError
      : new Error("Open-Meteo API request failed");
  }

  /**
   * Retrieves current model-based air quality conditions and trailing 24h/8h model averages
   * for a geographic coordinate pair.
   */
  async getLocationAirQuality(coords: GeoCoordinates): Promise<OpenMeteoLocationAirResult> {
    const url =
      `${this.baseUrl}?latitude=${coords.latitude}&longitude=${coords.longitude}` +
      `&current=pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone,dust,uv_index,european_aqi,us_aqi` +
      `&hourly=pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone` +
      `&past_days=1&forecast_days=1&timezone=auto`;

    const response = await this.fetchWithTimeout(url);
    const data: OpenMeteoHourlyResponse = await response.json();
    const offset = data.utc_offset_seconds ?? 0;

    // 1. Parse instantaneous current model conditions
    const cur = data.current;
    const currentTimestamp = cur?.time
      ? toIsoTimestamp(cur.time, offset)
      : new Date().toISOString();

    const currentPollutants: Partial<Record<PollutantCode, number>> = {};
    const currentUnits: Partial<Record<PollutantCode, "ug/m3" | "mg/m3">> = {};

    const addCurUg = (code: PollutantCode, val: number | null | undefined) => {
      if (val !== null && val !== undefined && Number.isFinite(val)) {
        currentPollutants[code] = Number(val.toFixed(2));
        currentUnits[code] = "ug/m3";
      }
    };

    addCurUg("PM25", cur?.pm2_5);
    addCurUg("PM10", cur?.pm10);
    addCurUg("NO2", cur?.nitrogen_dioxide);
    addCurUg("SO2", cur?.sulphur_dioxide);
    addCurUg("O3", cur?.ozone);

    if (cur?.carbon_monoxide !== null && cur?.carbon_monoxide !== undefined && Number.isFinite(cur.carbon_monoxide)) {
      const normCO = normalizeMeasurement({
        pollutant: "CO",
        concentration: cur.carbon_monoxide,
        unit: "ug/m3",
      });
      if (normCO) {
        currentPollutants.CO = Number(normCO.concentration.toFixed(2));
        currentUnits.CO = normCO.standardUnit;
      }
    }

    const current: CurrentModelSnapshot = {
      timestamp: currentTimestamp,
      usAqi: cur?.us_aqi ?? null,
      europeanAqi: cur?.european_aqi ?? null,
      uvIndex: cur?.uv_index ?? null,
      dust: cur?.dust ?? null,
      pollutants: currentPollutants,
      units: currentUnits,
      dataType: "ESTIMATED",
    };

    // 2. Compute trailing 24h / 8h model averages up to current hour for CPCB-scale evaluation
    const times = data.hourly?.time ?? [];
    const curMs = new Date(currentTimestamp).getTime();

    // Find index of the most recent hourly slot <= currentTimestamp
    let endIdx = -1;
    for (let i = 0; i < times.length; i++) {
      const tMs = new Date(toIsoTimestamp(times[i]!, offset)).getTime();
      if (tMs <= curMs) {
        endIdx = i;
      }
    }

    const trailingAverages: OpenMeteoLocationAirResult["trailingAverages"] = [];
    const recentHourly: RecentHourlyAirEntry[] = [];

    if (endIdx >= 0) {
      const start24Idx = Math.max(0, endIdx - 23);
      const start8Idx = Math.max(0, endIdx - 7);

      // Build trailing 24-hour model series for trend charting
      for (let i = start24Idx; i <= endIdx; i++) {
        const tStr = times[i];
        if (!tStr) continue;
        const pollutants: Partial<Record<PollutantCode, number>> = {};
        const units: Partial<Record<PollutantCode, "ug/m3" | "mg/m3">> = {};

        const addPt = (code: PollutantCode, val: number | null | undefined) => {
          if (val !== null && val !== undefined && Number.isFinite(val)) {
            pollutants[code] = Number(val.toFixed(2));
            units[code] = "ug/m3";
          }
        };

        addPt("PM25", data.hourly.pm2_5?.[i]);
        addPt("PM10", data.hourly.pm10?.[i]);
        addPt("NO2", data.hourly.nitrogen_dioxide?.[i]);
        addPt("SO2", data.hourly.sulphur_dioxide?.[i]);
        addPt("O3", data.hourly.ozone?.[i]);

        const rawCo = data.hourly.carbon_monoxide?.[i];
        if (rawCo !== null && rawCo !== undefined && Number.isFinite(rawCo)) {
          const normCo = normalizeMeasurement({ pollutant: "CO", concentration: rawCo, unit: "ug/m3" });
          if (normCo) {
            pollutants.CO = Number(normCo.concentration.toFixed(2));
            units.CO = normCo.standardUnit;
          }
        }

        recentHourly.push({
          timestamp: toIsoTimestamp(tStr, offset),
          pollutants,
          units,
          dataType: "ESTIMATED",
        });
      }

      const slice24 = (arr?: (number | null)[]) => (arr ? arr.slice(start24Idx, endIdx + 1) : []);
      const slice8 = (arr?: (number | null)[]) => (arr ? arr.slice(start8Idx, endIdx + 1) : []);

      // 24h-averaged pollutants: PM2.5, PM10, NO2, SO2
      const add24h = (code: PollutantCode, arr?: (number | null)[]) => {
        const res = meanOfValid(slice24(arr));
        if (res) {
          trailingAverages.push({
            pollutant: code,
            concentration: Number(res.avg.toFixed(2)),
            unit: "ug/m3",
            averagingPeriodHours: 24,
            dataAvailabilityHours: res.count,
          });
        }
      };

      add24h("PM25", data.hourly.pm2_5);
      add24h("PM10", data.hourly.pm10);
      add24h("NO2", data.hourly.nitrogen_dioxide);
      add24h("SO2", data.hourly.sulphur_dioxide);

      // 8h-averaged pollutants: O3, CO (availability counted over the 24h window per CPCB rules)
      const o3Window24 = meanOfValid(slice24(data.hourly.ozone));
      const o3Window8 = meanOfValid(slice8(data.hourly.ozone));
      if (o3Window8 && o3Window24) {
        const avgO3 = Number(o3Window8.avg.toFixed(2));
        trailingAverages.push({
          pollutant: "O3",
          concentration: avgO3,
          unit: "ug/m3",
          averagingPeriodHours: avgO3 > 200 ? 1 : 8,
          dataAvailabilityHours: o3Window24.count,
        });
      }

      const coWindow24 = meanOfValid(slice24(data.hourly.carbon_monoxide));
      const coWindow8 = meanOfValid(slice8(data.hourly.carbon_monoxide));
      if (coWindow8 && coWindow24) {
        const normCO = normalizeMeasurement({
          pollutant: "CO",
          concentration: coWindow8.avg,
          unit: "ug/m3",
        });
        if (normCO) {
          trailingAverages.push({
            pollutant: "CO",
            concentration: Number(normCO.concentration.toFixed(2)),
            unit: normCO.standardUnit,
            averagingPeriodHours: 8,
            dataAvailabilityHours: coWindow24.count,
          });
        }
      }
    }

    return {
      provider: "Open-Meteo",
      model: "CAMS / ECMWF Atmospheric Chemistry",
      coordinates: {
        latitude: data.latitude,
        longitude: data.longitude,
      },
      timezone: data.timezone,
      elevation: data.elevation,
      retrievalTimestamp: new Date().toISOString(),
      current,
      recentHourly,
      trailingAverages,
      attribution: {
        name: "Open-Meteo / Copernicus Atmosphere Monitoring Service (CAMS)",
        provider: "Open-Meteo",
        url: "https://open-meteo.com/en/docs/air-quality-api",
        license: "Creative Commons Attribution 4.0 International (CC BY 4.0)",
        disclaimer:
          "Atmospheric chemical model estimation. Not a physical ground monitoring station measurement.",
      },
    };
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
    const offset = data.utc_offset_seconds ?? 0;

    const hourlyEntries: HourlyForecastEntry[] = [];
    const times = data.hourly?.time || [];

    for (let i = 0; i < times.length; i++) {
      const timeStr = times[i]!;
      const pollutants: Record<string, number | null> = {};
      const units: Record<string, "ug/m3" | "mg/m3"> = {};

      const rawPm25 = data.hourly.pm2_5?.[i];
      if (rawPm25 !== null && rawPm25 !== undefined && Number.isFinite(rawPm25)) {
        pollutants.PM25 = Number(rawPm25.toFixed(2));
        units.PM25 = "ug/m3";
      }

      const rawPm10 = data.hourly.pm10?.[i];
      if (rawPm10 !== null && rawPm10 !== undefined && Number.isFinite(rawPm10)) {
        pollutants.PM10 = Number(rawPm10.toFixed(2));
        units.PM10 = "ug/m3";
      }

      const rawNo2 = data.hourly.nitrogen_dioxide?.[i];
      if (rawNo2 !== null && rawNo2 !== undefined && Number.isFinite(rawNo2)) {
        pollutants.NO2 = Number(rawNo2.toFixed(2));
        units.NO2 = "ug/m3";
      }

      const rawSo2 = data.hourly.sulphur_dioxide?.[i];
      if (rawSo2 !== null && rawSo2 !== undefined && Number.isFinite(rawSo2)) {
        pollutants.SO2 = Number(rawSo2.toFixed(2));
        units.SO2 = "ug/m3";
      }

      const rawO3 = data.hourly.ozone?.[i];
      if (rawO3 !== null && rawO3 !== undefined && Number.isFinite(rawO3)) {
        pollutants.O3 = Number(rawO3.toFixed(2));
        units.O3 = "ug/m3";
      }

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

      const rawUsAqi = data.hourly.us_aqi?.[i];
      const rawEuAqi = data.hourly.european_aqi?.[i];
      const rawUv = data.hourly.uv_index?.[i];

      hourlyEntries.push({
        timestamp: toIsoTimestamp(timeStr, offset),
        pollutants: pollutants as Record<PollutantCode, number | null>,
        units: units as Record<PollutantCode, "ug/m3" | "mg/m3">,
        ...(rawUsAqi !== undefined && rawUsAqi !== null ? { usAqi: rawUsAqi } : {}),
        ...(rawEuAqi !== undefined && rawEuAqi !== null ? { europeanAqi: rawEuAqi } : {}),
        ...(rawUv !== undefined && rawUv !== null ? { uvIndex: rawUv } : {}),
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

  /**
   * Searches cities/locations globally using the Open-Meteo Geocoding API.
   */
  async searchLocations(query: string, count = 6): Promise<GeocodeLocationResult[]> {
    const trimmed = query.trim();
    if (trimmed.length < 2) return [];

    const url = `${this.geocodeUrl}?name=${encodeURIComponent(trimmed)}&count=${count}&language=en&format=json`;
    const response = await this.fetchWithTimeout(url);
    const json = await response.json();

    const results: Array<{
      id: number;
      name: string;
      latitude: number;
      longitude: number;
      country?: string;
      country_code?: string;
      admin1?: string;
      elevation?: number;
      timezone?: string;
    }> = json.results || [];

    return results.map((r) => ({
      id: r.id,
      name: r.name,
      latitude: r.latitude,
      longitude: r.longitude,
      country: r.country,
      countryCode: r.country_code,
      admin1: r.admin1,
      elevation: r.elevation,
      timezone: r.timezone,
    }));
  }

  /**
   * Retrieves current weather, visibility, wind, pressure, and atmospheric
   * boundary layer height context from Open-Meteo Weather API.
   */
  async getLocationWeather(coords: GeoCoordinates): Promise<LocationWeatherPayload> {
    const url =
      `${this.weatherUrl}?latitude=${coords.latitude}&longitude=${coords.longitude}` +
      `&current=temperature_2m,relative_humidity_2m,apparent_temperature,wind_speed_10m,wind_direction_10m,surface_pressure,cloud_cover,weather_code,visibility` +
      `&hourly=temperature_2m,relative_humidity_2m,wind_speed_10m,boundary_layer_height` +
      `&forecast_days=2&timezone=auto`;

    const response = await this.fetchWithTimeout(url);
    const data = await response.json();
    const offset = data.utc_offset_seconds ?? 0;
    const cur = data.current ?? {};
    const curTimestamp = cur.time
      ? toIsoTimestamp(cur.time, offset)
      : new Date().toISOString();

    const times: string[] = data.hourly?.time ?? [];
    const curMs = new Date(curTimestamp).getTime();

    // Find closest hourly slot for boundary layer height (not exposed in `current` directly)
    let closestBlh: number | null = null;
    let bestDiff = Infinity;
    const hourly: HourlyWeatherEntry[] = [];

    for (let i = 0; i < times.length; i++) {
      const iso = toIsoTimestamp(times[i]!, offset);
      const blh = data.hourly?.boundary_layer_height?.[i] ?? null;
      const diff = Math.abs(new Date(iso).getTime() - curMs);
      if (diff < bestDiff && blh !== null && Number.isFinite(blh)) {
        bestDiff = diff;
        closestBlh = Math.round(blh);
      }

      hourly.push({
        timestamp: iso,
        temperatureC: data.hourly?.temperature_2m?.[i] ?? null,
        relativeHumidityPct: data.hourly?.relative_humidity_2m?.[i] ?? null,
        windSpeedKmh: data.hourly?.wind_speed_10m?.[i] ?? null,
        boundaryLayerHeightM: blh !== null && Number.isFinite(blh) ? Math.round(blh) : null,
        dataType: "FORECAST",
      });
    }

    const weatherCode =
      typeof cur.weather_code === "number" && Number.isFinite(cur.weather_code)
        ? cur.weather_code
        : null;

    const current: CurrentWeatherSnapshot = {
      timestamp: curTimestamp,
      temperatureC: cur.temperature_2m ?? null,
      apparentTemperatureC: cur.apparent_temperature ?? null,
      relativeHumidityPct: cur.relative_humidity_2m ?? null,
      windSpeedKmh: cur.wind_speed_10m ?? null,
      windDirectionDeg: cur.wind_direction_10m ?? null,
      surfacePressureHpa: cur.surface_pressure ?? null,
      cloudCoverPct: cur.cloud_cover ?? null,
      visibilityMeters: cur.visibility ?? null,
      boundaryLayerHeightM: closestBlh,
      weatherCode,
      weatherLabel: wmoWeatherLabel(weatherCode),
      dataType: "ESTIMATED",
    };

    return {
      success: true,
      dataType: "ESTIMATED",
      provider: "Open-Meteo Weather",
      coordinates: {
        latitude: data.latitude ?? coords.latitude,
        longitude: data.longitude ?? coords.longitude,
      },
      timezone: data.timezone,
      retrievalTimestamp: new Date().toISOString(),
      current,
      hourly: hourly.slice(0, 48),
      attribution: {
        name: "Open-Meteo Weather Forecast API",
        provider: "Open-Meteo",
        url: "https://open-meteo.com/en/docs",
        license: "Creative Commons Attribution 4.0 International (CC BY 4.0)",
        disclaimer: "Numerical weather model output. Not a physical ground station sensor.",
      },
    };
  }
}

export const defaultOpenMeteo = new OpenMeteoAdapter();
