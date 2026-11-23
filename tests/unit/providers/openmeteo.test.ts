/**
 * VAYURA — Air Quality Intelligence Platform
 * tests/unit/providers/openmeteo.test.ts
 */

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { OpenMeteoAdapter } from "@/lib/providers/openmeteo";
import { GeoCoordinates } from "@/lib/data/types";

describe("Open-Meteo Air Quality Forecast Provider Adapter", () => {
  const originalFetch = global.fetch;
  let adapter: OpenMeteoAdapter;

  beforeEach(() => {
    adapter = new OpenMeteoAdapter({
      baseUrl: "https://air-quality-api.open-meteo.com/v1/air-quality",
      timeoutMs: 1000,
    });
  });

  afterEach(() => {
    global.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  describe("getHourlyForecast()", () => {
    it("fetches, parses hourly forecast, and converts Carbon Monoxide to mg/m3", async () => {
      const mockCoords: GeoCoordinates = { latitude: 28.6139, longitude: 77.209 };

      const mockApiResponse = {
        latitude: 28.625,
        longitude: 77.25,
        hourly: {
          time: ["2026-11-23T00:00", "2026-11-23T01:00"],
          pm10: [150.4, 142.1],
          pm2_5: [85.2, 78.9],
          carbon_monoxide: [850.0, 920.0], // Open-Meteo sends CO in µg/m³! Must convert to mg/m³
          nitrogen_dioxide: [45.1, 40.2],
          sulphur_dioxide: [12.0, 11.5],
          ozone: [35.0, 28.0],
        },
        hourly_units: {
          pm10: "μg/m³",
          pm2_5: "μg/m³",
          carbon_monoxide: "μg/m³",
          nitrogen_dioxide: "μg/m³",
          sulphur_dioxide: "μg/m³",
          ozone: "μg/m³",
        },
      };

      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => mockApiResponse,
      } as unknown as Response);

      const forecast = await adapter.getHourlyForecast(mockCoords, 2);

      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining("latitude=28.6139&longitude=77.209&hourly=pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone&forecast_days=2"),
        expect.any(Object)
      );

      expect(forecast.provider).toBe("Open-Meteo");
      expect(forecast.dataType).toBe("FORECAST");
      expect(forecast.forecastDays).toBe(2);
      expect(forecast.hourly).toHaveLength(2);

      const hour0 = forecast.hourly[0];
      expect(hour0.pollutants.PM25).toBe(85.2);
      expect(hour0.units.PM25).toBe("ug/m3");

      expect(hour0.pollutants.PM10).toBe(150.4);
      expect(hour0.units.PM10).toBe("ug/m3");

      // Verify CO conversion: 850 µg/m³ -> 0.85 mg/m³
      expect(hour0.pollutants.CO).toBe(0.85);
      expect(hour0.units.CO).toBe("mg/m3");

      expect(hour0.pollutants.NO2).toBe(45.1);
      expect(hour0.pollutants.SO2).toBe(12.0);
      expect(hour0.pollutants.O3).toBe(35.0);

      // Verify attribution
      expect(forecast.attribution.provider).toBe("Open-Meteo");
      expect(forecast.attribution.disclaimer).toContain("Atmospheric numerical model forecast");
    });

    it("clamps forecast days between 1 and 7", async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({
          latitude: 28,
          longitude: 77,
          hourly: { time: [] },
        }),
      } as unknown as Response);

      // Test with days = 10 -> clamped to 7
      await adapter.getHourlyForecast({ latitude: 28, longitude: 77 }, 10);
      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining("forecast_days=7"),
        expect.any(Object)
      );

      // Test with days = -2 -> clamped to 1
      await adapter.getHourlyForecast({ latitude: 28, longitude: 77 }, -2);
      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining("forecast_days=1"),
        expect.any(Object)
      );
    });
  });

  describe("Error Handling", () => {
    it("handles HTTP 429 rate limit errors", async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: false,
        status: 429,
        statusText: "Rate Limit Exceeded",
      } as unknown as Response);

      await expect(
        adapter.getHourlyForecast({ latitude: 28, longitude: 77 }, 2)
      ).rejects.toThrow("Open-Meteo API rate limit reached (HTTP 429)");
    });

    it("handles HTTP 500 server errors", async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: false,
        status: 500,
        statusText: "Internal Error",
      } as unknown as Response);

      await expect(
        adapter.getHourlyForecast({ latitude: 28, longitude: 77 }, 2)
      ).rejects.toThrow("Open-Meteo API request failed with status 500");
    });

    it("handles request timeouts", async () => {
      const abortError = new Error("The operation was aborted");
      abortError.name = "AbortError";
      global.fetch = vi.fn().mockRejectedValue(abortError);

      await expect(
        adapter.getHourlyForecast({ latitude: 28, longitude: 77 }, 2)
      ).rejects.toThrow("Open-Meteo API request timed out after 1000ms");
    });
  });
});
