/**
 * VAYURA — Environmental Intelligence Platform
 * src/lib/data/locationParams.ts
 *
 * Pure helper for parsing and validating dashboard location URL parameters.
 */

import type { SelectedLocation } from "@/components/LocationSelector";

export interface SearchParamsLike {
  get(name: string): string | null;
}

/**
 * Parses explicit `lat`, `lon`, and optional `name` query parameters into a
 * validated `SelectedLocation`, or returns `null` when missing or invalid.
 *
 * Coordinate bounds match backend validation: latitude in [-90, 90],
 * longitude in [-180, 180], finite numbers only.
 */
export function parseLocationFromSearchParams(
  searchParams: SearchParamsLike | null | undefined
): SelectedLocation | null {
  if (!searchParams) return null;

  const rawLat = searchParams.get("lat")?.trim();
  const rawLon = searchParams.get("lon")?.trim();
  if (!rawLat || !rawLon) return null;

  const lat = Number(rawLat);
  const lon = Number(rawLon);
  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lon) ||
    lat < -90 ||
    lat > 90 ||
    lon < -180 ||
    lon > 180
  ) {
    return null;
  }

  const rawName = searchParams.get("name")?.trim();
  return {
    lat: Number(lat.toFixed(4)),
    lon: Number(lon.toFixed(4)),
    name: rawName || "Selected City",
    region: `${lat.toFixed(2)}° N, ${lon.toFixed(2)}° E`,
    source: "preset",
  };
}
