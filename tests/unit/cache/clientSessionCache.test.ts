/**
 * VAYURA — Air Quality Intelligence Platform
 * tests/unit/cache/clientSessionCache.test.ts
 */

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type ClientSessionCacheModule = typeof import("@/lib/cache/clientSessionCache");

describe("Client Session TTL Cache", () => {
  let cache: ClientSessionCacheModule;

  beforeEach(async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-11-26T12:00:00.000Z"));
    vi.resetModules();
    cache = await import("@/lib/cache/clientSessionCache");
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("returns null for unknown cache keys", () => {
    expect(cache.getClientCached("aq:missing:key")).toBeNull();
  });

  it("stores and retrieves structured and falsy primitive values within TTL", () => {
    const payload = { aqi: 185, dominant: "PM25" };
    cache.setClientCached("aq:28.614:77.209", payload, 180_000);
    cache.setClientCached("num:zero", 0, 180_000);
    cache.setClientCached("bool:false", false, 180_000);
    cache.setClientCached("str:empty", "", 180_000);

    expect(cache.getClientCached<typeof payload>("aq:28.614:77.209")).toEqual(payload);
    expect(cache.getClientCached<number>("num:zero")).toBe(0);
    expect(cache.getClientCached<boolean>("bool:false")).toBe(false);
    expect(cache.getClientCached<string>("str:empty")).toBe("");
  });

  it("remains valid at exact TTL boundary and expires 1ms later", () => {
    cache.setClientCached("wx:17.385:78.487", { tempC: 27.4 }, 180_000);

    vi.advanceTimersByTime(180_000);
    expect(cache.getClientCached<{ tempC: number }>("wx:17.385:78.487")).toEqual({
      tempC: 27.4,
    });

    vi.advanceTimersByTime(1);
    expect(cache.getClientCached("wx:17.385:78.487")).toBeNull();
    // Repeated lookup after expiration stays null
    expect(cache.getClientCached("wx:17.385:78.487")).toBeNull();
  });

  it("handles zero and negative TTL edge cases consistently", () => {
    cache.setClientCached("ttl:zero", "now-only", 0);
    expect(cache.getClientCached<string>("ttl:zero")).toBe("now-only");

    vi.advanceTimersByTime(1);
    expect(cache.getClientCached<string>("ttl:zero")).toBeNull();

    cache.setClientCached("ttl:negative", "expired", -100);
    expect(cache.getClientCached<string>("ttl:negative")).toBeNull();
  });

  it("overwrites existing keys with updated values and refreshed expiration", () => {
    cache.setClientCached("fc:12.972:77.595", { version: 1 }, 60_000);
    vi.advanceTimersByTime(50_000);

    // Overwrite refreshes expiration window to +60_000ms from current time
    cache.setClientCached("fc:12.972:77.595", { version: 2 }, 60_000);

    vi.advanceTimersByTime(30_000);
    expect(cache.getClientCached<{ version: number }>("fc:12.972:77.595")).toEqual({
      version: 2,
    });

    vi.advanceTimersByTime(30_001);
    expect(cache.getClientCached("fc:12.972:77.595")).toBeNull();
  });

  it("isolates entries by prefix and coordinate keys", () => {
    const aqKey = cache.coordCacheKey("aq", 28.6139, 77.209);
    const wxKey = cache.coordCacheKey("wx", 28.6139, 77.209);
    const fcKey = cache.coordCacheKey("fc", 28.6139, 77.209);

    expect(aqKey).toBe("aq:28.614:77.209");
    expect(wxKey).toBe("wx:28.614:77.209");
    expect(fcKey).toBe("fc:28.614:77.209");

    cache.setClientCached(aqKey, { kind: "aq" }, 180_000);
    cache.setClientCached(wxKey, { kind: "wx" }, 180_000);
    cache.setClientCached(fcKey, { kind: "fc" }, 300_000);

    expect(cache.getClientCached(aqKey)).toEqual({ kind: "aq" });
    expect(cache.getClientCached(wxKey)).toEqual({ kind: "wx" });
    expect(cache.getClientCached(fcKey)).toEqual({ kind: "fc" });
  });

  it("formats coordinate cache keys consistently with 3-decimal rounding", () => {
    expect(cache.coordCacheKey("aq", 28.6136, 77.2094)).toBe("aq:28.614:77.209");
    expect(cache.coordCacheKey("aq", 28.6144, 77.2086)).toBe("aq:28.614:77.209");
    expect(cache.coordCacheKey("aq", -33.8688, 151.2093)).toBe("aq:-33.869:151.209");
    expect(cache.coordCacheKey("wx", 0, 0)).toBe("wx:0.000:0.000");
  });

  it("evicts oldest inserted entry when store exceeds 120 entries", () => {
    // Store holds 121 entries (indices 0..120) before size > 120 triggers eviction on next insert
    for (let i = 0; i <= 120; i++) {
      cache.setClientCached(`entry:${i}`, i, 180_000);
    }
    expect(cache.getClientCached<number>("entry:0")).toBe(0);
    expect(cache.getClientCached<number>("entry:120")).toBe(120);

    // 122nd unique insert triggers FIFO eviction of "entry:0"
    cache.setClientCached("entry:121", 121, 180_000);
    expect(cache.getClientCached<number>("entry:0")).toBeNull();
    expect(cache.getClientCached<number>("entry:1")).toBe(1);
    expect(cache.getClientCached<number>("entry:121")).toBe(121);
  });
});
