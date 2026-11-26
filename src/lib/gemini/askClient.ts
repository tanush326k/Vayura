/**
 * VAYURA — Environmental Intelligence Platform
 * src/lib/gemini/askClient.ts
 *
 * Client-side wrapper for POST /api/gemini/ask supporting progressive SSE streaming
 * as well as JSON responses, with honest error / unconfigured handling.
 */

export interface AskMessage {
  role: "user" | "assistant";
  content: string;
}

export interface AskEnvironmentalContext {
  locationName?: string;
  region?: string;
  estimatedAqi?: number | null;
  aqiCategory?: string | null;
  dominantPollutant?: string | null;
  pollutants?: Record<string, number | null>;
  weather?: {
    temperatureC?: number | null;
    humidityPct?: number | null;
    windSpeedKmh?: number | null;
    boundaryLayerHeightM?: number | null;
    weatherLabel?: string;
    visibilityKm?: number | null;
  };
  articleTopic?: {
    slug: string;
    title: string;
    category: string;
    summary?: string;
  };
  householdSummary?: {
    hasAirPurifier?: boolean;
    indoorPlants?: number;
    ventilationHours?: number[];
  };
}

export interface GroundingSource {
  title: string;
  uri: string;
}

export type AskClientResult =
  | {
      ok: true;
      reply: string;
      model: string;
      groundingSources: GroundingSource[];
    }
  | {
      ok: false;
      errorType:
        | "UNCONFIGURED"
        | "RATE_LIMITED"
        | "TIMEOUT"
        | "UPSTREAM_BUSY"
        | "AUTH_ERROR"
        | "BAD_REQUEST"
        | "SERVER_ERROR"
        | "NETWORK_ERROR";
      message: string;
    };

export async function askEnvironmentalAssistant(params: {
  messages: AskMessage[];
  context?: AskEnvironmentalContext;
  enableGrounding?: boolean;
  onDelta?: (deltaText: string, accumulated: string) => void;
}): Promise<AskClientResult> {
  try {
    const useStream = Boolean(params.onDelta);
    const res = await fetch("/api/gemini/ask", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        messages: params.messages.slice(-16),
        ...(params.context ? { context: params.context } : {}),
        enableGrounding: params.enableGrounding ?? false,
        stream: useStream,
      }),
    });

    const contentType = res.headers.get("content-type") ?? "";
    if (useStream && res.ok && contentType.includes("text/event-stream") && res.body) {
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let accumulated = "";
      let finalModel = "gemini";
      let groundingSources: GroundingSource[] = [];

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split("\n\n");
        buffer = events.pop() ?? "";

        for (const evt of events) {
          const line = evt.split("\n").find((l) => l.startsWith("data:"));
          if (!line) continue;
          try {
            const payload = JSON.parse(line.slice(5).trim()) as {
              type?: string;
              text?: string;
              model?: string;
              groundingSources?: GroundingSource[];
              errorType?: AskClientResult extends { ok: false; errorType: infer E } ? E : string;
              message?: string;
            };
            if (payload.type === "delta" && typeof payload.text === "string") {
              accumulated += payload.text;
              params.onDelta?.(payload.text, accumulated);
            } else if (payload.type === "done") {
              finalModel = payload.model ?? "gemini";
              groundingSources = Array.isArray(payload.groundingSources)
                ? payload.groundingSources
                : [];
            } else if (payload.type === "error") {
              return {
                ok: false,
                errorType: (payload.errorType as "SERVER_ERROR") ?? "SERVER_ERROR",
                message:
                  payload.message ??
                  "Unable to generate an answer from Gemini AI right now. Please try again.",
              };
            }
          } catch {
            // Skip malformed frame
          }
        }
      }

      if (accumulated.trim().length > 0) {
        return {
          ok: true,
          reply: accumulated,
          model: finalModel,
          groundingSources,
        };
      }
    }

    const data = await res.json();
    if (data?.ok === true && typeof data.reply === "string") {
      return {
        ok: true,
        reply: data.reply,
        model: data.model ?? "gemini",
        groundingSources: Array.isArray(data.groundingSources) ? data.groundingSources : [],
      };
    }

    return {
      ok: false,
      errorType: data?.errorType ?? "SERVER_ERROR",
      message:
        data?.message ??
        "Unable to generate an answer from Gemini AI right now. Please try again.",
    };
  } catch {
    return {
      ok: false,
      errorType: "NETWORK_ERROR",
      message: "Network error while contacting Vayura AI. Please check your connection.",
    };
  }
}
