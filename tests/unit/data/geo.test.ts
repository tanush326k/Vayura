/**
 * VAYURA — Air Quality Intelligence Platform
 * tests/unit/data/geo.test.ts
 */

import { describe, expect, it } from "vitest";
import {
  calculateBoundingBox,
  calculateHaversineDistanceKm,
  EARTH_RADIUS_KM,
  isValidCoordinates,
  isValidLatitude,
  isValidLongitude,
  sortByProximity,
} from "@/lib/data/geo";
import { GeoCoordinates } from "@/lib/data/types";

describe("Geographic Utilities & Validation (geo.ts)", () => {
  describe("Coordinate Validation", () => {
    it("validates latitudes within [-90, 90]", () => {
      expect(isValidLatitude(0)).toBe(true);
      expect(isValidLatitude(28.6139)).toBe(true);
      expect(isValidLatitude(90)).toBe(true);
      expect(isValidLatitude(-90)).toBe(true);

      expect(isValidLatitude(90.1)).toBe(false);
      expect(isValidLatitude(-90.1)).toBe(false);
      expect(isValidLatitude(NaN)).toBe(false);
      expect(isValidLatitude(Infinity)).toBe(false);
      // @ts-expect-error testing invalid type
      expect(isValidLatitude("28")).toBe(false);
    });

    it("validates longitudes within [-180, 180]", () => {
      expect(isValidLongitude(0)).toBe(true);
      expect(isValidLongitude(77.209)).toBe(true);
      expect(isValidLongitude(180)).toBe(true);
      expect(isValidLongitude(-180)).toBe(true);

      expect(isValidLongitude(180.1)).toBe(false);
      expect(isValidLongitude(-180.1)).toBe(false);
      expect(isValidLongitude(NaN)).toBe(false);
      expect(isValidLongitude(-Infinity)).toBe(false);
    });

    it("validates coordinate pairs", () => {
      expect(isValidCoordinates({ latitude: 28.6139, longitude: 77.209 })).toBe(true);
      expect(isValidCoordinates({ latitude: -91, longitude: 77.209 })).toBe(false);
      expect(isValidCoordinates({ latitude: 28.6139, longitude: 185 })).toBe(false);
      expect(isValidCoordinates(null)).toBe(false);
      expect(isValidCoordinates(undefined)).toBe(false);
    });
  });

  describe("Haversine Distance Calculation", () => {
    it("returns 0 for identical points", () => {
      const delhi: GeoCoordinates = { latitude: 28.6139, longitude: 77.209 };
      expect(calculateHaversineDistanceKm(delhi, delhi)).toBe(0);
    });

    it("calculates accurate distance between Delhi and Gurugram (~24-27 km)", () => {
      const delhi: GeoCoordinates = { latitude: 28.6139, longitude: 77.209 };
      const gurugram: GeoCoordinates = { latitude: 28.4595, longitude: 77.0266 };

      const dist = calculateHaversineDistanceKm(delhi, gurugram);
      expect(dist).not.toBeNull();
      expect(dist).toBeGreaterThan(23);
      expect(dist).toBeLessThan(27);
    });

    it("calculates accurate distance between Delhi and Mumbai (~1140-1170 km)", () => {
      const delhi: GeoCoordinates = { latitude: 28.6139, longitude: 77.209 };
      const mumbai: GeoCoordinates = { latitude: 19.076, longitude: 72.8777 };

      const dist = calculateHaversineDistanceKm(delhi, mumbai);
      expect(dist).not.toBeNull();
      expect(dist).toBeGreaterThan(1130);
      expect(dist).toBeLessThan(1170);
    });

    it("handles antipodal points without crashing", () => {
      const northPole: GeoCoordinates = { latitude: 90, longitude: 0 };
      const southPole: GeoCoordinates = { latitude: -90, longitude: 0 };

      const dist = calculateHaversineDistanceKm(northPole, southPole);
      expect(dist).not.toBeNull();
      // Half circumference: pi * R ~ 20015 km
      expect(dist).toBeGreaterThan(20000);
      expect(dist).toBeLessThan(20050);
    });

    it("returns null for invalid coordinates", () => {
      expect(
        calculateHaversineDistanceKm(
          { latitude: 100, longitude: 0 },
          { latitude: 0, longitude: 0 }
        )
      ).toBeNull();
    });
  });

  describe("Bounding Box Calculation", () => {
    it("calculates symmetrical bounding box around Delhi", () => {
      const center: GeoCoordinates = { latitude: 28.6139, longitude: 77.209 };
      const bbox = calculateBoundingBox(center, 25);

      expect(bbox).not.toBeNull();
      expect(bbox!.minLat).toBeLessThan(center.latitude);
      expect(bbox!.maxLat).toBeGreaterThan(center.latitude);
      expect(bbox!.minLon).toBeLessThan(center.longitude);
      expect(bbox!.maxLon).toBeGreaterThan(center.longitude);
    });

    it("returns full longitude span near the poles", () => {
      const nearPole: GeoCoordinates = { latitude: 89.99999, longitude: 0 };
      const bbox = calculateBoundingBox(nearPole, 50);

      expect(bbox).not.toBeNull();
      expect(bbox!.minLon).toBe(-180);
      expect(bbox!.maxLon).toBe(180);
    });

    it("returns null for invalid coordinates or negative radius", () => {
      expect(calculateBoundingBox({ latitude: 100, longitude: 0 }, 25)).toBeNull();
      expect(calculateBoundingBox({ latitude: 0, longitude: 0 }, -5)).toBeNull();
      expect(calculateBoundingBox({ latitude: 0, longitude: 0 }, 0)).toBeNull();
    });
  });

  describe("Sort by Proximity", () => {
    it("sorts items by distance from reference point", () => {
      const center: GeoCoordinates = { latitude: 28.6139, longitude: 77.209 }; // Delhi

      const items = [
        { name: "Mumbai", coordinates: { latitude: 19.076, longitude: 72.8777 } },
        { name: "Gurugram", coordinates: { latitude: 28.4595, longitude: 77.0266 } },
        { name: "Noida", coordinates: { latitude: 28.5355, longitude: 77.391 } },
      ];

      const sorted = sortByProximity(items, center);
      expect(sorted).toHaveLength(3);
      expect(sorted[0].name).toBe("Noida"); // ~20 km
      expect(sorted[1].name).toBe("Gurugram"); // ~25 km
      expect(sorted[2].name).toBe("Mumbai"); // ~1150 km
      expect(sorted[0].distanceKm).toBeLessThan(sorted[1].distanceKm);
      expect(sorted[1].distanceKm).toBeLessThan(sorted[2].distanceKm);
    });

    it("returns empty array for invalid inputs", () => {
      expect(
        // @ts-expect-error testing invalid type
        sortByProximity(null, { latitude: 0, longitude: 0 })
      ).toEqual([]);
      expect(sortByProximity([], { latitude: 100, longitude: 0 })).toEqual([]);
    });
  });
});
