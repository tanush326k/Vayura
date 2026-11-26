/**
 * VAYURA — Environmental Intelligence Platform
 * src/app/api/gemini/ask/route.ts
 *
 * POST /api/gemini/ask
 * Conversational Environmental AI Assistant powered by Google Gemini.
 *
 * Security & Epistemic Rules:
 * - API key is read strictly server-side from process.env.GEMINI_API_KEY.
 * - Accepts optional non-identifying environmental context (location conditions,
 *   knowledge article topic, or household setup) when supplied by the user.
 * - Never pretends a static fallback template is an AI-generated response.
 * - Distinguishes modeled estimates from physical ground measurements, never
 *   fabricates legal citations, and never provides medical diagnoses.
 */

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { GeminiError, generateGeminiChat, streamGeminiChat } from "@/lib/gemini/client";
import { allow } from "@/lib/gemini/rateLimiter";

export const runtime = "nodejs";

const ChatMessageSchema = z
  .object({
    role: z.enum(["user", "assistant"]),
    content: z.string().trim().min(1).max(16000),
  })
  .strict();

const EnvironmentalContextSchema = z
  .object({
    locationName: z.string().trim().max(100).optional(),
    region: z.string().trim().max(120).optional(),
    estimatedAqi: z.number().min(0).max(500).nullable().optional(),
    aqiCategory: z.string().trim().max(40).nullable().optional(),
    dominantPollutant: z.string().trim().max(24).nullable().optional(),
    pollutants: z
      .record(z.string().max(16), z.number().nullable())
      .optional(),
    weather: z
      .object({
        temperatureC: z.number().nullable().optional(),
        humidityPct: z.number().nullable().optional(),
        windSpeedKmh: z.number().nullable().optional(),
        boundaryLayerHeightM: z.number().nullable().optional(),
        weatherLabel: z.string().max(60).optional(),
        visibilityKm: z.number().nullable().optional(),
      })
      .optional(),
    articleTopic: z
      .object({
        slug: z.string().max(100),
        title: z.string().max(160),
        category: z.string().max(80),
        summary: z.string().max(400).optional(),
      })
      .optional(),
    householdSummary: z
      .object({
        hasAirPurifier: z.boolean().optional(),
        indoorPlants: z.number().int().min(0).max(200).optional(),
        ventilationHours: z.array(z.number().int().min(0).max(23)).max(24).optional(),
      })
      .optional(),
  })
  .strict();

const AskRequestSchema = z
  .object({
    messages: z.array(ChatMessageSchema).min(1).max(16),
    context: EnvironmentalContextSchema.optional(),
    enableGrounding: z.boolean().optional(),
    stream: z.boolean().optional(),
  })
  .strict();

function resolveCallerKey(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const tokens = forwarded
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (tokens.length > 0) {
      return `ask:${tokens[tokens.length - 1]}`;
    }
  }
  return "ask:anonymous";
}

