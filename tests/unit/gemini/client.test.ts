import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  generateGeminiChat,
  generateGeminiContent,
  GeminiError,
  streamGeminiChat,
} from '@/lib/gemini/client';

function createSseResponse(chunks: string[], ok = true, status = 200): Response {
  const encoder = new TextEncoder();
  let idx = 0;
  const body = new ReadableStream<Uint8Array>({
    pull(controller) {
      if (idx < chunks.length) {
        controller.enqueue(encoder.encode(chunks[idx++]!));
      } else {
        controller.close();
      }
    },
  });
  return {
    ok,
    status,
    body,
  } as unknown as Response;
}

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

describe('Gemini Client (generateGeminiChat)', () => {
  const originalFetch = global.fetch;
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv };
    process.env.GEMINI_API_KEY = '  chat-secret-key  ';
    delete process.env.GEMINI_MODEL;
  });

  afterEach(() => {
    global.fetch = originalFetch;
    process.env = originalEnv;
    vi.restoreAllMocks();
  });

  it('builds chat request with systemInstruction, history, trimmed API key, and grounding sources', async () => {
    const clearSpy = vi.spyOn(globalThis, 'clearTimeout');
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        candidates: [
          {
            content: {
              parts: [{ text: '  Warm air aloft ' }, { text: 'traps surface pollution.  ' }],
            },
            groundingMetadata: {
              groundingChunks: [
                { web: { title: 'CPCB', uri: 'https://cpcb.nic.in/aqi' } },
                { web: { uri: 'https://www.who.int/health-topics/air-pollution' } },
                { web: { title: 'Duplicate CPCB', uri: 'https://cpcb.nic.in/aqi' } },
                { web: { title: 'Unsafe URI', uri: 'javascript:alert(1)' } },
                { web: { uri: 'https://a.example.com/1' } },
                { web: { uri: 'https://b.example.com/2' } },
                { web: { uri: 'https://c.example.com/3' } },
                { web: { uri: 'https://d.example.com/4' } },
              ],
            },
          },
        ],
      }),
    } as unknown as Response);
    global.fetch = fetchMock;

    const result = await generateGeminiChat(
      [
        { role: 'user', text: 'Why is winter smog worse?' },
        { role: 'model', text: 'Boundary layer drops.' },
        { role: 'user', text: 'And inversions?' },
      ],
      'Stay strictly factual.',
      { model: 'gemini-custom', useSearchGrounding: true, temperature: 0.2 }
    );

    expect(result.text).toBe('Warm air aloft traps surface pollution.');
    expect(result.model).toBe('gemini-custom');
    expect(result.groundingSources).toEqual([
      { title: 'CPCB', uri: 'https://cpcb.nic.in/aqi' },
      { title: 'www.who.int', uri: 'https://www.who.int/health-topics/air-pollution' },
      { title: 'a.example.com', uri: 'https://a.example.com/1' },
      { title: 'b.example.com', uri: 'https://b.example.com/2' },
      { title: 'c.example.com', uri: 'https://c.example.com/3' },
    ]);

    const [calledUrl, calledOptions] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(calledUrl).toBe(
      'https://generativelanguage.googleapis.com/v1beta/models/gemini-custom:generateContent?key=chat-secret-key'
    );
    expect(JSON.parse(String(calledOptions.body))).toEqual({
      systemInstruction: { parts: [{ text: 'Stay strictly factual.' }] },
      contents: [
        { role: 'user', parts: [{ text: 'Why is winter smog worse?' }] },
        { role: 'model', parts: [{ text: 'Boundary layer drops.' }] },
        { role: 'user', parts: [{ text: 'And inversions?' }] },
      ],
      generationConfig: {
        temperature: 0.2,
        maxOutputTokens: 2048,
        thinkingConfig: { thinkingBudget: 0 },
      },
      tools: [{ google_search: {} }],
    });
    expect(clearSpy).toHaveBeenCalled();
  });

  it('throws when GEMINI_API_KEY is missing or blank', async () => {
    delete process.env.GEMINI_API_KEY;
    await expect(
      generateGeminiChat([{ role: 'user', text: 'hi' }], 'sys')
    ).rejects.toThrow('Missing GEMINI_API_KEY environment variable');

    process.env.GEMINI_API_KEY = '   ';
    await expect(
      generateGeminiChat([{ role: 'user', text: 'hi' }], 'sys')
    ).rejects.toThrow('Missing GEMINI_API_KEY environment variable');
  });

  it('falls back across chat candidate models on 404/503 and stops on non-retryable status', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({ ok: false, status: 404 } as unknown as Response)
      .mockResolvedValueOnce({ ok: false, status: 503 } as unknown as Response)
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          candidates: [{ content: { parts: [{ text: 'Recovered reply' }] } }],
        }),
      } as unknown as Response);
    global.fetch = fetchMock;

    const result = await generateGeminiChat([{ role: 'user', text: 'hi' }], 'sys');
    expect(result.text).toBe('Recovered reply');
    expect(result.model).toBe('gemini-3.5-flash-lite');
    expect(fetchMock).toHaveBeenCalledTimes(3);

    const stopMock = vi
      .fn()
      .mockResolvedValueOnce({ ok: false, status: 403 } as unknown as Response);
    global.fetch = stopMock;
    await expect(
      generateGeminiChat([{ role: 'user', text: 'hi' }], 'sys')
    ).rejects.toMatchObject({ status: 403, message: 'Gemini API HTTP 403' });
    expect(stopMock).toHaveBeenCalledTimes(1);
  });

  it('retries ungrounded when search grounding hits 400/404/429 and classifies empty/timeout errors', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({ ok: false, status: 429 } as unknown as Response)
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          candidates: [{ content: { parts: [{ text: 'Ungrounded fallback' }] } }],
        }),
      } as unknown as Response);
    global.fetch = fetchMock;

    const res = await generateGeminiChat([{ role: 'user', text: 'hi' }], 'sys', {
      useSearchGrounding: true,
    });
    expect(res.text).toBe('Ungrounded fallback');
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(JSON.parse(String((fetchMock.mock.calls[0]![1] as RequestInit).body))).toHaveProperty(
      'tools'
    );
    expect(JSON.parse(String((fetchMock.mock.calls[1]![1] as RequestInit).body))).not.toHaveProperty(
      'tools'
    );

    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ candidates: [{ content: { parts: [{ text: '   ' }] } }] }),
    } as unknown as Response);
    await expect(
      generateGeminiChat([{ role: 'user', text: 'hi' }], 'sys')
    ).rejects.toThrow('Malformed or empty response from Gemini API');

    const clearSpy = vi.spyOn(globalThis, 'clearTimeout');
    global.fetch = vi.fn().mockImplementation((_url, opts) => {
      return new Promise((_, reject) => {
        opts?.signal?.addEventListener('abort', () => {
          const abortError = new Error('Aborted');
          abortError.name = 'AbortError';
          reject(abortError);
        });
      });
    });
    await expect(
      generateGeminiChat([{ role: 'user', text: 'hi' }], 'sys', { timeoutMs: 25 })
    ).rejects.toMatchObject({
      name: 'GeminiError',
      isTimeout: true,
      message: 'Gemini API request timed out after 25ms',
    });
    expect(clearSpy).toHaveBeenCalled();
  });
});

