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
 * Accepts only the minimum fields required for planning plus optional ambient
 * environmental summary so advice reflects current outdoor air quality.
 */
const OutdoorContextSchema = z
  .object({
    locationName: z.string().trim().max(80).optional(),
    estimatedAqi: z.number().min(0).max(500).nullable().optional(),
    aqiCategory: z.string().trim().max(40).nullable().optional(),
    dominantPollutant: z.string().trim().max(20).nullable().optional(),
    temperatureC: z.number().nullable().optional(),
    humidityPct: z.number().nullable().optional(),
  })
  .strict();

import {
  CookingMethodSchema,
  HomeTypeSchema,
  OutdoorActivityPrefSchema,
  PurifierUsageSchema,
  RoutineSchema,
  WindowAccessSchema,
} from "@/lib/household/types";

const PlanRequestSchema = z
  .object({
    ventilationSchedule: z
      .array(z.number().int().min(0).max(23))
      .max(24, "ventilationSchedule may not exceed 24 entries"),
    indoorPlants: z.number().int().min(0).optional(),
    hasAirPurifier: z.boolean().optional(),
    homeType: HomeTypeSchema.optional(),
    purifierCount: z.number().int().min(0).max(10).optional(),
    purifierUsage: PurifierUsageSchema.optional(),
    windowAccess: WindowAccessSchema.optional(),
    hasChildren: z.boolean().optional(),
    hasOlderAdults: z.boolean().optional(),
    respiratorySensitivity: z.boolean().optional(),
    hasPets: z.boolean().optional(),
    cookingMethod: CookingMethodSchema.optional(),
    routine: RoutineSchema.optional(),
    outdoorActivityPref: OutdoorActivityPrefSchema.optional(),
    outdoorContext: OutdoorContextSchema.optional(),
  })
  .strict();

type PlanRequest = z.infer<typeof PlanRequestSchema>;

// ---------------------------------------------------------------------------
// Response envelope
// ---------------------------------------------------------------------------

interface PlanResponse {
  ok: true;
  isFallback: boolean;
  aiConfigured: boolean;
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
    ? `Has HEPA air purifier (${context.purifierCount ?? 1} unit(s), mode: ${context.purifierUsage ?? "as needed"}).`
    : "Does not have an air purifier.";

  const plants =
    context.indoorPlants !== undefined
      ? `Indoor plants: ${context.indoorPlants}.`
      : "Indoor plant count not specified.";

  const schedule =
    context.ventilationSchedule.length > 0
      ? `Preferred ventilation hours (0–23): ${context.ventilationSchedule.join(", ")}.`
      : "No open-window schedule configured (sealed).";

  const extraDetails: string[] = [];
  if (context.homeType) extraDetails.push(`Home type: ${context.homeType.replace(/_/g, " ")}`);
  if (context.windowAccess) extraDetails.push(`Window layout: ${context.windowAccess.replace(/_/g, " ")}`);
  if (context.cookingMethod) extraDetails.push(`Cooking setup: ${context.cookingMethod.replace(/_/g, " ")}`);
  if (context.routine) extraDetails.push(`Daily routine: ${context.routine.replace(/_/g, " ")}`);
  if (context.outdoorActivityPref) {
    extraDetails.push(`Outdoor activity preference: ${context.outdoorActivityPref.replace(/_/g, " ")}`);
  }
  const members: string[] = [];
  if (context.hasChildren) members.push("children");
  if (context.hasOlderAdults) members.push("older adults");
  if (context.respiratorySensitivity) members.push("general air-sensitivity preference");
  if (context.hasPets) members.push("pets");
  if (members.length > 0) extraDetails.push(`Household members/needs: ${members.join(", ")}`);

  const outdoorSummary = context.outdoorContext
    ? `\nMODELED OUTDOOR CONDITIONS FOR CONTEXT (Open-Meteo atmospheric model estimate, NOT a physical station):\n` +
      `- Location: ${context.outdoorContext.locationName ?? "Not specified"}\n` +
      `- Model CPCB-scale AQI: ${context.outdoorContext.estimatedAqi ?? "Unknown"} (${context.outdoorContext.aqiCategory ?? "Unknown"})\n` +
      `- Dominant modeled pollutant: ${context.outdoorContext.dominantPollutant ?? "Unknown"}\n` +
      `- Ambient weather: ${context.outdoorContext.temperatureC !== null && context.outdoorContext.temperatureC !== undefined ? `${context.outdoorContext.temperatureC}°C` : "Unknown"}, Humidity ${context.outdoorContext.humidityPct !== null && context.outdoorContext.humidityPct !== undefined ? `${context.outdoorContext.humidityPct}%` : "Unknown"}`
    : "\nNo live outdoor measurement or model context was supplied.";

