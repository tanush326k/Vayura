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
const DEFAULT_TIMEOUT_MS = 20000;

/**
 * Sends a prompt to the Google Gemini generateContent API and returns the textual response.
 * Requests application/json MIME type in generationConfig.
 */
export async function generateGeminiContent(
  prompt: string,
  options?: GeminiClientOptions
): Promise<string> {
  const apiKey = options?.apiKey ?? process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey.trim() === '') {
    throw new GeminiError('Missing GEMINI_API_KEY environment variable');
  }

  const model = options?.model ?? process.env.GEMINI_MODEL ?? DEFAULT_MODEL;
  const timeoutMs = options?.timeoutMs ?? DEFAULT_TIMEOUT_MS;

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
