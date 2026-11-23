/**
 * VAYURA — Air Quality Intelligence Platform
 * tests/unit/providers/openaq.test.ts
 */

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { OpenAQAdapter } from "@/lib/providers/openaq";
import { GeoCoordinates } from "@/lib/data/types";

describe("OpenAQ API v3 Provider Adapter", () => {
  const originalFetch = global.fetch;
  let adapter: OpenAQAdapter;

  beforeEach(() => {
    adapter = new OpenAQAdapter({
      baseUrl: "https://api.openaq.org/v3",
      apiKey: "test-api-key",
      timeoutMs: 1000,
    });
  });

  afterEach(() => {
    global.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  describe("getNearbyLocations()", () => {
    it("discovers, maps, and sorts locations by proximity", async () => {
      const mockCenter: GeoCoordinates = { latitude: 28.6139, longitude: 77.209 }; // Delhi

      const mockApiResponse = {
        results: [
          {
            id: 101,
            name: "Far Station, Meerut",
            locality: "Meerut",
            country: { code: "IN", name: "India" },
            coordinates: { latitude: 28.9845, longitude: 77.7064 }, // ~65 km
            sensors: [
              { id: 1, name: "pm25", parameter: { name: "pm25", units: "µg/m³" } },
            ],
            datetimeLast: { utc: "2026-11-23T10:00:00Z" },
          },
          {
            id: 102,
            name: "Near Station, ITO Delhi",
            locality: "Delhi",
            country: { code: "IN", name: "India" },
            coordinates: { latitude: 28.6289, longitude: 77.2411 }, // ~3.5 km
            sensors: [
              { id: 2, name: "pm25", parameter: { name: "pm25", units: "µg/m³" } },
              { id: 3, name: "pm10", parameter: { name: "pm10", units: "µg/m³" } },
              { id: 4, name: "no2", parameter: { name: "no2", units: "µg/m³" } },
            ],
            datetimeLast: { utc: "2026-11-23T11:00:00Z" },
          },
        ],
      };

      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => mockApiResponse,
      } as unknown as Response);

      const stations = await adapter.getNearbyLocations(mockCenter, 100);

      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringContaining("/locations?coordinates=28.6139,77.209&radius=100000"),
        expect.objectContaining({
          headers: expect.objectContaining({
            "X-API-Key": "test-api-key",
          }),
        })
      );

      expect(stations).toHaveLength(2);
      // Verify sorting: ITO Delhi is closer than Meerut
      expect(stations[0].id).toBe("102");
      expect(stations[0].name).toBe("Near Station, ITO Delhi");
      expect(stations[0].pollutantsMonitored).toEqual(["PM25", "PM10", "NO2"]);
      expect(stations[0].distanceKm).toBeLessThan(stations[1].distanceKm!);
    });

    it("filters out records lacking valid coordinates", async () => {
      const mockApiResponse = {
        results: [
          {
            id: 999,
            name: "Invalid Location",
            coordinates: null,
          },
        ],
      };

      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => mockApiResponse,
      } as unknown as Response);

      const stations = await adapter.getNearbyLocations({ latitude: 28, longitude: 77 });
      expect(stations).toEqual([]);
    });
  });

  describe("getLatestMeasurements()", () => {
    it("fetches, normalizes, and validates physical observations", async () => {
      const mockApiResponse = {
        results: [
          {
            parameter: { id: 1, name: "pm25", units: "µg/m³" },
            value: 145.2,
            datetime: { utc: new Date().toISOString() },
            coordinates: { latitude: 28.62, longitude: 77.24 },
          },
          {
            parameter: { id: 2, name: "pm10", units: "ug/m3" },
            value: 230.5,
            datetime: { utc: new Date().toISOString() },
            coordinates: { latitude: 28.62, longitude: 77.24 },
          },
          {
            parameter: { id: 3, name: "co", units: "mg/m3" },
            value: 2.4,
            datetime: { utc: new Date().toISOString() },
            coordinates: { latitude: 28.62, longitude: 77.24 },
          },
        ],
      };

      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => mockApiResponse,
      } as unknown as Response);

      const observations = await adapter.getLatestMeasurements("102");

      expect(observations).toHaveLength(3);
      expect(observations[0].pollutant).toBe("PM25");
      expect(observations[0].concentration).toBe(145.2);
      expect(observations[0].unit).toBe("ug/m3");
      expect(observations[0].dataType).toBe("OBSERVED");
      expect(observations[0].qualityStatus).toBe("VALID");

      expect(observations[2].pollutant).toBe("CO");
      expect(observations[2].concentration).toBe(2.4);
      expect(observations[2].unit).toBe("mg/m3");
    });

    it("flags measurements older than 24h as STALE", async () => {
      const staleTimestamp = new Date(Date.now() - 36 * 60 * 60 * 1000).toISOString(); // 36 hours ago

      const mockApiResponse = {
        results: [
          {
            parameter: { id: 1, name: "pm25", units: "ug/m3" },
            value: 88.0,
            datetime: { utc: staleTimestamp },
          },
        ],
      };

      global.fetch = vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => mockApiResponse,
      } as unknown as Response);

      const observations = await adapter.getLatestMeasurements("102");

      expect(observations).toHaveLength(1);
      expect(observations[0].qualityStatus).toBe("STALE");
    });
  });

  describe("Error Handling", () => {
    it("handles HTTP 429 rate limit errors", async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: false,
        status: 429,
        statusText: "Too Many Requests",
      } as unknown as Response);

      await expect(
        adapter.getNearbyLocations({ latitude: 28, longitude: 77 })
      ).rejects.toThrow("OpenAQ API rate limit exceeded (HTTP 429)");
    });

    it("handles upstream HTTP 500 errors", async () => {
      global.fetch = vi.fn().mockResolvedValue({
        ok: false,
        status: 500,
        statusText: "Internal Server Error",
      } as unknown as Response);

      await expect(
        adapter.getLatestMeasurements("102")
      ).rejects.toThrow("OpenAQ API request failed with status 500");
    });

    it("handles request timeouts", async () => {
      const abortError = new Error("The operation was aborted");
      abortError.name = "AbortError";
      global.fetch = vi.fn().mockRejectedValue(abortError);

      await expect(
        adapter.getNearbyLocations({ latitude: 28, longitude: 77 })
      ).rejects.toThrow("OpenAQ API request timed out after 1000ms");
    });
  });
});
