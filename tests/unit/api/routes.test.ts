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
import { defaultOpenMeteo } from "@/lib/providers/openmeteo";
import { GET as getAirQuality } from "@/app/api/air-quality/route";
import { GET as getForecast } from "@/app/api/forecast/route";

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
  });
});
