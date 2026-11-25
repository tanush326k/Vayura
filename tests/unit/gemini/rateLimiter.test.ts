import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { allow, cleanup } from "../../../src/lib/gemini/rateLimiter";

// Each test uses a unique key so that the module-level tracker map carries no
// cross-test state. No internal accessor is needed.

describe("rateLimiter – allow()", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  // ── default limit ──────────────────────────────────────────────────────────

  it("allows exactly 5 requests within the default window", () => {
    const key = "limit-default";
    for (let i = 0; i < 5; i++) {
      expect(allow(key)).toBe(true);
    }
    expect(allow(key)).toBe(false); // 6th is blocked
  });

  // ── sliding window reset ───────────────────────────────────────────────────

  it("unblocks a caller after the full default window has elapsed", () => {
    const key = "window-reset";
    for (let i = 0; i < 5; i++) allow(key);
    expect(allow(key)).toBe(false); // exhausted

    // Advance one millisecond past the 60-second window so all timestamps expire.
    vi.advanceTimersByTime(60_001);
    expect(allow(key)).toBe(true); // fresh window
  });

  it("does not unblock a caller before the window has fully elapsed", () => {
    const key = "window-partial";
    for (let i = 0; i < 5; i++) allow(key);
    expect(allow(key)).toBe(false);

    vi.advanceTimersByTime(59_999); // just under 60 s
    expect(allow(key)).toBe(false); // oldest timestamp still live
  });

  // ── key isolation ──────────────────────────────────────────────────────────

  it("tracks different caller keys independently", () => {
    const a = "iso-a";
    const b = "iso-b";
    for (let i = 0; i < 5; i++) allow(a);

    expect(allow(a)).toBe(false); // a exhausted
    expect(allow(b)).toBe(true);  // b is a fresh key
  });

  // ── invalid keys ──────────────────────────────────────────────────────────

  it("rejects an empty string key", () => {
    expect(allow("")).toBe(false);
  });

  it("rejects a whitespace-only key", () => {
    expect(allow("   ")).toBe(false);
  });

  it("rejects a non-string key passed as any", () => {
    // Runtime guard: allow() must handle undefined even though TypeScript
    // would normally prevent it.
    expect(allow(undefined as unknown as string)).toBe(false);
    expect(allow(null as unknown as string)).toBe(false);
  });

  // ── custom options ─────────────────────────────────────────────────────────

  it("honours a custom limit", () => {
    const key = "custom-limit";
    expect(allow(key, { limit: 2 })).toBe(true);
    expect(allow(key, { limit: 2 })).toBe(true);
    expect(allow(key, { limit: 2 })).toBe(false);
  });

  it("honours a custom windowMs", () => {
    const key = "custom-window";
    const opts = { limit: 2, windowMs: 10_000 };
    expect(allow(key, opts)).toBe(true);
    expect(allow(key, opts)).toBe(true);
    expect(allow(key, opts)).toBe(false);

    vi.advanceTimersByTime(5_000); // halfway through – still blocked
    expect(allow(key, opts)).toBe(false);

    vi.advanceTimersByTime(5_001); // oldest timestamp now expired
    expect(allow(key, opts)).toBe(true);
  });

  // ── option validation ──────────────────────────────────────────────────────

  it("throws RangeError for limit of zero", () => {
    expect(() => allow("v-zero-limit", { limit: 0 })).toThrow(RangeError);
  });

  it("throws RangeError for a negative limit", () => {
    expect(() => allow("v-neg-limit", { limit: -1 })).toThrow(RangeError);
  });

  it("throws RangeError for a non-finite limit (Infinity)", () => {
    expect(() => allow("v-inf-limit", { limit: Infinity })).toThrow(RangeError);
  });

  it("throws RangeError for windowMs of zero", () => {
    expect(() => allow("v-zero-window", { windowMs: 0 })).toThrow(RangeError);
  });

  it("throws RangeError for a negative windowMs", () => {
    expect(() => allow("v-neg-window", { windowMs: -1000 })).toThrow(RangeError);
  });

  // ── stale-entry eviction during allow() ───────────────────────────────────

  it("re-admits a caller after their previous tracker entry has fully expired", () => {
    // This exercises the inline evict-and-recreate path in allow():
    // when all timestamps for a key are older than windowMs, the tracker entry
    // is deleted and a fresh one is created for the new request.
    const key = "evict-on-call";
    const opts = { limit: 1, windowMs: 5_000 };

    expect(allow(key, opts)).toBe(true);  // recorded t=0
    expect(allow(key, opts)).toBe(false); // blocked

    vi.advanceTimersByTime(5_001); // t=0 timestamp now expired
    // allow() must evict the stale entry and admit the new request.
    expect(allow(key, opts)).toBe(true);
    expect(allow(key, opts)).toBe(false); // blocked again on fresh entry
  });
});

// ── cleanup() ─────────────────────────────────────────────────────────────────

describe("rateLimiter – cleanup()", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("allows a fresh request after cleanup evicts a stale entry", () => {
    // A key that was rate-limited and then went idle will never trigger the
    // in-call eviction path. cleanup() covers that case.
    const key = "cleanup-idle";
    const WIN = 10_000;
    for (let i = 0; i < 5; i++) allow(key, { windowMs: WIN });
    expect(allow(key, { windowMs: WIN })).toBe(false); // exhausted

    vi.advanceTimersByTime(WIN + 1); // all timestamps expired
    cleanup(WIN);

    // After cleanup the entry is gone; next allow() starts a fresh window.
    expect(allow(key, { windowMs: WIN })).toBe(true);
  });

  it("does not remove entries whose timestamps are still within the window", () => {
    const key = "cleanup-active";
    const WIN = 10_000;
    allow(key, { windowMs: WIN }); // 1 timestamp at t=0

    vi.advanceTimersByTime(5_000); // halfway – timestamp still live
    cleanup(WIN);

    // Entry should still be active; next allow() counts toward the limit.
    expect(allow(key, { windowMs: WIN })).toBe(true); // 2nd request
  });

  it("throws RangeError for cleanup called with zero windowMs", () => {
    expect(() => cleanup(0)).toThrow(RangeError);
  });

  it("throws RangeError for cleanup called with a negative windowMs", () => {
    expect(() => cleanup(-1)).toThrow(RangeError);
  });

  it("uses 60 000 ms as the default windowMs", () => {
    // Verify the default does not throw and behaves as a 60-second window.
    const key = "cleanup-default";
    allow(key); // 1 request at t=0
    vi.advanceTimersByTime(60_001);
    cleanup(); // must not throw; uses default 60_000
    expect(allow(key)).toBe(true); // fresh entry
  });
});
