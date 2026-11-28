/**
 * VAYURA — Air Quality Intelligence Platform
 * src/app/api/air-quality/route.ts
 *
 * GET /api/air-quality?lat=<number>&lon=<number>
 * Retrieves location-based atmospheric model air quality from Open-Meteo (CAMS / ECMWF)
 * and computes CPCB-scale sub-indices strictly marked as dataType: "ESTIMATED"
 * from trailing 24h / 8h model averages.
 */

import { NextRequest, NextResponse } from "next/server";
import { openmeteoErrorResponse } from "@/lib/api/openmeteoError";
import { calculateCPCBAQI } from "@/lib/aqi/cpcb";
import { normalizeMeasurement } from "@/lib/aqi/normalize";
import { NormalizedPollutantReading } from "@/lib/aqi/types";
import { CACHE_TTL, defaultCache, generateCacheKey } from "@/lib/cache/cache-manager";
import { AirQualityQuerySchema } from "@/lib/data/types";
import { defaultOpenMeteo } from "@/lib/providers/openmeteo";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const parsedQuery = AirQualityQuerySchema.safeParse({
      lat: searchParams.get("lat"),
      lon: searchParams.get("lon"),
    });

    if (!parsedQuery.success) {
      return NextResponse.json(
        {
          success: false,
          error: "Valid latitude and longitude coordinates are required.",
          details: parsedQuery.error.format(),
        },
        { status: 400 }
      );
    }

    const { lat, lon } = parsedQuery.data;
    const cacheKey = generateCacheKey("aq:location", { lat, lon });

    const locationAQ = await defaultCache.getOrSet(
      cacheKey,
      CACHE_TTL.OBSERVATIONS,
      async () => {
        return await defaultOpenMeteo.getLocationAirQuality({
          latitude: lat,
          longitude: lon,
        });
      }
    );

    // Normalize trailing 24h / 8h model averages for CPCB-scale evaluation
    const normalizedReadings: NormalizedPollutantReading[] = [];
    for (const avg of locationAQ.trailingAverages) {
      const norm = normalizeMeasurement({
        pollutant: avg.pollutant,
        concentration: avg.concentration,
        unit: avg.unit,
        averagingPeriodHours: avg.averagingPeriodHours,
        dataAvailabilityHours: avg.dataAvailabilityHours,
      });
      if (norm) {
        normalizedReadings.push(norm);
      }
    }

    // Strictly mark calculated index as ESTIMATED (CAMS atmospheric model output)
    const aqiResult = calculateCPCBAQI(normalizedReadings, {
      dataType: "ESTIMATED",
      timestamp: locationAQ.current.timestamp,
    });

    return NextResponse.json({
      success: true,
      dataType: "ESTIMATED",
      provider: locationAQ.provider,
      model: locationAQ.model,
      coordinates: locationAQ.coordinates,
      timezone: locationAQ.timezone,
      elevation: locationAQ.elevation,
      retrievalTimestamp: locationAQ.retrievalTimestamp,
      current: locationAQ.current,
      recentHourly: locationAQ.recentHourly,
      aqi: aqiResult,
      attribution: locationAQ.attribution,
    });
  } catch (error: unknown) {
    return openmeteoErrorResponse(error, {
      rateLimit: "Air quality service rate limit reached. Please wait a moment and try again.",
      timeout: "Air quality data request timed out. Please try again.",
      fallback: "Unable to retrieve air quality data for this location right now.",
    });
  }
}
