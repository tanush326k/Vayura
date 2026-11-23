/**
 * VAYURA — Air Quality Intelligence Platform
 * tests/unit/cache/cache-manager.test.ts
 */

import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  CACHE_TTL,
  generateCacheKey,
  MemoryCacheManager,
} from "@/lib/cache/cache-manager";

describe("Bounded In-Memory TTL Cache Manager", () => {
  let cache: MemoryCacheManager;

  beforeEach(() => {
    cache = new MemoryCacheManager({ maxEntries: 3, defaultTtlSeconds: 10 });
    vi.useRealTimers();
  });

  it("stores and retrieves cached values within TTL", () => {
    cache.set("key1", { data: "test" }, 60);
    const result = cache.get<{ data: string }>("key1");
    expect(result).toEqual({ data: "test" });
  });

  it("returns null for non-existent keys", () => {
    expect(cache.get("missing")).toBeNull();
  });

  it("expires entries after their TTL passes", () => {
    vi.useFakeTimers();
    const now = Date.now();
    vi.setSystemTime(now);

    cache.set("key1", "value1", 2); // 2 second TTL
    expect(cache.get("key1")).toBe("value1");

    // Advance 3 seconds
    vi.setSystemTime(now + 3000);
    expect(cache.get("key1")).toBeNull();

    vi.useRealTimers();
  });

  it("deletes entries explicitly", () => {
    cache.set("k1", "v1");
    expect(cache.size()).toBe(1);
    expect(cache.delete("k1")).toBe(true);
    expect(cache.get("k1")).toBeNull();
    expect(cache.size()).toBe(0);
  });

  it("clears all entries", () => {
    cache.set("k1", "v1");
    cache.set("k2", "v2");
    expect(cache.size()).toBe(2);
    cache.clear();
    expect(cache.size()).toBe(0);
  });

  it("evicts oldest entry when maxEntries capacity is reached", () => {
    cache.set("k1", "val1", 100);
    cache.set("k2", "val2", 100);
    cache.set("k3", "val3", 100);
    expect(cache.size()).toBe(3);

    // Access k1 to make k2 the least recently accessed
    cache.get("k1");

    // Add fourth item (exceeding maxEntries of 3)
    cache.set("k4", "val4", 100);

    expect(cache.size()).toBe(3);
    expect(cache.get("k4")).toBe("val4");
    expect(cache.get("k1")).toBe("val1");
    expect(cache.get("k2")).toBeNull(); // k2 evicted as LRU
  });

  it("does not store undefined or null values via set()", () => {
    cache.set("kNull", null);
    cache.set("kUndef", undefined);
    expect(cache.size()).toBe(0);
  });

  describe("getOrSet() Behavior", () => {
    it("returns cached value on hit without calling fetcher", async () => {
      const fetcher = vi.fn().mockResolvedValue("fresh-value");

      cache.set("cached-key", "initial-value", 60);
      const res = await cache.getOrSet("cached-key", 60, fetcher);

      expect(res).toBe("initial-value");
      expect(fetcher).not.toHaveBeenCalled();
    });

    it("calls fetcher on miss, stores and returns result", async () => {
      const fetcher = vi.fn().mockResolvedValue("fresh-data");

      const res = await cache.getOrSet("new-key", 60, fetcher);

      expect(res).toBe("fresh-data");
      expect(fetcher).toHaveBeenCalledTimes(1);
      expect(cache.get("new-key")).toBe("fresh-data");
    });

    it("NEVER caches errors or rejected promises", async () => {
      const failingFetcher = vi.fn().mockRejectedValue(new Error("Network timeout"));

      await expect(cache.getOrSet("error-key", 60, failingFetcher)).rejects.toThrow(
        "Network timeout"
      );

      // Verify nothing is cached
      expect(cache.get("error-key")).toBeNull();

      // Subsequent call should invoke fetcher again rather than returning cached error
      const workingFetcher = vi.fn().mockResolvedValue("recovered");
      const res = await cache.getOrSet("error-key", 60, workingFetcher);

      expect(res).toBe("recovered");
      expect(workingFetcher).toHaveBeenCalledTimes(1);
    });
  });

  describe("generateCacheKey()", () => {
    it("deterministically serializes parameters and rounds coordinates", () => {
      const key1 = generateCacheKey("stations", {
        lon: 77.2091234,
        lat: 28.6139456,
        radius: 25,
      });

      const key2 = generateCacheKey("stations", {
        lat: 28.6139456,
        radius: 25,
        lon: 77.2091234,
      });

      // Keys sorted alphabetically regardless of insertion order
      expect(key1).toBe("stations:lat:28.614|lon:77.209|radius:25");
      expect(key1).toBe(key2);
    });

    it("ignores undefined and null properties", () => {
      const key = generateCacheKey("test", {
        a: "foo",
        b: null,
        c: undefined,
      });
      expect(key).toBe("test:a:foo");
    });
  });

  describe("Standard CACHE_TTL constants", () => {
    it("defines sensible production TTLs", () => {
      expect(CACHE_TTL.OBSERVATIONS).toBe(900); // 15 mins
      expect(CACHE_TTL.FORECASTS).toBe(3600); // 60 mins
      expect(CACHE_TTL.STATIONS).toBe(86400); // 24 hours
    });
  });
});
