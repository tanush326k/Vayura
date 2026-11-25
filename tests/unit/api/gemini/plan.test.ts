/**
 * Unit tests for POST /api/gemini/plan
 *
 * External dependencies mocked:
 * - @/lib/consent/server    → hasValidConsent
 * - @/lib/gemini/client     → generateGeminiContent
 * - @/lib/gemini/rateLimiter → allow
 *
 * Tests do not perform real HTTP requests, call Gemini, or read cookies.
 */

import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Mock modules before importing the route so the route picks up the mocks.
vi.mock("@/lib/consent/server", () => ({
  hasValidConsent: vi.fn(),
}));

vi.mock("@/lib/gemini/client", () => ({
  generateGeminiContent: vi.fn(),
}));

vi.mock("@/lib/gemini/rateLimiter", () => ({
  allow: vi.fn(),
}));

import { hasValidConsent } from "@/lib/consent/server";
import { generateGeminiContent } from "@/lib/gemini/client";
import { allow } from "@/lib/gemini/rateLimiter";
import { POST } from "@/app/api/gemini/plan/route";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const VALID_PAYLOAD = {
  ventilationSchedule: [7, 8, 18, 19],
  indoorPlants: 3,
  hasAirPurifier: true,
};

const VALID_GEMINI_RESPONSE = JSON.stringify({
  recommendations: [
    {
      action: "Open windows in the morning",
      description:
        "Ventilate during early hours when outdoor air is typically less polluted. Check outdoor AQI first.",
      confidence: "medium",
    },
  ],
  notes: "Based on your schedule and purifier, indoor air management looks reasonable.",
});

function makeRequest(
  body: unknown,
  headers: Record<string, string> = {}
): NextRequest {
  const h = new Headers({ "content-type": "application/json", ...headers });
  return new NextRequest("http://localhost:3000/api/gemini/plan", {
    method: "POST",
    headers: h,
    body: JSON.stringify(body),
  });
}

// ---------------------------------------------------------------------------
// Setup / teardown
// ---------------------------------------------------------------------------

beforeEach(() => {
  vi.mocked(hasValidConsent).mockReturnValue(true);
  vi.mocked(allow).mockReturnValue(true);
  vi.mocked(generateGeminiContent).mockResolvedValue(VALID_GEMINI_RESPONSE);
});