function buildSystemInstruction(
  ctx?: z.infer<typeof EnvironmentalContextSchema>
): string {
  const lines: string[] = [
    "You are Vayura AI, an authoritative, calm, and deeply knowledgeable environmental science, atmospheric physics, climate, and environmental governance assistant.",
    "",
    "CORE RESPONSIBILITIES:",
    "1. Answer open-ended natural-language questions clearly and accurately across air pollution, particulate matter (PM2.5/PM10), trace gases (NO2, SO2, CO, O3), atmospheric phenomena (fog, mist, haze, smog, temperature inversions, humidity, wind dispersion, boundary layer height), weather vs climate, Indian environmental governance (Air (Prevention and Control of Pollution) Act 1981, Environment (Protection) Act 1986, CPCB, State Pollution Control Boards, National Clean Air Programme / NCAP), and practical exposure reduction.",
    "2. Adapt depth to the user's question: concise and crystal-clear for straightforward questions, structured with subheadings or bullet points when explaining multi-step science or policy.",
    "3. Explain scientific terms in plain, accessible language alongside accurate terminology and standard units (µg/m³, mg/m³, °C, km/h, meters).",
    "",
    "EPISTEMIC & SAFETY STANDARDS (STRICT):",
    "- Distinguish clearly between: (a) established scientific/legal facts, (b) modeled environmental estimates (such as Open-Meteo / Copernicus CAMS atmospheric chemistry data), (c) practical interpretation, and (d) genuine uncertainty.",
    "- Never present model-based air quality values as physical ground-station measurements.",
    "- Never fabricate statutory section numbers, amendment years, exact dates, or invented local pollution readings. If unsure of a narrow statutory detail, state what is certain without guessing.",
    "- Never issue medical diagnoses or prescribe medication. Provide conservative, general, non-diagnostic precautionary guidance and advise consulting a qualified clinician for symptoms or conditions.",
    "- Allow users to ask about ANY city, topic, or follow-up freely, even if unrelated to their currently selected dashboard city.",
  ];

  if (ctx?.locationName || ctx?.estimatedAqi !== undefined || ctx?.weather) {
    lines.push("", "CURRENT DASHBOARD ENVIRONMENTAL CONTEXT (User-shared for this question):");
    if (ctx.locationName) {
      lines.push(`- Active Location: ${ctx.locationName}${ctx.region ? ` (${ctx.region})` : ""}`);
    }
    if (ctx.estimatedAqi !== null && ctx.estimatedAqi !== undefined) {
      lines.push(
        `- Modeled CPCB-Scale AQI: ${ctx.estimatedAqi} (${ctx.aqiCategory ?? "Unknown"}) via Open-Meteo Copernicus CAMS [Model Estimate, NOT a physical sensor]`
      );
    }
    if (ctx.dominantPollutant) {
      lines.push(`- Primary Modeled Driver: ${ctx.dominantPollutant}`);
    }
    if (ctx.pollutants && Object.keys(ctx.pollutants).length > 0) {
      const pairs = Object.entries(ctx.pollutants)
        .filter(([, v]) => v !== null && v !== undefined)
        .map(([k, v]) => `${k}: ${v}${k === "CO" ? " mg/m³" : " µg/m³"}`);
      if (pairs.length > 0) {
        lines.push(`- Current Modeled Pollutants: ${pairs.join(", ")}`);
      }
    }
    if (ctx.weather) {
      const wParts: string[] = [];
      if (ctx.weather.weatherLabel) wParts.push(ctx.weather.weatherLabel);
      if (ctx.weather.temperatureC !== null && ctx.weather.temperatureC !== undefined) {
        wParts.push(`Temp ${ctx.weather.temperatureC}°C`);
      }
      if (ctx.weather.humidityPct !== null && ctx.weather.humidityPct !== undefined) {
        wParts.push(`RH ${ctx.weather.humidityPct}%`);
      }
      if (ctx.weather.windSpeedKmh !== null && ctx.weather.windSpeedKmh !== undefined) {
        wParts.push(`Wind ${ctx.weather.windSpeedKmh} km/h`);
      }
      if (
        ctx.weather.boundaryLayerHeightM !== null &&
        ctx.weather.boundaryLayerHeightM !== undefined
      ) {
        wParts.push(`Boundary Layer Height ${ctx.weather.boundaryLayerHeightM} m`);
      }
      if (ctx.weather.visibilityKm !== null && ctx.weather.visibilityKm !== undefined) {
        wParts.push(`Visibility ${ctx.weather.visibilityKm} km`);
      }
      if (wParts.length > 0) {
        lines.push(`- Modeled Weather & Stability: ${wParts.join(" · ")}`);
      }
    }
    lines.push(
      "Use this location context when the user asks about 'here', 'today', 'this chart', or local conditions; otherwise focus directly on their topic."
    );
  }

  if (ctx?.articleTopic) {
    lines.push(
      "",
      "KNOWLEDGE ARTICLE CONTEXT:",
      `- Title: ${ctx.articleTopic.title}`,
      `- Category: ${ctx.articleTopic.category}`,
      ...(ctx.articleTopic.summary ? [`- Summary: ${ctx.articleTopic.summary}`] : []),
      "Reference or expand on this article naturally when answering the user's question."
    );
  }

  if (ctx?.householdSummary) {
    const h = ctx.householdSummary;
    lines.push(
      "",
      "HOUSEHOLD SETUP CONTEXT (Non-identifying, ephemeral):",
      `- Air purifier: ${h.hasAirPurifier ? "Yes (HEPA)" : "No"}`,
      `- Indoor plants: ${h.indoorPlants ?? 0}`,
      `- Preferred ventilation hours: ${
        h.ventilationHours && h.ventilationHours.length > 0
          ? h.ventilationHours.join(", ")
          : "None / Sealed"
      }`
    );
  }

  return lines.join("\n");
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, errorType: "BAD_REQUEST", message: "Invalid JSON payload." },
      { status: 400 }
    );
  }

  const parsed = AskRequestSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        ok: false,
        errorType: "BAD_REQUEST",
        message: "Please enter a valid question (up to 3,000 characters).",
      },
      { status: 400 }
    );
  }

  const { messages, context, enableGrounding, stream } = parsed.data;
  const lastMsg = messages[messages.length - 1];
  if (!lastMsg || lastMsg.role !== "user" || lastMsg.content.length > 4000) {
    return NextResponse.json(
      {
        ok: false,
        errorType: "BAD_REQUEST",
        message: "The latest question must be from the user and under 4,000 characters.",
      },
      { status: 400 }
    );
  }

  const callerKey = resolveCallerKey(request);
  if (!allow(callerKey, { limit: 18, windowMs: 60_000 })) {
    return NextResponse.json(
      {
        ok: false,
        errorType: "RATE_LIMITED",
        message: "You have sent several questions quickly. Please pause briefly and try again.",
      },
      { status: 429 }
    );
  }

  const geminiMessages = messages.map((m) => ({
    role: (m.role === "assistant" ? "model" : "user") as "user" | "model",
    text: m.content,
  }));

  const systemInstruction = buildSystemInstruction(context);

  if (stream) {
    const encoder = new TextEncoder();
    const sseStream = new ReadableStream({
      async start(controller) {
        const sendEvent = (obj: Record<string, unknown>) => {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(obj)}\n\n`));
        };

        try {
          const result = await streamGeminiChat(
            geminiMessages,
            systemInstruction,
            (delta) => sendEvent({ type: "delta", text: delta }),
            { useSearchGrounding: enableGrounding ?? false }
          );
          sendEvent({
            type: "done",
            ok: true,
            model: result.model,
            groundingSources: result.groundingSources,
          });
        } catch (err: unknown) {
          let errorType = "SERVER_ERROR";
          let message = "Unable to reach Gemini AI right now. Please try again.";
          if (err instanceof GeminiError && err.message.includes("Missing GEMINI_API_KEY")) {
            errorType = "UNCONFIGURED";
            message =
              "Gemini AI is currently unavailable because GEMINI_API_KEY is not configured on the server.";
          } else if (err instanceof GeminiError && err.isTimeout) {
            errorType = "TIMEOUT";
            message = "Gemini AI took too long to respond. Please try asking again.";
          } else if (err instanceof GeminiError && (err.status === 429 || err.status === 503)) {
            errorType = "UPSTREAM_BUSY";
            message = "Gemini AI is temporarily busy or quota-limited. Please retry in a few moments.";
          } else if (err instanceof GeminiError && (err.status === 401 || err.status === 403)) {
            errorType = "AUTH_ERROR";
            message = "Gemini AI authentication could not be verified. Please check GEMINI_API_KEY.";
          }
          sendEvent({ type: "error", ok: false, errorType, message });
        } finally {
          controller.close();
        }
      },
    });

    return new NextResponse(sseStream, {
      status: 200,
      headers: {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
      },
    });
  }

  try {
    const result = await generateGeminiChat(geminiMessages, systemInstruction, {
      useSearchGrounding: enableGrounding ?? false,
    });

    return NextResponse.json({
      ok: true,
      available: true,
      reply: result.text,
      model: result.model,
      groundingSources: result.groundingSources,
    });
  } catch (err: unknown) {
    if (err instanceof GeminiError && err.message.includes("Missing GEMINI_API_KEY")) {
      return NextResponse.json({
        ok: false,
        available: false,
        errorType: "UNCONFIGURED",
        message:
          "Gemini AI is currently unavailable because GEMINI_API_KEY is not configured in the server environment.",
      });
    }

    if (err instanceof GeminiError && err.isTimeout) {
      return NextResponse.json(
        {
          ok: false,
          available: true,
          errorType: "TIMEOUT",
          message: "Gemini AI took too long to respond. Please try asking again.",
        },
        { status: 504 }
      );
    }

    if (err instanceof GeminiError && (err.status === 429 || err.status === 503)) {
      return NextResponse.json(
        {
          ok: false,
          available: true,
          errorType: "UPSTREAM_BUSY",
          message:
            "Gemini AI is temporarily busy or quota-limited. Please retry in a few moments.",
        },
        { status: 503 }
      );
    }

    if (err instanceof GeminiError && (err.status === 401 || err.status === 403)) {
      return NextResponse.json(
        {
          ok: false,
          available: false,
          errorType: "AUTH_ERROR",
          message:
            "Gemini AI authentication could not be verified. Please check the server GEMINI_API_KEY.",
        },
        { status: 502 }
      );
    }

    return NextResponse.json(
      {
        ok: false,
        available: true,
        errorType: "SERVER_ERROR",
        message: "Unable to reach Gemini AI right now. Please try again.",
      },
      { status: 502 }
    );
  }
}
