/**
 * VAYURA — Air Quality Intelligence Platform
 * src/app/api/air-quality/route.ts
 *
 * GET /api/air-quality
 * Retrieves real-time pollutant observations and computes deterministic Indian CPCB AQI.
 *
 * Query Parameters:
 * - lat: Latitude (optional if stationId provided)
 * - lon: Longitude (optional if stationId provided)
 * - stationId: Physical station identifier (optional if lat, lon provided)
 * - radius: Search radius in km for coordinate lookup (default 25)
 */

import { NextRequest, NextResponse } from "next/server";
import { calculateCPCBAQI } from "@/lib/aqi/cpcb";
import { normalizeMeasurement } from "@/lib/aqi/normalize";
import { NormalizedPollutantReading } from "@/lib/aqi/types";
import { CACHE_TTL, defaultCache, generateCacheKey } from "@/lib/cache/cache-manager";
import { AirQualityQuerySchema, StationMetadata, UnifiedObservation } from "@/lib/data/types";
import { defaultOpenAQ } from "@/lib/providers/openaq";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const parsedQuery = AirQualityQuerySchema.safeParse({
      lat: searchParams.get("lat") ?? undefined,
      lon: searchParams.get("lon") ?? undefined,
      stationId: searchParams.get("stationId") ?? undefined,
      radius: searchParams.get("radius") ?? 25,
    });

    if (!parsedQuery.success) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid query parameters",
          details: parsedQuery.error.format(),
        },
        { status: 400 }
      );
    }

    const { lat, lon, stationId: queryStationId, radius } = parsedQuery.data;

    let targetStationId: string;
    let stationInfo: StationMetadata | null = null;

    // Step 1: Resolve station ID
    if (queryStationId) {
      targetStationId = queryStationId;
    } else {
      // Coordinate-based discovery: find nearest station
      const stationsCacheKey = generateCacheKey("stations:nearest", { lat, lon, radius });
      const nearbyStations = await defaultCache.getOrSet(
        stationsCacheKey,
        CACHE_TTL.STATIONS,
        async () => {
          return await defaultOpenAQ.getNearbyLocations(
            { latitude: lat!, longitude: lon! },
            radius
          );
        }
      );

      if (!nearbyStations || nearbyStations.length === 0) {
        return NextResponse.json(
          {
            success: false,
            error: "No active monitoring stations found within the specified radius.",
            query: { lat, lon, radiusKm: radius },
          },
          { status: 404 }
        );
      }

      // Pick nearest station
      stationInfo = nearbyStations[0];
      targetStationId = stationInfo.id;
    }

    // Step 2: Fetch real-time observations
    const obsCacheKey = generateCacheKey("observations:station", { targetStationId });
    const observations = await defaultCache.getOrSet(
      obsCacheKey,
      CACHE_TTL.OBSERVATIONS,
      async () => {
        return await defaultOpenAQ.getLatestMeasurements(targetStationId);
      }
    );

    // Step 3: Normalize observations for CPCB calculation
    const normalizedReadings: NormalizedPollutantReading[] = [];
    for (const obs of observations) {
      const norm = normalizeMeasurement({
        pollutant: obs.pollutant,
        concentration: obs.concentration,
        unit: obs.unit,
        averagingPeriodHours: obs.averagingPeriodHours,
        dataAvailabilityHours: obs.dataAvailabilityHours,
      });
      if (norm) {
        normalizedReadings.push(norm);
      }
    }

    // Step 4: Deterministic CPCB NAQI calculation
    const aqiResult = calculateCPCBAQI(normalizedReadings, {
      dataType: "OBSERVED",
      timestamp: new Date().toISOString(),
    });

    return NextResponse.json({
      success: true,
      dataType: "OBSERVED",
      station: stationInfo || { id: targetStationId, provider: "OpenAQ" },
      observationsCount: observations.length,
      observations,
      aqi: aqiResult,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Internal server error";
    const isRateLimit = message.includes("429");
    const isTimeout = message.includes("timed out");

    const status = isRateLimit ? 429 : isTimeout ? 504 : 502;

    return NextResponse.json(
      {
        success: false,
        error: message,
      },
      { status }
    );
  }
}
