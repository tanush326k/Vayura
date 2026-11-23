/**
 * VAYURA — Air Quality Intelligence Platform
 * src/app/api/stations/route.ts
 *
 * GET /api/stations
 * Discovers nearby air quality monitoring stations within radius.
 *
 * Query Parameters:
 * - lat: Latitude (-90 to 90)
 * - lon: Longitude (-180 to 180)
 * - radius: Search radius in km (optional, default 25, max 100)
 */

import { NextRequest, NextResponse } from "next/server";
import { StationsQuerySchema } from "@/lib/data/types";
import { CACHE_TTL, defaultCache, generateCacheKey } from "@/lib/cache/cache-manager";
import { defaultOpenAQ } from "@/lib/providers/openaq";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const parsedQuery = StationsQuerySchema.safeParse({
      lat: searchParams.get("lat"),
      lon: searchParams.get("lon"),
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

    const { lat, lon, radius } = parsedQuery.data;
    const cacheKey = generateCacheKey("stations", { lat, lon, radius });

    const stations = await defaultCache.getOrSet(
      cacheKey,
      CACHE_TTL.STATIONS,
      async () => {
        return await defaultOpenAQ.getNearbyLocations(
          { latitude: lat, longitude: lon },
          radius
        );
      }
    );

    return NextResponse.json({
      success: true,
      query: { lat, lon, radiusKm: radius },
      count: stations.length,
      stations,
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