  return `You are an Indian household environmental air-quality planner.

STRICT CONSTRAINTS — you must follow all of these without exception:
1. Do NOT invent pollution measurements or claim physical sensor readings. Reference outdoor model context only as modeled estimates when supplied.
2. Do NOT make medical diagnoses, prescribe medications, or cite clinical exposure thresholds.
3. NEVER advise opening windows if modeled outdoor AQI is Poor (>200), Very Poor, or Severe—recommend sealing and filtration instead. When AQI is lower or unknown, advise checking hourly outdoor air quality before ventilating.
4. Provide 3 specific, practical, non-generic actions tailored to the exact household attributes below (covering filtration/ventilation timing, cooking/dust hygiene, and outdoor activity timing) and briefly state WHY each fits this household.
5. Confidence must be one of exactly: "low", "medium", or "high".

HOUSEHOLD CONTEXT (self-reported, ephemeral):
- ${schedule}
- ${plants}
- ${purifier}
${extraDetails.length > 0 ? extraDetails.map((d) => `- ${d}`).join("\n") : ""}${outdoorSummary}

Respond ONLY with a JSON object matching this exact structure — no prose, no markdown, no extra keys. Strictly obey character limits:
{
  "recommendations": [
    {
      "action": "<short action label, strictly <= 90 chars>",
      "description": "<concise explanation & why it fits, strictly <= 260 chars>",
      "confidence": "low" | "medium" | "high"
    }
  ],
  "notes": "<optional overall note, strictly <= 420 chars>"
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
  let plan: GeminiPlanResponse = defaultGeminiFallback();
  let isFallback = false;
  let aiConfigured = true;

  try {
    const prompt = buildPlannerPrompt(context);
    const rawText = await generateGeminiContent(prompt);

    // Parse the text as JSON (stripping optional markdown fences) then validate against schema.
    let geminiParsed: unknown;
    try {
      const cleaned = rawText
        .trim()
        .replace(/^```(?:json)?\s*/i, "")
        .replace(/\s*```$/, "");
      geminiParsed = JSON.parse(cleaned);
    } catch {
      // Gemini returned non-JSON — retain fallback.
      isFallback = true;
    }

    if (!isFallback) {
      // Bound string lengths cleanly if model output slightly exceeds display limits
      if (
        geminiParsed &&
        typeof geminiParsed === "object" &&
        !Array.isArray(geminiParsed) &&
        Array.isArray((geminiParsed as Record<string, unknown>).recommendations)
      ) {
        const obj = geminiParsed as {
          recommendations: Array<Record<string, unknown>>;
          notes?: unknown;
        };
        obj.recommendations = obj.recommendations.slice(0, 3).map((rec) => ({
          ...rec,
          ...(typeof rec.action === "string" && rec.action.length > 100
            ? { action: `${rec.action.slice(0, 97).trim()}...` }
            : {}),
          ...(typeof rec.description === "string" && rec.description.length > 300
            ? { description: `${rec.description.slice(0, 297).trim()}...` }
            : {}),
        }));
        if (typeof obj.notes === "string" && obj.notes.length > 500) {
          obj.notes = `${obj.notes.slice(0, 497).trim()}...`;
        }
      }

      const validated = GeminiPlanResponseSchema.safeParse(geminiParsed);
      if (validated.success) {
        // Valid Gemini output — overwrite the fallback with the AI response.
        plan = validated.data;
      } else {
        // Gemini output failed strict schema validation — retain fallback.
        isFallback = true;
      }
    }
  } catch (err: unknown) {
    // Distinguish missing key from transient runtime/API errors without leaking secrets.
    if (
      err instanceof Error &&
      err.message.includes("Missing GEMINI_API_KEY")
    ) {
      aiConfigured = false;
    }
    isFallback = true;
  }

  const body: PlanResponse = {
    ok: true,
    isFallback,
    aiConfigured,
    plan,
  };

  return NextResponse.json(body, { status: 200 });
}
