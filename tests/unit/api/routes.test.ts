/**
 * VAYURA — Air Quality Intelligence Platform
 * tests/unit/api/routes.test.ts
 *
 * Route handler integration tests for:
 * - GET /api/air-quality
 * - GET /api/forecast
 */

import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { defaultCache } from "@/lib/cache/cache-manager";
import { AirQualityQuerySchema, ForecastQuerySchema } from "@/lib/data/types";
import { defaultOpenMeteo } from "@/lib/providers/openmeteo";
import { GET as getAirQuality } from "@/app/api/air-quality/route";
import { GET as getForecast } from "@/app/api/forecast/route";
import { GET as getWeather } from "@/app/api/weather/route";
import { GET as getGeocode } from "@/app/api/geocode/route";

describe("API Route Handlers", () => {
  beforeEach(() => {
    defaultCache.clear();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    defaultCache.clear();
  });

  describe("GET /api/air-quality", () => {
    it("returns 400 if coordinates are missing", async () => {
      const req = new NextRequest("http://localhost:3000/api/air-quality");
      const response = await getAirQuality(req);
      const json = await response.json();

      expect(response.status).toBe(400);
      expect(json.success).toBe(false);
    });

    it("computes ESTIMATED CPCB-scale AQI from trailing Open-Meteo model averages", async () => {
      vi.spyOn(defaultOpenMeteo, "getLocationAirQuality").mockResolvedValue({
        provider: "Open-Meteo",
        model: "CAMS / ECMWF Atmospheric Chemistry",
        coordinates: { latitude: 28.6, longitude: 77.2 },
        timezone: "Asia/Kolkata",
        elevation: 214,
        retrievalTimestamp: "2026-11-25T12:00:00.000Z",
        current: {
          timestamp: "2026-11-25T12:00:00.000Z",
          usAqi: 180,
          europeanAqi: 85,
          uvIndex: 2.5,
          dust: 4.0,
          pollutants: { PM25: 110, PM10: 140, NO2: 60 },
          units: { PM25: "ug/m3", PM10: "ug/m3", NO2: "ug/m3" },
          dataType: "ESTIMATED",
        },
        trailingAverages: [
          {
            pollutant: "PM25",
            concentration: 100,
            unit: "ug/m3",
            averagingPeriodHours: 24,
            dataAvailabilityHours: 24,
          },
          {
            pollutant: "PM10",
            concentration: 140,
            unit: "ug/m3",
            averagingPeriodHours: 24,
            dataAvailabilityHours: 24,
          },
          {
            pollutant: "NO2",
            concentration: 55,
            unit: "ug/m3",
            averagingPeriodHours: 24,
            dataAvailabilityHours: 24,
          },
        ],
        attribution: {
          name: "Open-Meteo / CAMS",
          provider: "Open-Meteo",
          url: "https://open-meteo.com/en/docs/air-quality-api",
          license: "CC BY 4.0",
          disclaimer: "Atmospheric model estimation.",
        },
      });

      const req = new NextRequest("http://localhost:3000/api/air-quality?lat=28.6&lon=77.2");
      const response = await getAirQuality(req);
      const json = await response.json();

      expect(response.status).toBe(200);
      expect(json.success).toBe(true);
      expect(json.dataType).toBe("ESTIMATED");
      expect(json.aqi.status).toBe("SUCCESS");
      expect(json.aqi.dataType).toBe("ESTIMATED");
      expect(json.aqi.aqi).toBeGreaterThan(200);
      expect(json.current.usAqi).toBe(180);
    });
  });

  describe("GET /api/forecast", () => {
    it("returns 400 when coordinates are missing", async () => {
      const req = new NextRequest("http://localhost:3000/api/forecast");
      const response = await getForecast(req);
      expect(response.status).toBe(400);
    });

    it("returns forecast entries for valid coordinates", async () => {
      vi.spyOn(defaultOpenMeteo, "getHourlyForecast").mockResolvedValue({
        provider: "Open-Meteo",
        model: "CAMS / ECMWF Atmospheric Chemistry",
        coordinates: { latitude: 28.6, longitude: 77.2 },
        retrievalTimestamp: "2026-11-25T12:00:00.000Z",
        dataType: "FORECAST",
        forecastDays: 2,
        hourly: [
          {
            timestamp: "2026-11-25T13:00:00.000Z",
            pollutants: {
              PM25: 90,
              PM10: 120,
              NO2: 40,
              SO2: 10,
              O3: 30,
              CO: 1.1,
              NH3: null,
              PB: null,
            },
            units: {
              PM25: "ug/m3",
              PM10: "ug/m3",
              NO2: "ug/m3",
              SO2: "ug/m3",
              O3: "ug/m3",
              CO: "mg/m3",
              NH3: "ug/m3",
              PB: "ug/m3",
            },
            dataType: "FORECAST",
          },
        ],
        attribution: {
          name: "Open-Meteo / CAMS",
          provider: "Open-Meteo",
          url: "https://open-meteo.com/en/docs/air-quality-api",
          license: "CC BY 4.0",
        },
      });

      const req = new NextRequest("http://localhost:3000/api/forecast?lat=28.6&lon=77.2&days=2");
      const response = await getForecast(req);
      const json = await response.json();

      expect(response.status).toBe(200);
      expect(json.success).toBe(true);
      expect(json.dataType).toBe("FORECAST");
      expect(json.hourly).toHaveLength(1);
    });

    it("returns 400 when days or coordinates are out of range", async () => {
      const req = new NextRequest("http://localhost:3000/api/forecast?lat=28.6&lon=77.2&days=8");
      const response = await getForecast(req);
      expect(response.status).toBe(400);
    });

    it("maps upstream 429, timeout, and fallback failures for /api/forecast", async () => {
      vi.spyOn(defaultOpenMeteo, "getHourlyForecast")
        .mockRejectedValueOnce(new Error("Open-Meteo API rate limit reached (HTTP 429)"))
        .mockRejectedValueOnce(new Error("Open-Meteo API request timed out after 10000ms"))
        .mockRejectedValueOnce(new Error("Upstream failure"));

      const rateRes = await getForecast(
        new NextRequest("http://localhost:3000/api/forecast?lat=28.6&lon=77.2")
      );
      expect(rateRes.status).toBe(429);
      expect(await rateRes.json()).toEqual({
        success: false,
        error: "Open-Meteo forecast API rate limit reached. Please wait a moment.",
      });

      const timeoutRes = await getForecast(
        new NextRequest("http://localhost:3000/api/forecast?lat=28.6&lon=77.2")
      );
      expect(timeoutRes.status).toBe(504);

      const errRes = await getForecast(
        new NextRequest("http://localhost:3000/api/forecast?lat=28.6&lon=77.2")
      );
      expect(errRes.status).toBe(502);
    });
  });

  describe("GET /api/air-quality error classification and bounds", () => {
    it("returns 400 for out-of-range coordinates", async () => {
      const res = await getAirQuality(
        new NextRequest("http://localhost:3000/api/air-quality?lat=95&lon=77.2")
      );
      expect(res.status).toBe(400);
    });

    it("maps upstream 429, timeout, and fallback failures for /api/air-quality", async () => {
      vi.spyOn(defaultOpenMeteo, "getLocationAirQuality")
        .mockRejectedValueOnce(new Error("Open-Meteo API rate limit reached (HTTP 429)"))
        .mockRejectedValueOnce(new Error("Open-Meteo API request timed out after 10000ms"))
        .mockRejectedValueOnce(new Error("Bad gateway payload"));

      const rateRes = await getAirQuality(
        new NextRequest("http://localhost:3000/api/air-quality?lat=28.6&lon=77.2")
      );
      expect(rateRes.status).toBe(429);
      expect(await rateRes.json()).toEqual({
        success: false,
        error: "Air quality service rate limit reached. Please wait a moment and try again.",
      });

      const timeoutRes = await getAirQuality(
        new NextRequest("http://localhost:3000/api/air-quality?lat=28.6&lon=77.2")
      );
      expect(timeoutRes.status).toBe(504);

      const errRes = await getAirQuality(
        new NextRequest("http://localhost:3000/api/air-quality?lat=28.6&lon=77.2")
      );
      expect(errRes.status).toBe(502);
    });
  });

  describe("GET /api/weather", () => {
    it("returns 400 when coordinates are missing or invalid", async () => {
      const missingRes = await getWeather(new NextRequest("http://localhost:3000/api/weather"));
      expect(missingRes.status).toBe(400);

      const invalidRes = await getWeather(
        new NextRequest("http://localhost:3000/api/weather?lat=12.9&lon=181")
      );
      expect(invalidRes.status).toBe(400);
    });

    it("returns weather payload on valid coordinates", async () => {
      vi.spyOn(defaultOpenMeteo, "getLocationWeather").mockResolvedValue({
        success: true,
        dataType: "ESTIMATED",
        provider: "Open-Meteo Weather",
        coordinates: { latitude: 17.385, longitude: 78.4867 },
        retrievalTimestamp: "2026-11-28T00:00:00.000Z",
        current: {
          timestamp: "2026-11-28T00:00:00.000Z",
          temperatureC: 24,
          apparentTemperatureC: 24,
          relativeHumidityPct: 55,
          windSpeedKmh: 9,
          windDirectionDeg: 180,
          surfacePressureHpa: 1012,
          cloudCoverPct: 20,
          visibilityMeters: 9000,
          boundaryLayerHeightM: 650,
          weatherCode: 1,
          weatherLabel: "Mainly clear",
          dataType: "ESTIMATED",
        },
        hourly: [],
        attribution: {
          name: "Open-Meteo Weather Forecast API",
          provider: "Open-Meteo",
          url: "https://open-meteo.com/en/docs",
          license: "CC BY 4.0",
        },
      });

      const res = await getWeather(
        new NextRequest("http://localhost:3000/api/weather?lat=17.385&lon=78.4867")
      );
      const json = await res.json();
      expect(res.status).toBe(200);
      expect(json.success).toBe(true);
      expect(json.dataType).toBe("ESTIMATED");
    });

    it("maps upstream 429, timeout, and generic failures for /api/weather", async () => {
      vi.spyOn(defaultOpenMeteo, "getLocationWeather")
        .mockRejectedValueOnce(new Error("Open-Meteo API rate limit reached (HTTP 429)"))
        .mockRejectedValueOnce(new Error("Open-Meteo API request timed out after 10000ms"))
        .mockRejectedValueOnce(new Error("Unexpected upstream failure"));

      const rateRes = await getWeather(
        new NextRequest("http://localhost:3000/api/weather?lat=17.385&lon=78.4867")
      );
      expect(rateRes.status).toBe(429);
      expect(await rateRes.json()).toEqual({
        success: false,
        error: "Weather service rate limit reached. Please wait a moment and try again.",
      });

      const timeoutRes = await getWeather(
        new NextRequest("http://localhost:3000/api/weather?lat=17.385&lon=78.4867")
      );
      expect(timeoutRes.status).toBe(504);

      const errRes = await getWeather(
        new NextRequest("http://localhost:3000/api/weather?lat=17.385&lon=78.4867")
      );
      expect(errRes.status).toBe(502);
    });
  });

  describe("GET /api/geocode", () => {
    it("returns 400 when query is missing or shorter than 2 characters", async () => {
      const emptyRes = await getGeocode(new NextRequest("http://localhost:3000/api/geocode"));
      expect(emptyRes.status).toBe(400);

      const shortRes = await getGeocode(new NextRequest("http://localhost:3000/api/geocode?q=%20a%20"));
      expect(shortRes.status).toBe(400);
    });

    it("returns matching locations on a valid query", async () => {
      vi.spyOn(defaultOpenMeteo, "searchLocations").mockResolvedValue([
        {
          id: 1,
          name: "Delhi",
          latitude: 28.6139,
          longitude: 77.209,
          country: "India",
          countryCode: "IN",
        },
      ]);

      const res = await getGeocode(new NextRequest("http://localhost:3000/api/geocode?q=Delhi"));
      const json = await res.json();
      expect(res.status).toBe(200);
      expect(json.success).toBe(true);
      expect(json.results).toHaveLength(1);
      expect(json.results[0].name).toBe("Delhi");
    });

    it("maps upstream 429, timeout, and generic failures for /api/geocode", async () => {
      vi.spyOn(defaultOpenMeteo, "searchLocations")
        .mockRejectedValueOnce(new Error("Open-Meteo API rate limit reached (HTTP 429)"))
        .mockRejectedValueOnce(new Error("Open-Meteo API request timed out after 10000ms"))
        .mockRejectedValueOnce(new Error("DNS failure"));

      const rateRes = await getGeocode(new NextRequest("http://localhost:3000/api/geocode?q=Kochi"));
      expect(rateRes.status).toBe(429);
      expect(await rateRes.json()).toEqual({
        success: false,
        error: "Location search rate limit reached. Please wait a moment and try again.",
      });

      const timeoutRes = await getGeocode(new NextRequest("http://localhost:3000/api/geocode?q=Kochi"));
      expect(timeoutRes.status).toBe(504);

      const errRes = await getGeocode(new NextRequest("http://localhost:3000/api/geocode?q=Kochi"));
      expect(errRes.status).toBe(502);
    });
  });

  describe("Coordinate query schemas", () => {
    it("accepts boundary coordinates and preserves ForecastQuerySchema defaults", () => {
      expect(AirQualityQuerySchema.parse({ lat: "-90", lon: "180" })).toEqual({
        lat: -90,
        lon: 180,
      });
      expect(ForecastQuerySchema.parse({ lat: "90", lon: "-180" })).toEqual({
        lat: 90,
        lon: -180,
        days: 2,
      });
      expect(ForecastQuerySchema.parse({ lat: "17.4", lon: "78.5", days: "5" })).toEqual({
        lat: 17.4,
        lon: 78.5,
        days: 5,
      });
    });

    it("rejects out-of-bounds coordinates, non-numeric inputs, and invalid forecast days", () => {
      expect(AirQualityQuerySchema.safeParse({ lat: "-90.1", lon: "0" }).success).toBe(false);
      expect(AirQualityQuerySchema.safeParse({ lat: "0", lon: "180.1" }).success).toBe(false);
      expect(AirQualityQuerySchema.safeParse({ lat: "abc", lon: "77" }).success).toBe(false);

      expect(ForecastQuerySchema.safeParse({ lat: "91", lon: "77" }).success).toBe(false);
      expect(ForecastQuerySchema.safeParse({ lat: "28", lon: "77", days: "0" }).success).toBe(false);
      expect(ForecastQuerySchema.safeParse({ lat: "28", lon: "77", days: "8" }).success).toBe(false);
      expect(ForecastQuerySchema.safeParse({ lat: "28", lon: "77", days: "2.5" }).success).toBe(false);
    });
  });
});
