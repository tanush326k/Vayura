/**
 * VAYURA — Environmental Intelligence Platform
 * src/app/api/weather/route.ts
 *
 * GET /api/weather?lat=<number>&lon=<number>
 * Fetches meteorological and atmospheric stability context (temperature,
 * humidity, wind speed/direction, pressure, visibility, boundary layer height)
 * from Open-Meteo Weather API.
 */

import { NextRequest, NextResponse } from "next/server";
import { AirQualityQuerySchema } from "@/lib/data/types";
import { CACHE_TTL, defaultCache, generateCacheKey } from "@/lib/cache/cache-manager";
import { defaultOpenMeteo } from "@/lib/providers/openmeteo";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const parsed = AirQualityQuerySchema.safeParse({
      lat: searchParams.get("lat"),
      lon: searchParams.get("lon"),
    });

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: "Valid latitude and longitude coordinates are required.",
        },
        { status: 400 }
      );
    }

    const { lat, lon } = parsed.data;
    const cacheKey = generateCacheKey("weather:location", { lat, lon });
    const weather = await defaultCache.getOrSet(cacheKey, CACHE_TTL.OBSERVATIONS, () =>
      defaultOpenMeteo.getLocationWeather({ latitude: lat, longitude: lon })
    );

    return NextResponse.json(weather);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Weather service unavailable";
    const isTimeout = message.includes("timed out");
    return NextResponse.json(
      {
        success: false,
        error: isTimeout
          ? "Weather context request timed out. Please try again."
          : "Unable to retrieve weather and atmospheric stability data.",
      },
      { status: isTimeout ? 504 : 502 }
    );
  }
}
