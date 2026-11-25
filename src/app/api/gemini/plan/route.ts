/**
 * POST /api/gemini/plan
 *
 * Server-side Gemini household air-quality action planner.
 *
 * Security model:
 * - Consent is verified server-side from the signed HttpOnly cookie.
 *   The client may not assert or override consent.
 * - Household context is supplied by the client per-request and is treated
 *   as untrusted input that is validated before use. It is never persisted.
 * - The Gemini API key is read exclusively from server-side environment
 *   variables and is never echoed or logged.
 * - Rate-limiting uses the IP address extracted from X-Forwarded-For as the
 *   caller key. See resolveCallerKey() for the trust model and its limits.
 *
 * Request pipeline order (enforced):
 *   1. Consent check   – reject unauthenticated requests before any work.
 *   2. Body parse & validate – reject malformed payloads before consuming quota.
 *   3. Rate limiting   – enforce per-caller quota immediately before Gemini.
 *   4. Gemini request  – call AI only for valid, consented, within-quota requests.
 */

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { hasValidConsent } from "@/lib/consent/server";
import { generateGeminiContent } from "@/lib/gemini/client";
import { defaultGeminiFallback } from "@/lib/gemini/fallback";
import { allow } from "@/lib/gemini/rateLimiter";
import { GeminiPlanResponse, GeminiPlanResponseSchema } from "@/lib/gemini/schema";

export const runtime = "nodejs";

// ---------------------------------------------------------------------------
// Request payload schema
// ---------------------------------------------------------------------------

/**
 * Narrow schema for the household context accepted by this endpoint.
 * Accepts only the minimum fields required for planning and rejects unknown
 * fields explicitly (.strict()).
 */
const PlanRequestSchema = z
  .object({
    ventilationSchedule: z
      .array(z.number().int().min(0).max(23))
      .max(24, "ventilationSchedule may not exceed 24 entries"),
    indoorPlants: z.number().int().min(0).optional(),
    hasAirPurifier: z.boolean().optional(),
  })
  .strict();

type PlanRequest = z.infer<typeof PlanRequestSchema>;

// ---------------------------------------------------------------------------
// Response envelope
// ---------------------------------------------------------------------------

interface PlanResponse {
  ok: true;
  isFallback: boolean;
  plan: GeminiPlanResponse;
}

// ---------------------------------------------------------------------------
// Prompt builder
// ---------------------------------------------------------------------------

/**
 * Builds a constrained prompt from the validated household context.
 *
 * Rules enforced in the prompt:
 * - Gemini must NOT calculate, determine, or reference AQI values.
 * - Gemini must NOT make medical diagnoses, medication recommendations, or
 *   specific health-threshold claims.
 * - Gemini must NOT invent pollution measurements or live sensor readings.
 * - Ventilation advice must be conditional on outdoor air quality.
 * - Recommendations must be conservative and practical.
 * - Response must be valid JSON matching the GeminiPlanResponseSchema.
 *
 * All interpolated values come from Zod-validated integer/boolean fields;
 * there is no free-text input surface for prompt injection.
 */
function buildPlannerPrompt(context: PlanRequest): string {
  const purifier = context.hasAirPurifier
    ? "The household has an air purifier."
    : "The household does not have an air purifier.";

  const plants =
    context.indoorPlants !== undefined
      ? `There are ${context.indoorPlants} indoor plants.`
      : "Indoor plant count is not specified.";

  const schedule =
    context.ventilationSchedule.length > 0
      ? `The household ventilates during the following hours (0–23): ${context.ventilationSchedule.join(", ")}.`
      : "No ventilation schedule is configured.";

  return `You are a conservative indoor air-quality action planner.

STRICT CONSTRAINTS — you must follow all of these without exception:
1. Do NOT calculate, estimate, or reference AQI index values or sub-index scores.
2. Do NOT make medical diagnoses, recommend medications, or state specific health exposure thresholds.
3. Do NOT invent or assume current outdoor or indoor pollution measurements. No live data is provided.
4. Any ventilation advice MUST be conditional: check outdoor air quality before opening windows or increasing air exchange.
5. Recommendations must be practical, generic, and conservative. Do not overstate risk or benefit.
6. Provide at most 3 recommendations.
7. Confidence must be one of exactly: "low", "medium", or "high". Use "low" unless there is a strong generic basis.

HOUSEHOLD CONTEXT (treat as self-reported, not verified):
- ${schedule}
- ${plants}
- ${purifier}

Respond ONLY with a JSON object matching this exact structure — no prose, no markdown, no extra keys:
{
  "recommendations": [
    {
      "action": "<short action label, max 100 chars>",
      "description": "<explanation, max 300 chars>",
      "confidence": "low" | "medium" | "high"
    }
  ],
  "notes": "<optional overall note, max 500 chars>"
}`;
}

