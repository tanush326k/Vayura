// Consent API tests
import { describe, beforeEach, afterAll, test, expect } from 'vitest';
import { NextRequest } from 'next/server';
import { POST as registerHandler } from '@/app/api/consent/register/route';
import { POST as revokeHandler } from '@/app/api/consent/revoke/route';

describe('Consent registration API', () => {
  const originalAppOrigin = process.env.APP_ORIGIN;
  const originalConsentSecret = process.env.CONSENT_TOKEN_SECRET;

  beforeEach(() => {
    process.env.APP_ORIGIN = 'https://myapp.example';
    // 64‑character secret (≥32 bytes) – safe for tests only
    process.env.CONSENT_TOKEN_SECRET = 'a'.repeat(64);
  });

  afterAll(() => {
    process.env.APP_ORIGIN = originalAppOrigin;
    process.env.CONSENT_TOKEN_SECRET = originalConsentSecret;
  });
  const originalAppOrigin = process.env.APP_ORIGIN;

  beforeEach(() => {
    process.env.APP_ORIGIN = 'https://myapp.example';
  });

  afterAll(() => {
    process.env.APP_ORIGIN = originalAppOrigin;
  });

  function makeRequest(origin?: string): NextRequest {
    const headers = new Headers();
    if (origin) headers.set('origin', origin);
    // minimal mock of NextRequest
    // @ts-ignore
    return { headers } as unknown as NextRequest;
  }

  test('Registration rejects missing Origin', async () => {
    const req = makeRequest();
    const res = await registerHandler(req);
    expect(res.status).toBe(403);
  });

  test('Registration rejects mismatched Origin', async () => {
    const req = makeRequest('https://evil.com');
    const res = await registerHandler(req);
    expect(res.status).toBe(403);
  });

  test('Registration rejects missing APP_ORIGIN', async () => {
    delete process.env.APP_ORIGIN;
    const req = makeRequest('https://myapp.example');
    const res = await registerHandler(req);
    expect(res.status).toBe(500);
  });

  test('Valid registration sets HttpOnly SameSite=Strict cookie', async () => {
    const req = makeRequest('https://myapp.example');
    const res = await registerHandler(req);
    expect(res.status).toBe(200);
    const setCookie = res.headers.get('set-cookie');
    expect(setCookie).toContain('HttpOnly');
    expect(setCookie?.toLowerCase()).toContain('samesite=strict');
  });
});

describe('Consent revocation API', () => {
  const originalAppOrigin = process.env.APP_ORIGIN;

  beforeEach(() => {
    process.env.APP_ORIGIN = 'https://myapp.example';
  });

  afterAll(() => {
    process.env.APP_ORIGIN = originalAppOrigin;
  });

  function makeRequest(origin?: string): NextRequest {
    const headers = new Headers();
    if (origin) headers.set('origin', origin);
    // @ts-ignore
    return { headers } as unknown as NextRequest;
  }

  test('Revocation rejects invalid origins', async () => {
    const req = makeRequest('https://evil.com');
    const res = await revokeHandler(req);
    expect(res.status).toBe(403);
  });

  test('Valid revocation clears the cookie', async () => {
    const req = makeRequest('https://myapp.example');
    const res = await revokeHandler(req);
    expect(res.status).toBe(200);
    const setCookie = res.headers.get('set-cookie');
    expect(setCookie).toContain('Max-Age=0');
  });

  test('Revocation works even without a valid token', async () => {
    const req = makeRequest('https://myapp.example');
    const res = await revokeHandler(req);
    expect(res.status).toBe(200);
  });
});
