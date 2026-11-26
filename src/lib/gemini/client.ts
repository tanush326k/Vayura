/**
 * Server-only Google Gemini API client for Vayura.
 * 
 * - API key read strictly from process.env.GEMINI_API_KEY.
 * - Configurable model via process.env.GEMINI_MODEL (defaults to 'gemini-2.5-flash').
 * - Fixed 8-second timeout using AbortController.
 * - Strictly server-side; zero logging of prompts, keys, or responses.
 */

export interface GeminiClientOptions {
  apiKey?: string;
  model?: string;
  timeoutMs?: number;
}

export class GeminiError extends Error {
  public readonly status?: number;
  public readonly isTimeout: boolean;

  constructor(message: string, options?: { status?: number; isTimeout?: boolean; cause?: unknown }) {
    super(message, options ? { cause: options.cause } : undefined);
    this.name = 'GeminiError';
    this.status = options?.status;
    this.isTimeout = options?.isTimeout ?? false;
  }
}

const DEFAULT_MODEL = 'gemini-2.5-flash';
const CONTENT_MODEL_CANDIDATES = [
  'gemini-3-flash-preview',
  'gemini-flash-lite-latest',
  'gemini-3.5-flash-lite',
];
const CHAT_MODEL_CANDIDATES = [
  'gemini-3-flash-preview',
  'gemini-flash-lite-latest',
  'gemini-3.5-flash-lite',
  'gemini-flash-latest',
  'gemini-3.8-flash',
];
const DEFAULT_TIMEOUT_MS = 20000;

async function fetchGeminiContentOnce(
  prompt: string,
  model: string,
  apiKey: string,
  timeoutMs: number,
  disableThinking = false
): Promise<string> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => {
    controller.abort();
  }, timeoutMs);

  const requestBody = {
    contents: [
      {
        parts: [
          {
            text: prompt,
          },
        ],
      },
    ],
    generationConfig: {
      responseMimeType: 'application/json',
      ...(disableThinking ? { thinkingConfig: { thinkingBudget: 0 } } : {}),
    },
  };

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody),
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new GeminiError(`Gemini API HTTP ${response.status}`, {
        status: response.status,
      });
    }

    const data = await response.json();

    const candidate = data?.candidates?.[0];
    const text = candidate?.content?.parts?.[0]?.text;

    if (typeof text !== 'string') {
      throw new GeminiError('Malformed or empty response from Gemini API');
    }

    return text;
  } catch (error: unknown) {
    if (error instanceof GeminiError) {
      throw error;
    }

    if (error instanceof Error && error.name === 'AbortError') {
      throw new GeminiError(`Gemini API request timed out after ${timeoutMs}ms`, {
        isTimeout: true,
        cause: error,
      });
    }

    throw new GeminiError('Gemini API network request failed', {
      cause: error,
    });
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * Sends a prompt to the Google Gemini generateContent API and returns the textual response.
 * Requests application/json MIME type in generationConfig.
 * Automatically falls back across current Gemini Flash models if the default/configured
 * model returns 404 (deprecated for new keys) or 503 (transient overload).
 */
export async function generateGeminiContent(
  prompt: string,
  options?: GeminiClientOptions
): Promise<string> {
  const apiKey = options?.apiKey ?? process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey.trim() === '') {
    throw new GeminiError('Missing GEMINI_API_KEY environment variable');
  }

  const primaryModel = options?.model ?? process.env.GEMINI_MODEL ?? DEFAULT_MODEL;
  const timeoutMs = options?.timeoutMs ?? DEFAULT_TIMEOUT_MS;

  try {
    return await fetchGeminiContentOnce(prompt, primaryModel, apiKey.trim(), timeoutMs);
  } catch (err: unknown) {
    // Only cascade on 404/503/timeout when caller did not pin an explicit override option
    if (
      !options?.model &&
      err instanceof GeminiError &&
      (err.status === 404 || err.status === 503 || err.isTimeout)
    ) {
      for (const fallbackModel of CONTENT_MODEL_CANDIDATES) {
        if (fallbackModel === primaryModel) continue;
        try {
          return await fetchGeminiContentOnce(
            prompt,
            fallbackModel,
            apiKey.trim(),
            Math.min(timeoutMs, 10000),
            true
          );
        } catch (innerErr: unknown) {
          if (
            !(
              innerErr instanceof GeminiError &&
              (innerErr.status === 404 || innerErr.status === 503 || innerErr.isTimeout)
            )
          ) {
            throw innerErr;
          }
        }
      }
    }
    throw err;
  }
}

export interface GeminiChatMessage {
  role: 'user' | 'model';
  text: string;
}

export interface GeminiChatResult {
  text: string;
  model: string;
  groundingSources: Array<{ title: string; uri: string }>;
}

