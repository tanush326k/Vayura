import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { generateGeminiContent, GeminiError } from '@/lib/gemini/client';

describe('Gemini Client (generateGeminiContent)', () => {
  const originalFetch = global.fetch;
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv };
    process.env.GEMINI_API_KEY = 'test-secret-key';
  });

  afterEach(() => {
    global.fetch = originalFetch;
    process.env = originalEnv;
    vi.restoreAllMocks();
  });

  it('successfully extracts text from Gemini API response', async () => {
    const mockApiResponse = {
      candidates: [
        {
          content: {
            parts: [
              {
                text: '{"recommendations":[]}',
              },
            ],
          },
        },
      ],
    };

    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => mockApiResponse,
    } as unknown as Response);

    const result = await generateGeminiContent('Provide recommendations');

    expect(result).toBe('{"recommendations":[]}');
    expect(global.fetch).toHaveBeenCalledTimes(1);

    const [calledUrl, calledOptions] = (global.fetch as any).mock.calls[0];
    expect(calledUrl).toContain('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent');
    expect(calledUrl).toContain('key=test-secret-key');
    expect(calledOptions.method).toBe('POST');
    expect(JSON.parse(calledOptions.body)).toEqual({
      contents: [
        {
          parts: [{ text: 'Provide recommendations' }],
        },
      ],
      generationConfig: {
        responseMimeType: 'application/json',
      },
    });
  });

  it('uses custom model from options or process.env.GEMINI_MODEL', async () => {
    process.env.GEMINI_MODEL = 'gemini-1.5-pro';

    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        candidates: [{ content: { parts: [{ text: 'custom-model-result' }] } }],
      }),
    } as unknown as Response);

    const result = await generateGeminiContent('Hello');
    expect(result).toBe('custom-model-result');
    expect((global.fetch as any).mock.calls[0][0]).toContain('models/gemini-1.5-pro:generateContent');

    // Override via options
    await generateGeminiContent('Hello again', { model: 'gemini-2.5-pro' });
    expect((global.fetch as any).mock.calls[1][0]).toContain('models/gemini-2.5-pro:generateContent');
  });

  it('throws GeminiError when GEMINI_API_KEY is missing or empty', async () => {
    delete process.env.GEMINI_API_KEY;

    await expect(generateGeminiContent('test prompt')).rejects.toThrow(GeminiError);
    await expect(generateGeminiContent('test prompt')).rejects.toThrow(
      'Missing GEMINI_API_KEY environment variable'
    );

    // Whitespace only
    process.env.GEMINI_API_KEY = '   ';
    await expect(generateGeminiContent('test prompt')).rejects.toThrow(GeminiError);
  });

  it('handles HTTP error responses from Gemini API', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 403,
      json: async () => ({ error: { message: 'API key not valid' } }),
    } as unknown as Response);

    const promise = generateGeminiContent('test prompt');
    await expect(promise).rejects.toThrow(GeminiError);
    await expect(promise).rejects.toThrow('Gemini API HTTP 403');

    try {
      await generateGeminiContent('test prompt');
    } catch (err) {
      expect(err).toBeInstanceOf(GeminiError);
      expect((err as GeminiError).status).toBe(403);
    }
  });

  it('handles network failure', async () => {
    global.fetch = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'));

    const promise = generateGeminiContent('test prompt');
    await expect(promise).rejects.toThrow(GeminiError);
    await expect(promise).rejects.toThrow('Gemini API network request failed');
  });

  it('handles request timeout', async () => {
    global.fetch = vi.fn().mockImplementation((_url, options) => {
      return new Promise((_, reject) => {
        if (options?.signal) {
          options.signal.addEventListener('abort', () => {
            const abortError = new Error('The operation was aborted');
            abortError.name = 'AbortError';
            reject(abortError);
          });
        }
      });
    });

    const promise = generateGeminiContent('test prompt', { timeoutMs: 50 });
    await expect(promise).rejects.toThrow(GeminiError);
    await expect(promise).rejects.toThrow('Gemini API request timed out after 50ms');

    try {
      await generateGeminiContent('test prompt', { timeoutMs: 50 });
    } catch (err) {
      expect(err).toBeInstanceOf(GeminiError);
      expect((err as GeminiError).isTimeout).toBe(true);
    }
  });

  it('handles unexpected or malformed API responses', async () => {
    // Missing candidates
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({}),
    } as unknown as Response);
    await expect(generateGeminiContent('test')).rejects.toThrow(
      'Malformed or empty response from Gemini API'
    );

    // Empty candidates array
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ candidates: [] }),
    } as unknown as Response);
    await expect(generateGeminiContent('test')).rejects.toThrow(
      'Malformed or empty response from Gemini API'
    );

    // Candidates present but parts empty
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        candidates: [{ content: { parts: [] } }],
      }),
    } as unknown as Response);
    await expect(generateGeminiContent('test')).rejects.toThrow(
      'Malformed or empty response from Gemini API'
    );

    // Parts present but text is not string
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        candidates: [{ content: { parts: [{ notText: 123 }] } }],
      }),
    } as unknown as Response);
    await expect(generateGeminiContent('test')).rejects.toThrow(
      'Malformed or empty response from Gemini API'
    );
  });
});