describe('Gemini Client (streamGeminiChat)', () => {
  const originalFetch = global.fetch;
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv };
    process.env.GEMINI_API_KEY = '  stream-secret-key  ';
    delete process.env.GEMINI_MODEL;
  });

  afterEach(() => {
    global.fetch = originalFetch;
    process.env = originalEnv;
    vi.restoreAllMocks();
  });

  it('parses SSE data frames across split chunks, emits deltas, ignores malformed lines, and deduplicates sources', async () => {
    const clearSpy = vi.spyOn(globalThis, 'clearTimeout');
    const sseChunks = [
      'event: message\r\ndata: {"candidates":[{"content":{"parts":[{"text":"Hello "}]}}]}\r\n\r\n' +
        'data: {not-json}\n' +
        'data: \n' +
        'data: {"candidates":[{"content":{"parts":[{"text":"world"',
      '}]},"groundingMetadata":{"groundingChunks":[{"web":{"uri":"https://one.example.org/a"}},{"web":{"title":"One Dup","uri":"https://one.example.org/a"}},{"web":{"uri":"ftp://skip.example.org"}}]}}]}\n' +
        'data: [DONE]\n',
    ];

    const fetchMock = vi.fn().mockResolvedValue(createSseResponse(sseChunks));
    global.fetch = fetchMock;

    const deltas: string[] = [];
    const result = await streamGeminiChat(
      [{ role: 'user', text: 'Explain PM2.5' }],
      'Explain clearly.',
      (delta) => deltas.push(delta),
      { model: 'gemini-stream-test' }
    );

    expect(deltas).toEqual(['Hello ', 'world']);
    expect(result).toEqual({
      text: 'Hello world',
      model: 'gemini-stream-test',
      groundingSources: [{ title: 'one.example.org', uri: 'https://one.example.org/a' }],
    });

    const [calledUrl] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(calledUrl).toBe(
      'https://generativelanguage.googleapis.com/v1beta/models/gemini-stream-test:streamGenerateContent?alt=sse&key=stream-secret-key'
    );
    expect(clearSpy).toHaveBeenCalled();
  });

  it('retries without thinkingConfig/grounding on 400 and falls back on 503', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({ ok: false, status: 400, body: null } as unknown as Response)
      .mockResolvedValueOnce(
        createSseResponse(['data: {"candidates":[{"content":{"parts":[{"text":"Stream ok"}]}}]}\n'])
      );
    global.fetch = fetchMock;

    const result = await streamGeminiChat(
      [{ role: 'user', text: 'Hi' }],
      'Sys',
      () => {},
      { model: 'gemini-test', useSearchGrounding: true }
    );
    expect(result.text).toBe('Stream ok');
    const secondBody = JSON.parse(String((fetchMock.mock.calls[1]![1] as RequestInit).body));
    expect(secondBody.generationConfig).not.toHaveProperty('thinkingConfig');
    expect(secondBody).not.toHaveProperty('tools');

    const cascadeMock = vi
      .fn()
      .mockResolvedValueOnce({ ok: false, status: 503, body: null } as unknown as Response)
      .mockResolvedValueOnce(
        createSseResponse(['data: {"candidates":[{"content":{"parts":[{"text":"Next model"}]}}]}\n'])
      );
    global.fetch = cascadeMock;
    const cascadeRes = await streamGeminiChat([{ role: 'user', text: 'Hi' }], 'Sys', () => {});
    expect(cascadeRes.model).toBe('gemini-flash-lite-latest');
  });

  it('throws on empty streams, network failures, and timeouts while clearing timer', async () => {
    global.fetch = vi
      .fn()
      .mockResolvedValue(createSseResponse(['data: [DONE]\n']));
    await expect(
      streamGeminiChat([{ role: 'user', text: 'Hi' }], 'Sys', () => {})
    ).rejects.toThrow('Malformed or empty response from Gemini API');

    global.fetch = vi.fn().mockRejectedValue(new TypeError('Socket reset'));
    await expect(
      streamGeminiChat([{ role: 'user', text: 'Hi' }], 'Sys', () => {})
    ).rejects.toMatchObject({
      name: 'GeminiError',
      message: 'Gemini API network request failed',
    });

    const clearSpy = vi.spyOn(globalThis, 'clearTimeout');
    global.fetch = vi.fn().mockImplementation((_url, opts) => {
      return new Promise((_, reject) => {
        opts?.signal?.addEventListener('abort', () => {
          const abortError = new Error('Aborted');
          abortError.name = 'AbortError';
          reject(abortError);
        });
      });
    });
    await expect(
      streamGeminiChat([{ role: 'user', text: 'Hi' }], 'Sys', () => {}, { timeoutMs: 25 })
    ).rejects.toMatchObject({
      name: 'GeminiError',
      isTimeout: true,
      message: 'Gemini API request timed out after 25ms',
    });
    expect(clearSpy).toHaveBeenCalled();
  });
});
