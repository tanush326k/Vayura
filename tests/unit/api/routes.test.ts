/**
 * VAYURA — Air Quality Intelligence Platform
 * tests/unit/api/routes.test.ts
 *
 * Route handler integration tests for:
 * - GET /api/stations
 * - GET /api/air-quality
 * - GET /api/forecast
 */

import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { defaultCache } from "@/lib/cache/cache-manager";
import { defaultOpenAQ } from "@/lib/providers/openaq";
import { defaultOpenMeteo } from "@/lib/providers/openmeteo";
import { GET as getStations } from "@/app/api/stations/route";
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

  describe("GET /api/stations", () => {
    it("returns 400 for invalid latitude/longitude", async () => {
      const req = new NextRequest("http://localhost:3000/api/stations?lat=95&lon=77");
      const response = await getStations(req);
      const json = await response.json();

      expect(response.status).toBe(400);
      expect(json.success).toBe(false);
      expect(json.error).toBe("Invalid query parameters");
    });

    it("returns 400 for excessive radius (> 100km)", async () => {
      const req = new NextRequest(
        "http://localhost:3000/api/stations?lat=28.6&lon=77.2&radius=150"
      );
      const response = await getStations(req);
      const json = await response.json();

      expect(response.status).toBe(400);
      expect(json.success).toBe(false);
    });

    it("returns stations list on valid query", async () => {
      vi.spyOn(defaultOpenAQ, "getNearbyLocations").mockResolvedValue([
        {
          id: "101",
          name: "ITO, Delhi",
          provider: "OpenAQ",
          coordinates: { latitude: 28.62, longitude: 77.24 },
          distanceKm: 3.2,
          pollutantsMonitored: ["PM25", "PM10"],
          country: "IN",
        },
      ]);

      const req = new NextRequest(
        "http://localhost:3000/api/stations?lat=28.6139&lon=77.209&radius=25"
      );
      const response = await getStations(req);
      const json = await response.json();

      expect(response.status).toBe(200);
      expect(json.success).toBe(true);
      expect(json.count).toBe(1);
      expect(json.stations[0].id).toBe("101");
      expect(json.stations[0].name).toBe("ITO, Delhi");
    });

    it("maps upstream 429 rate limit to HTTP 429", async () => {
      vi.spyOn(defaultOpenAQ, "getNearbyLocations").mockRejectedValue(
        new Error("OpenAQ API rate limit exceeded (HTTP 429)")
      );

      const req = new NextRequest("http://localhost:3000/api/stations?lat=28.6&lon=77.2");
      const response = await getStations(req);
      expect(response.status).toBe(429);
    });
  });

  describe("GET /api/air-quality", () => {
    it("returns 400 if neither stationId nor coordinates are provided", async () => {
      const req = new NextRequest("http://localhost:3000/api/air-quality");
      const response = await getAirQuality(req);
      const json = await response.json();

      expect(response.status).toBe(400);
      expect(json.success).toBe(false);
    });

    it("returns 404 if no nearby stations are found during coordinate discovery", async () => {
      vi.spyOn(defaultOpenAQ, "getNearbyLocations").mockResolvedValue([]);

      const req = new NextRequest(
        "http://localhost:3000/api/air-quality?lat=28.6&lon=77.2"
      );
      const response = await getAirQuality(req);
      const json = await response.json();

      expect(response.status).toBe(404);
      expect(json.success).toBe(false);
      expect(json.error).toContain("No active monitoring stations found");
    });

    it("fetches observations and computes CPCB AQI by coordinates", async () => {
      vi.spyOn(defaultOpenAQ, "getNearbyLocations").mockResolvedValue([
        {
          id: "201",
          name: "RK Puram, Delhi",
          provider: "OpenAQ",
          coordinates: { latitude: 28.56, longitude: 77.18 },
          pollutantsMonitored: ["PM25", "PM10", "NO2"],
          country: "IN",
        },
      ]);

      vi.spyOn(defaultOpenAQ, "getLatestMeasurements").mockResolvedValue([
        {
          pollutant: "PM25",
          concentration: 120, // sub-index 290
          unit: "ug/m3",
          sourceProvider: "OpenAQ",
          stationId: "201",
          measurementTimestamp: new Date().toISOString(),
          retrievalTimestamp: new Date().toISOString(),
          dataType: "OBSERVED",
          averagingPeriodHours: 24,
          dataAvailabilityHours: 24,
          qualityStatus: "VALID",
        },
        {
          pollutant: "PM10",
          concentration: 200, // sub-index 167
          unit: "ug/m3",
          sourceProvider: "OpenAQ",
          stationId: "201",
          measurementTimestamp: new Date().toISOString(),
          retrievalTimestamp: new Date().toISOString(),
          dataType: "OBSERVED",
          averagingPeriodHours: 24,
          dataAvailabilityHours: 24,
          qualityStatus: "VALID",
        },
        {
          pollutant: "NO2",
          concentration: 60, // sub-index 75
          unit: "ug/m3",
          sourceProvider: "OpenAQ",
          stationId: "201",
          measurementTimestamp: new Date().toISOString(),
          retrievalTimestamp: new Date().toISOString(),
          dataType: "OBSERVED",
          averagingPeriodHours: 24,
          dataAvailabilityHours: 24,
          qualityStatus: "VALID",
        },
      ]);

      const req = new NextRequest(
        "http://localhost:3000/api/air-quality?lat=28.56&lon=77.18"
      );
      const response = await getAirQuality(req);
      const json = await response.json();

      expect(response.status).toBe(200);
      expect(json.success).toBe(true);
      expect(json.dataType).toBe("OBSERVED");
      expect(json.station.id).toBe("201");
      expect(json.aqi.status).toBe("SUCCESS");
      expect(json.aqi.aqi).toBe(300);
      expect(json.aqi.category).toBe("Poor");
      expect(json.aqi.dominantPollutant).toBe("PM25");
    });

    it("fetches observations directly when stationId is given", async () => {
      vi.spyOn(defaultOpenAQ, "getLatestMeasurements").mockResolvedValue([
        {
          pollutant: "PM25",
          concentration: 45,
          unit: "ug/m3",
          sourceProvider: "OpenAQ",
          stationId: "explicit-station-99",
          measurementTimestamp: new Date().toISOString(),
          retrievalTimestamp: new Date().toISOString(),
          dataType: "OBSERVED",
          averagingPeriodHours: 24,
          dataAvailabilityHours: 24,
          qualityStatus: "VALID",
        },
      ]);

      const req = new NextRequest(
        "http://localhost:3000/api/air-quality?stationId=explicit-station-99"
      );
      const response = await getAirQuality(req);
      const json = await response.json();

      expect(response.status).toBe(200);
      expect(json.success).toBe(true);
      // Since only 1 pollutant is available, overall AQI cannot be declared as per CPCB criteria (<3)
      expect(json.aqi.status).toBe("INSUFFICIENT_POLLUTANTS");
      expect(json.aqi.subIndices.PM25.subIndex).toBe(75); // Satisfactory
    });
  });

  describe("GET /api/forecast", () => {
    it("returns 400 for invalid forecast days (> 7 or < 1)", async () => {
      const req = new NextRequest(
        "http://localhost:3000/api/forecast?lat=28.6&lon=77.2&days=10"
      );
      const response = await getForecast(req);
      expect(response.status).toBe(400);
    });

    it("returns forecast with strict dataType 'FORECAST'", async () => {
      vi.spyOn(defaultOpenMeteo, "getHourlyForecast").mockResolvedValue({
        provider: "Open-Meteo",
        model: "CAMS / ECMWF Atmospheric Chemistry",
        coordinates: { latitude: 28.6139, longitude: 77.209 },
        retrievalTimestamp: new Date().toISOString(),
        dataType: "FORECAST",
        forecastDays: 2,
        hourly: [
          {
            timestamp: new Date().toISOString(),
            pollutants: { PM25: 65, PM10: 120, NO2: 40, SO2: 10, CO: 0.8, O3: 30, NH3: null, PB: null },
            units: { PM25: "ug/m3", PM10: "ug/m3", NO2: "ug/m3", SO2: "ug/m3", CO: "mg/m3", O3: "ug/m3", NH3: "ug/m3", PB: "ug/m3" },
            dataType: "FORECAST",
          },
        ],
        attribution: {
          name: "Open-Meteo",
          provider: "Open-Meteo",
          license: "CC BY 4.0",
        },
      });

      const req = new NextRequest(
        "http://localhost:3000/api/forecast?lat=28.6139&lon=77.209&days=2"
      );
      const response = await getForecast(req);
      const json = await response.json();

      expect(response.status).toBe(200);
      expect(json.success).toBe(true);
      expect(json.dataType).toBe("FORECAST");
      expect(json.hourly[0].pollutants.CO).toBe(0.8);
      expect(json.hourly[0].units.CO).toBe("mg/m3");
    });
  });
});
