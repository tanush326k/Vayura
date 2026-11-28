/**
 * VAYURA — Environmental Intelligence Platform
 * tests/unit/gemini/callerKey.test.ts
 */

import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { resolveCallerKey } from "@/lib/gemini/callerKey";

function makeRequest(headers: Record<string, string> = {}): NextRequest {
  return new NextRequest("http://localhost:3000/api/gemini/ask", {
    method: "POST",
    headers,
  });
}

describe("resolveCallerKey", () => {
  it("extracts a single x-forwarded-for token", () => {
    const req = makeRequest({ "x-forwarded-for": "203.0.113.5" });
    expect(resolveCallerKey(req)).toBe("203.0.113.5");
  });

  it("selects the last non-empty trimmed token from comma-separated values", () => {
    const req = makeRequest({
      "x-forwarded-for": "203.0.113.5, 10.0.0.1,  198.51.100.7  ",
    });
    expect(resolveCallerKey(req)).toBe("198.51.100.7");
  });

  it("skips trailing empty tokens and extra whitespace", () => {
    const req = makeRequest({
      "x-forwarded-for": "203.0.113.5, , 198.51.100.9 ,  ",
    });
    expect(resolveCallerKey(req)).toBe("198.51.100.9");
  });

  it("falls back to 'anonymous' when x-forwarded-for is missing", () => {
    const req = makeRequest();
    expect(resolveCallerKey(req)).toBe("anonymous");
  });

  it("falls back to 'anonymous' when x-forwarded-for is whitespace-only or empty segments", () => {
    expect(resolveCallerKey(makeRequest({ "x-forwarded-for": "   " }))).toBe("anonymous");
    expect(resolveCallerKey(makeRequest({ "x-forwarded-for": "  ,  ,  " }))).toBe("anonymous");
  });

  it("falls back to 'ask:anonymous' when 'ask' prefix is provided without a usable IP", () => {
    expect(resolveCallerKey(makeRequest(), "ask")).toBe("ask:anonymous");
    expect(resolveCallerKey(makeRequest({ "x-forwarded-for": " , " }), "ask")).toBe(
      "ask:anonymous"
    );
  });

  it("applies the 'ask' namespace prefix to a resolved key", () => {
    const req = makeRequest({
      "x-forwarded-for": "203.0.113.5, 10.0.0.1, 198.51.100.7",
    });
    expect(resolveCallerKey(req, "ask")).toBe("ask:198.51.100.7");
  });

  it("preserves exact prefix:key formatting and ignores untrusted fallback headers", () => {
    const req = makeRequest({
      "x-real-ip": "192.0.2.10",
      "cf-connecting-ip": "192.0.2.20",
    });
    expect(resolveCallerKey(req)).toBe("anonymous");
    expect(resolveCallerKey(req, "ask")).toBe("ask:anonymous");

    const prefixed = resolveCallerKey(
      makeRequest({ "x-forwarded-for": " 2001:db8::1 " }),
      "ask"
    );
    expect(prefixed).toBe("ask:2001:db8::1");
  });
});
