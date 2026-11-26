/**
 * VAYURA — Air Quality Intelligence Platform
 * src/app/api/geocode/route.ts
 *
 * GET /api/geocode?q=<city>
 * Resolves city / location names to verified coordinates using Open-Meteo Geocoding API.
 */

import { NextRequest, NextResponse } from "next/server";
import { CACHE_TTL, defaultCache, generateCacheKey } from "@/lib/cache/cache-manager";
import { defaultOpenMeteo } from "@/lib/providers/openmeteo";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const query = (searchParams.get("q") ?? "").trim();

    if (query.length < 2) {
      return NextResponse.json(
        {
          success: false,
          error: "Please enter at least 2 characters to search for a city.",
        },
        { status: 400 }
      );
    }

    const cacheKey = generateCacheKey("geocode", { q: query.toLowerCase() });
    const results = await defaultCache.getOrSet(
      cacheKey,
      CACHE_TTL.GEO_LOOKUP,
      async () => defaultOpenMeteo.searchLocations(query, 6)
    );

    return NextResponse.json({
      success: true,
      results,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Geocoding service error";
    const isTimeout = message.includes("timed out");
    return NextResponse.json(
      {
        success: false,
        error: isTimeout
          ? "Location search timed out. Please try again."
          : "Unable to search locations right now.",
      },
      { status: isTimeout ? 504 : 502 }
    );
  }
}