// ---------------------------------------------------------------------------
// Caller key helper
// ---------------------------------------------------------------------------

/**
 * Derives the rate-limit caller key from the request.
 *
 * Strategy: use the LAST non-empty trimmed token from X-Forwarded-For.
 *
 * Trust model:
 *   Render's reverse proxy appends the real observed client IP to the right of
 *   the X-Forwarded-For list. Any values to the left of that IP were supplied
 *   by the client or intermediate hops and are untrusted. Taking the last token
 *   gives the IP as recorded by the proxy closest to the application, which
 *   the client cannot spoof.
 *
 * ⚠️  DEPLOYMENT ASSUMPTION: this strategy is correct only when Render's proxy
 *   appends (not prepends) its observed IP. This assumption MUST be confirmed
 *   against Render's proxy header documentation before this service handles
 *   production traffic. If the deployment topology changes (e.g. multiple
 *   proxy tiers, CDN in front), the last-token strategy must be re-evaluated.
 *
 * Fallback: when the header is absent or all tokens are empty, the caller is
 *   placed into a shared "anonymous" bucket. All anonymous callers then share
 *   one rate-limit window, which is intentionally conservative.
 */
function resolveCallerKey(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    // Split on commas, trim whitespace, discard empty segments.
    const tokens = forwarded
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    // Use the last token: the IP appended by the trusted proxy.
    if (tokens.length > 0) {
      return tokens[tokens.length - 1];
    }
  }
  // No usable IP — fall back to a shared anonymous bucket.
  return "anonymous";
}

// ---------------------------------------------------------------------------
// Route handler
// ---------------------------------------------------------------------------

export async function POST(request: NextRequest): Promise<NextResponse> {
  // ── Step 1: Consent check ────────────────────────────────────────────────
  // Server-side only, from the signed HttpOnly cookie. Must be first so
  // unauthenticated requests are rejected before any further work.
  if (!hasValidConsent(request)) {
    return NextResponse.json(
      { error: "Consent required. Please grant data-sharing consent before requesting planning." },
      { status: 403 }
    );
  }

  // ── Step 2: Parse and validate request body ──────────────────────────────
  // Validation occurs before rate limiting so that malformed requests do not
  // consume quota. The body is never stored after this point.
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON in request body." },
      { status: 400 }
    );
  }

  const parsed = PlanRequestSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Invalid request payload.",
        details: parsed.error.format(),
      },
      { status: 400 }
    );
  }

  const context = parsed.data;

  // ── Step 3: Rate limiting ────────────────────────────────────────────────
  // Applied after payload validation and immediately before the Gemini call
  // so that only well-formed, consented requests consume quota.
  const callerKey = resolveCallerKey(request);
  if (!allow(callerKey)) {
    return NextResponse.json(
      { error: "Too many requests. Please wait before retrying." },
      { status: 429 }
    );
  }

  // ── Step 4: Call Gemini and validate output ──────────────────────────────
  // Initialize plan to the deterministic fallback. Any successful Gemini
  // response that passes schema validation overwrites this value.
  // Initializing here eliminates the need for a non-null assertion later and
  // makes the fallback the structural default for all error paths.
  let plan: GeminiPlanResponse = defaultGeminiFallback();
  let isFallback = false;

  try {
    const prompt = buildPlannerPrompt(context);
    const rawText = await generateGeminiContent(prompt);

    // Parse the text as JSON then validate against the strict schema.
    let geminiParsed: unknown;
    try {
      geminiParsed = JSON.parse(rawText);
    } catch {
      // Gemini returned non-JSON — retain the already-initialized fallback.
      isFallback = true;
    }

    if (!isFallback) {
      const validated = GeminiPlanResponseSchema.safeParse(geminiParsed);
      if (validated.success) {
        // Valid Gemini output — overwrite the fallback with the AI response.
        plan = validated.data;
      } else {
        // Gemini output failed strict schema validation — retain fallback.
        isFallback = true;
      }
    }
  } catch {
    // Any error from the Gemini client (timeout, network error, missing key,
    // non-2xx HTTP) triggers the safe fallback. No internal detail is exposed.
    isFallback = true;
  }

  const body: PlanResponse = {
    ok: true,
    isFallback,
    plan,
  };

  return NextResponse.json(body, { status: 200 });
}