/**
 * Multi-turn conversational request to Google Gemini generateContent API.
 * Supports systemInstruction, conversation history, model resilience across active
 * Gemini Flash endpoints, and optional Google Search grounding with automatic fallback.
 */
export async function generateGeminiChat(
  messages: GeminiChatMessage[],
  systemInstruction: string,
  options?: GeminiClientOptions & { useSearchGrounding?: boolean; temperature?: number }
): Promise<GeminiChatResult> {
  const apiKey = options?.apiKey ?? process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey.trim() === '') {
    throw new GeminiError('Missing GEMINI_API_KEY environment variable');
  }

  const trimmedKey = apiKey.trim();
  const primaryModel = options?.model ?? process.env.GEMINI_MODEL ?? CHAT_MODEL_CANDIDATES[0]!;
  const timeoutMs = options?.timeoutMs ?? 25000;

  const runRequest = async (model: string, withSearch: boolean): Promise<GeminiChatResult> => {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent?key=${encodeURIComponent(trimmedKey)}`;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => {
      controller.abort();
    }, timeoutMs);

    const requestBody: Record<string, unknown> = {
      systemInstruction: {
        parts: [{ text: systemInstruction }],
      },
      contents: messages.map((m) => ({
        role: m.role,
        parts: [{ text: m.text }],
      })),
      generationConfig: {
        temperature: options?.temperature ?? 0.4,
        maxOutputTokens: 2048,
        thinkingConfig: { thinkingBudget: 0 },
      },
    };

    if (withSearch) {
      requestBody.tools = [{ google_search: {} }];
    }

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
        signal: controller.signal,
      });

      if (!response.ok) {
        throw new GeminiError(`Gemini API HTTP ${response.status}`, {
          status: response.status,
        });
      }

      const data = await response.json();
      const candidate = data?.candidates?.[0];
      const parts: Array<{ text?: string }> = candidate?.content?.parts ?? [];
      const text = parts
        .map((p) => (typeof p.text === 'string' ? p.text : ''))
        .join('')
        .trim();

      if (!text) {
        throw new GeminiError('Malformed or empty response from Gemini API');
      }

      const rawChunks: Array<{ web?: { title?: string; uri?: string } }> =
        candidate?.groundingMetadata?.groundingChunks ?? [];
      const seen = new Set<string>();
      const groundingSources: Array<{ title: string; uri: string }> = [];
      for (const chunk of rawChunks) {
        const uri = chunk?.web?.uri;
        if (typeof uri === 'string' && uri.startsWith('http') && !seen.has(uri)) {
          seen.add(uri);
          groundingSources.push({
            title: chunk.web?.title || new URL(uri).hostname,
            uri,
          });
        }
      }

      return { text, model, groundingSources: groundingSources.slice(0, 5) };
    } catch (error: unknown) {
      if (error instanceof GeminiError) {
        throw error;
      }
      if (error instanceof Error && error.name === 'AbortError') {
        throw new GeminiError(`Gemini API request timed out after ${timeoutMs}ms`, {
          isTimeout: true,
          cause: error,
        });
      }
      throw new GeminiError('Gemini API network request failed', {
        cause: error,
      });
    } finally {
      clearTimeout(timeoutId);
    }
  };

  const candidates = options?.model
    ? [primaryModel]
    : Array.from(new Set([primaryModel, ...CHAT_MODEL_CANDIDATES]));

  let lastError: unknown;
  for (const model of candidates) {
    if (options?.useSearchGrounding) {
      try {
        return await runRequest(model, true);
      } catch (err) {
        // Search grounding may be unsupported/quota-limited (400/404/429) on some tiers — retry ungrounded
        if (
          err instanceof GeminiError &&
          (err.status === 400 || err.status === 404 || err.status === 429)
        ) {
          try {
            return await runRequest(model, false);
          } catch (ungroundedErr) {
            lastError = ungroundedErr;
            if (
              ungroundedErr instanceof GeminiError &&
              (ungroundedErr.status === 404 || ungroundedErr.status === 503)
            ) {
              continue;
            }
            throw ungroundedErr;
          }
        }
        lastError = err;
        if (err instanceof GeminiError && err.status === 503) {
          continue;
        }
        throw err;
      }
    } else {
      try {
        return await runRequest(model, false);
      } catch (err) {
        lastError = err;
        if (err instanceof GeminiError && (err.status === 404 || err.status === 503)) {
          continue;
        }
        throw err;
      }
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new GeminiError('All Gemini models are currently unavailable');
}

/**
 * Opens an SSE stream against Gemini streamGenerateContent?alt=sse and emits
 * incremental text deltas + final model/grounding metadata.
 */
export async function streamGeminiChat(
  messages: GeminiChatMessage[],
  systemInstruction: string,
  onChunk: (deltaText: string) => void,
  options?: GeminiClientOptions & { useSearchGrounding?: boolean; temperature?: number }
): Promise<GeminiChatResult> {
  const apiKey = options?.apiKey ?? process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey.trim() === '') {
    throw new GeminiError('Missing GEMINI_API_KEY environment variable');
  }

  const trimmedKey = apiKey.trim();
  const candidates = options?.model
    ? [options.model]
    : Array.from(
        new Set([
          ...(process.env.GEMINI_MODEL ? [process.env.GEMINI_MODEL] : []),
          ...CHAT_MODEL_CANDIDATES,
        ])
      );
  const timeoutMs = options?.timeoutMs ?? 25000;

  const tryStream = async (
    model: string,
    withSearch: boolean,
    withThinkingZero: boolean
  ): Promise<GeminiChatResult> => {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:streamGenerateContent?alt=sse&key=${encodeURIComponent(trimmedKey)}`;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    const genConfig: Record<string, unknown> = {
      temperature: options?.temperature ?? 0.4,
      maxOutputTokens: 2048,
    };
    if (withThinkingZero) {
      genConfig.thinkingConfig = { thinkingBudget: 0 };
    }

    const requestBody: Record<string, unknown> = {
      systemInstruction: { parts: [{ text: systemInstruction }] },
      contents: messages.map((m) => ({ role: m.role, parts: [{ text: m.text }] })),
      generationConfig: genConfig,
      ...(withSearch ? { tools: [{ google_search: {} }] } : {}),
    };

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody),
        signal: controller.signal,
      });

      if (!response.ok || !response.body) {
        throw new GeminiError(`Gemini API HTTP ${response.status}`, { status: response.status });
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let fullText = '';
      const seen = new Set<string>();
      const groundingSources: Array<{ title: string; uri: string }> = [];

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const lines = buffer.split(/\r?\n/);
        buffer = lines.pop() ?? '';

        for (const line of lines) {
          if (!line.startsWith('data:')) continue;
          const jsonStr = line.slice(5).trim();
          if (!jsonStr || jsonStr === '[DONE]') continue;
          try {
            const payload = JSON.parse(jsonStr);
            const candidate = payload?.candidates?.[0];
            const parts: Array<{ text?: string }> = candidate?.content?.parts ?? [];
            const delta = parts.map((p) => (typeof p.text === 'string' ? p.text : '')).join('');
            if (delta) {
              fullText += delta;
              onChunk(delta);
            }
            const rawChunks: Array<{ web?: { title?: string; uri?: string } }> =
              candidate?.groundingMetadata?.groundingChunks ?? [];
            for (const chunk of rawChunks) {
              const uri = chunk?.web?.uri;
              if (typeof uri === 'string' && uri.startsWith('http') && !seen.has(uri)) {
                seen.add(uri);
                groundingSources.push({
                  title: chunk.web?.title || new URL(uri).hostname,
                  uri,
                });
              }
            }
          } catch {
            // Skip partial/malformed SSE line
          }
        }
      }

      if (!fullText.trim()) {
        throw new GeminiError('Malformed or empty response from Gemini API');
      }

      return { text: fullText.trim(), model, groundingSources: groundingSources.slice(0, 5) };
    } catch (error: unknown) {
      if (error instanceof GeminiError) throw error;
      if (error instanceof Error && error.name === 'AbortError') {
        throw new GeminiError(`Gemini API request timed out after ${timeoutMs}ms`, {
          isTimeout: true,
          cause: error,
        });
      }
      throw new GeminiError('Gemini API network request failed', { cause: error });
    } finally {
      clearTimeout(timeoutId);
    }
  };

  let lastError: unknown;
  for (const model of candidates) {
    try {
      return await tryStream(model, Boolean(options?.useSearchGrounding), true);
    } catch (err) {
      lastError = err;
      if (err instanceof GeminiError && err.status === 400) {
        // Retry without thinkingBudget / search grounding if rejected by model tier
        try {
          return await tryStream(model, false, false);
        } catch (inner) {
          lastError = inner;
          if (inner instanceof GeminiError && (inner.status === 404 || inner.status === 503)) {
            continue;
          }
          throw inner;
        }
      }
      if (
        err instanceof GeminiError &&
        (err.status === 404 || err.status === 503 || err.status === 429)
      ) {
        if (options?.useSearchGrounding && err.status === 429) {
          try {
            return await tryStream(model, false, true);
          } catch (inner) {
            lastError = inner;
          }
        }
        continue;
      }
      throw err;
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new GeminiError('All Gemini models are currently unavailable');
}
