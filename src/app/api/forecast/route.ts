/**
 * VAYURA — Air Quality Intelligence Platform
 * src/app/api/forecast/route.ts
 *
 * GET /api/forecast
 * Retrieves atmospheric chemical model forecasts (PM2.5, PM10, CO, NO2, SO2, O3).
 *
 * STRICT SEPARATION:
 * Output is unequivocally marked as dataType: "FORECAST".
 * Never mixed or substituted with physical ground observations.
 *
 * Query Parameters:
 * - lat: Latitude (-90 to 90)
 * - lon: Longitude (-180 to 180)
 * - days: Forecast horizon in days (1 to 7, default 2)
 */

import { NextRequest, NextResponse } from "next/server";
import { openmeteoErrorResponse } from "@/lib/api/openmeteoError";
import { CACHE_TTL, defaultCache, generateCacheKey } from "@/lib/cache/cache-manager";
import { ForecastQuerySchema } from "@/lib/data/types";
import { defaultOpenMeteo } from "@/lib/providers/openmeteo";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const parsedQuery = ForecastQuerySchema.safeParse({
      lat: searchParams.get("lat"),
      lon: searchParams.get("lon"),
      days: searchParams.get("days") ?? 2,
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

    const { lat, lon, days } = parsedQuery.data;
    const cacheKey = generateCacheKey("forecast", { lat, lon, days });

    const forecast = await defaultCache.getOrSet(
      cacheKey,
      CACHE_TTL.FORECASTS,
      async () => {
        return await defaultOpenMeteo.getHourlyForecast(
          { latitude: lat, longitude: lon },
          days
        );
      }
    );

    return NextResponse.json({
      success: true,
      ...forecast,
    });
  } catch (error: unknown) {
    return openmeteoErrorResponse(error, {
      rateLimit: "Open-Meteo forecast API rate limit reached. Please wait a moment.",
      timeout: "Open-Meteo forecast request timed out. Please try again.",
      fallback: "Unable to retrieve atmospheric forecast.",
    });
  }
}
