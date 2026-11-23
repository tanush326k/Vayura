/**
 * VAYURA — Air Quality Intelligence Platform
 * src/lib/data/geo.ts
 *
 * Geographic utilities, coordinate validation, and Haversine distance calculations.
 */

import { GeoCoordinates } from "./types";

/**
 * Radius of the Earth in kilometers (WGS-84 mean radius).
 */
export const EARTH_RADIUS_KM = 6371;

/**
 * Validates whether latitude is within [-90, 90].
 */
export function isValidLatitude(lat: number): boolean {
  return typeof lat === "number" && Number.isFinite(lat) && lat >= -90 && lat <= 90;
}

/**
 * Validates whether longitude is within [-180, 180].
 */
export function isValidLongitude(lon: number): boolean {
  return typeof lon === "number" && Number.isFinite(lon) && lon >= -180 && lon <= 180;
}

/**
 * Validates whether a coordinate pair is physically valid.
 */
export function isValidCoordinates(coords: GeoCoordinates | null | undefined): boolean {
  if (!coords) return false;
  return isValidLatitude(coords.latitude) && isValidLongitude(coords.longitude);
}

/**
 * Converts degrees to radians.
 */
function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

/**
 * Calculates the great-circle distance between two geographic coordinates
 * using the Haversine formula.
 *
 * @param coord1 First coordinate (latitude, longitude in degrees)
 * @param coord2 Second coordinate (latitude, longitude in degrees)
 * @returns Distance in kilometers, rounded to 2 decimal places (or null if coords invalid)
 */
export function calculateHaversineDistanceKm(
  coord1: GeoCoordinates,
  coord2: GeoCoordinates
): number | null {
  if (!isValidCoordinates(coord1) || !isValidCoordinates(coord2)) {
    return null;
  }

  const lat1 = coord1.latitude;
  const lon1 = coord1.longitude;
  const lat2 = coord2.latitude;
  const lon2 = coord2.longitude;

  // Exact same point check
  if (lat1 === lat2 && lon1 === lon2) {
    return 0;
  }

  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);

  const radLat1 = toRadians(lat1);
  const radLat2 = toRadians(lat2);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(radLat1) * Math.cos(radLat2) * Math.sin(dLon / 2) * Math.sin(dLon / 2);

  // Guard against floating point rounding issues (a can exceed 1 slightly)
  const clampedA = Math.min(1, Math.max(0, a));
  const c = 2 * Math.atan2(Math.sqrt(clampedA), Math.sqrt(1 - clampedA));

  const distance = EARTH_RADIUS_KM * c;
  return Number(distance.toFixed(2));
}

/**
 * Calculates a bounding box (minLat, maxLat, minLon, maxLon) given a center point
 * and search radius in kilometers. Useful for spatial query filters.
 */
export function calculateBoundingBox(
  center: GeoCoordinates,
  radiusKm: number
): { minLat: number; maxLat: number; minLon: number; maxLon: number } | null {
  if (!isValidCoordinates(center) || radiusKm <= 0) {
    return null;
  }

  const lat = center.latitude;
  const lon = center.longitude;

  // Angular distance in radians on a great circle
  const radDist = radiusKm / EARTH_RADIUS_KM;

  const minLat = Math.max(-90, lat - (radDist * 180) / Math.PI);
  const maxLat = Math.min(90, lat + (radDist * 180) / Math.PI);

  // Delta longitude depends on latitude
  const latRad = toRadians(lat);
  const cosLat = Math.cos(latRad);

  let minLon: number;
  let maxLon: number;

  if (cosLat > 0.000001) {
    const deltaLon = (Math.asin(Math.sin(radDist) / cosLat) * 180) / Math.PI;
    minLon = Math.max(-180, lon - deltaLon);
    maxLon = Math.min(180, lon + deltaLon);
  } else {
    // Near poles, bounding box spans all longitudes
    minLon = -180;
    maxLon = 180;
  }

  return {
    minLat: Number(minLat.toFixed(6)),
    maxLat: Number(maxLat.toFixed(6)),
    minLon: Number(minLon.toFixed(6)),
    maxLon: Number(maxLon.toFixed(6)),
  };
}

/**
 * Sorts a list of items having coordinates by distance from a reference location.
 */
export function sortByProximity<T extends { coordinates: GeoCoordinates }>(
  items: T[],
  reference: GeoCoordinates
): (T & { distanceKm: number })[] {
  if (!isValidCoordinates(reference) || !Array.isArray(items)) {
    return [];
  }

  const withDistances = items
    .map((item) => {
      const distanceKm = calculateHaversineDistanceKm(reference, item.coordinates);
      return {
        ...item,
        distanceKm: distanceKm ?? Infinity,
      };
    })
    .filter((item) => Number.isFinite(item.distanceKm));

  withDistances.sort((a, b) => a.distanceKm - b.distanceKm);

  return withDistances;
}