afterEach(() => {
  vi.clearAllMocks();
});

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe("POST /api/gemini/plan", () => {
  // ── Consent gate ───────────────────────────────────────────────────────────

  it("returns 403 when consent is missing or invalid", async () => {
    vi.mocked(hasValidConsent).mockReturnValue(false);

    const req = makeRequest(VALID_PAYLOAD);
    const res = await POST(req);
    const body = await res.json();

    expect(res.status).toBe(403);
    expect(body.error).toMatch(/consent/i);
    // Neither rate-limiter nor Gemini must be called.
    expect(allow).not.toHaveBeenCalled();
    expect(generateGeminiContent).not.toHaveBeenCalled();
  });

  // ── Payload validation before rate-limiting ────────────────────────────────

  it("returns 400 for malformed JSON without consuming rate-limit quota", async () => {
    const req = new NextRequest("http://localhost:3000/api/gemini/plan", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "{ not valid json ~~~",
    });
    const res = await POST(req);

    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({ error: expect.stringMatching(/invalid json/i) });
    // Rate-limiter must NOT have been called — bad payload costs no quota.
    expect(allow).not.toHaveBeenCalled();
    expect(generateGeminiContent).not.toHaveBeenCalled();
  });

  it("returns 400 for an invalid payload without consuming rate-limit quota", async () => {
    const req = makeRequest({ indoorPlants: 2 }); // missing ventilationSchedule
    const res = await POST(req);
    const body = await res.json();

    expect(res.status).toBe(400);
    expect(body.error).toMatch(/invalid request payload/i);
    expect(allow).not.toHaveBeenCalled();
    expect(generateGeminiContent).not.toHaveBeenCalled();
  });

  it("returns 400 for an unknown field in the payload without consuming quota", async () => {
    const req = makeRequest({ ...VALID_PAYLOAD, unknownField: "injected" });
    const res = await POST(req);

    expect(res.status).toBe(400);
    expect(allow).not.toHaveBeenCalled();
  });

  it("returns 400 when ventilationSchedule contains an out-of-range hour", async () => {
    const req = makeRequest({ ...VALID_PAYLOAD, ventilationSchedule: [24] });
    const res = await POST(req);
    expect(res.status).toBe(400);
    expect(allow).not.toHaveBeenCalled();
  });

  it("accepts a minimal payload with only ventilationSchedule", async () => {
    const req = makeRequest({ ventilationSchedule: [] });
    const res = await POST(req);
    expect(res.status).toBe(200);
  });

  // ── Rate limiting (applied after valid payload) ────────────────────────────

  it("returns 429 when rate limit is exceeded and does not call Gemini", async () => {
    vi.mocked(allow).mockReturnValue(false);

    const req = makeRequest(VALID_PAYLOAD);
    const res = await POST(req);
    const body = await res.json();

    expect(res.status).toBe(429);
    expect(body.error).toMatch(/too many requests/i);
    expect(generateGeminiContent).not.toHaveBeenCalled();
  });

  // ── Caller key: X-Forwarded-For handling ──────────────────────────────────

  it("uses the LAST non-empty X-Forwarded-For token as the caller key", async () => {
    // The first token is client-supplied (untrusted); the last is proxy-appended.
    const req = makeRequest(VALID_PAYLOAD, {
      "x-forwarded-for": "203.0.113.5, 10.0.0.1, 198.51.100.7",
    });

    await POST(req);

    expect(allow).toHaveBeenCalledWith("198.51.100.7");
  });

  it("uses the last token from a two-value X-Forwarded-For header", async () => {
    const req = makeRequest(VALID_PAYLOAD, {
      "x-forwarded-for": "203.0.113.5, 10.0.0.1",
    });

    await POST(req);

    expect(allow).toHaveBeenCalledWith("10.0.0.1");
  });

  it("falls back to 'anonymous' when X-Forwarded-For header is absent", async () => {
    const req = makeRequest(VALID_PAYLOAD); // no XFF header
    await POST(req);
    expect(allow).toHaveBeenCalledWith("anonymous");
  });

  it("falls back to 'anonymous' when X-Forwarded-For contains only whitespace", async () => {
    const req = makeRequest(VALID_PAYLOAD, {
      "x-forwarded-for": "  ,  ,  ",
    });
    await POST(req);
    expect(allow).toHaveBeenCalledWith("anonymous");
  });

  // ── Successful Gemini response ─────────────────────────────────────────────

  it("returns 200 with isFallback=false and the validated plan on a successful Gemini call", async () => {
    const req = makeRequest(VALID_PAYLOAD);
    const res = await POST(req);
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.ok).toBe(true);
    expect(body.isFallback).toBe(false);
    expect(body.plan.recommendations).toHaveLength(1);
    expect(body.plan.recommendations[0].action).toBe("Open windows in the morning");
    expect(body.plan.recommendations[0].confidence).toBe("medium");
  });

  // ── Fallback behavior and structure ───────────────────────────────────────

  it("returns 200 with isFallback=true and a complete fallback plan when Gemini throws", async () => {
    vi.mocked(generateGeminiContent).mockRejectedValue(new Error("Network failure"));

    const req = makeRequest(VALID_PAYLOAD);
    const res = await POST(req);
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.ok).toBe(true);
    expect(body.isFallback).toBe(true);
    // Fallback must have all three fields populated.
    expect(body.plan).toHaveProperty("recommendations");
    expect(body.plan).toHaveProperty("notes");
    expect(body.plan.recommendations).toHaveLength(3);
    // All fallback recommendations must be low confidence.
    for (const rec of body.plan.recommendations) {
      expect(rec.confidence).toBe("low");
    }
  });

  it("returns 200 with isFallback=true when Gemini returns non-JSON text", async () => {
    vi.mocked(generateGeminiContent).mockResolvedValue("Sorry, I cannot help with that.");

    const req = makeRequest(VALID_PAYLOAD);
    const res = await POST(req);
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.ok).toBe(true);
    expect(body.isFallback).toBe(true);
    expect(body.plan.recommendations.length).toBeGreaterThan(0);
  });

  it("returns 200 with isFallback=true when Gemini output fails schema validation", async () => {
    const invalidOutput = JSON.stringify({
      recommendations: [
        {
          action: "Do something",
          description: "Details here.",
          confidence: "super-high", // invalid enum value
        },
      ],
      aqi: 150, // extra unknown field — schema is .strict()
    });
    vi.mocked(generateGeminiContent).mockResolvedValue(invalidOutput);

    const req = makeRequest(VALID_PAYLOAD);
    const res = await POST(req);
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.isFallback).toBe(true);
    expect(body.plan.recommendations.length).toBeGreaterThan(0);
  });
});
