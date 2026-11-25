// Consent token tests
import { describe, beforeAll, afterAll, test, expect } from 'vitest';
import { createSignedConsentToken, verifySignedConsentToken, COOKIE_MAX_AGE } from '@/lib/consent/token';

// Helper to create a token with custom payload
function createTokenWithPayload(payload: object, secret: string) {
  const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = require('crypto')
    .createHmac('sha256', secret)
    .update(payloadB64)
    .digest('base64url');
  return `${payloadB64}.${signature}`;
}

describe('Consent token verification', () => {
  const originalSecret = process.env.CONSENT_TOKEN_SECRET;
  const validSecret = 'a'.repeat(32);

  beforeAll(() => {
    process.env.CONSENT_TOKEN_SECRET = validSecret;
  });

  afterAll(() => {
    process.env.CONSENT_TOKEN_SECRET = originalSecret;
  });

  test('Valid signed token is accepted', () => {
    const token = createSignedConsentToken();
    expect(verifySignedConsentToken(token)).toBe(true);
  });

  test('Expired token is rejected', () => {
    const past = Math.floor(Date.now() / 1000) - 10; // 10 seconds ago
    const token = createTokenWithPayload({ exp: past }, validSecret);
    expect(verifySignedConsentToken(token)).toBe(false);
  });

  test('Modified payload is rejected', () => {
    const token = createSignedConsentToken();
    const [payloadB64, sig] = token.split('.');
    const payloadObj = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    const tampered = { ...payloadObj, extra: true };
    const tamperedB64 = Buffer.from(JSON.stringify(tampered), 'utf8').toString('base64url');
    const tamperedToken = `${tamperedB64}.${sig}`;
    expect(verifySignedConsentToken(tamperedToken)).toBe(false);
  });

  test('Modified signature is rejected', () => {
    const token = createSignedConsentToken();
    const [payloadB64, sig] = token.split('.');
    const badSig = sig.replace(/.$/, 'A'); // change last char
    const badToken = `${payloadB64}.${badSig}`;
    expect(verifySignedConsentToken(badToken)).toBe(false);
  });

  test('Malformed and extra-segment tokens are rejected', () => {
    expect(verifySignedConsentToken('not-a-token')).toBe(false);
    expect(verifySignedConsentToken('a.b.c')).toBe(false);
  });

  test('Missing or insufficient secret fails closed', () => {
    delete process.env.CONSENT_TOKEN_SECRET;
    expect(() => createSignedConsentToken()).toThrow();
    process.env.CONSENT_TOKEN_SECRET = 'short';
    expect(() => createSignedConsentToken()).toThrow();
    // Restore valid secret for verification test
    process.env.CONSENT_TOKEN_SECRET = validSecret;
    const token = createSignedConsentToken();
    delete process.env.CONSENT_TOKEN_SECRET;
    expect(verifySignedConsentToken(token)).toBe(false);
  });
});
