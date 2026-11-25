// Consent token utilities – signed, short‑lived HMAC tokens.
// NOTE: Because the token is self‑contained and only signed, a copied
// token will remain valid until its expiry (no server‑side revocation store).

import crypto from "crypto";

export const COOKIE_NAME = "vayura_consent";
// 30 days expressed in seconds
export const COOKIE_MAX_AGE = 30 * 24 * 60 * 60; // 2592000 seconds

/**
 * Create a signed consent token. The token consists of a Base64URL‑encoded JSON
 * payload containing an `exp` (unix epoch seconds) field, followed by a dot, and
 * a Base64URL‑encoded HMAC‑SHA256 signature using the server‑only secret.
 *
 * Throws if the environment secret is missing or shorter than 32 bytes.
 */
export function createSignedConsentToken(): string {
  const secret = process.env.CONSENT_TOKEN_SECRET;
  if (!secret || Buffer.byteLength(secret, "utf8") < 32) {
    // Fail closed – do not expose secret details.
    throw new Error("Consent token secret is missing or too short");
  }

  const exp = Math.floor(Date.now() / 1000) + COOKIE_MAX_AGE;
  const payload = JSON.stringify({ exp });
  const payloadB64 = Buffer.from(payload, "utf8").toString("base64url");
  const signature = crypto
    .createHmac("sha256", secret)
    .update(payloadB64)
    .digest("base64url");

  return `${payloadB64}.${signature}`;
}

/**
 * Verify a signed consent token.
 * Returns `true` only if:
 *   • The token has exactly two Base64URL segments.
 *   • The secret exists and is at least 32 bytes.
 *   • The signature matches (constant‑time comparison).
 *   • The payload parses as JSON with a single numeric `exp` field.
 *   • The `exp` is in the future.
 */
export function verifySignedConsentToken(token: string): boolean {
  if (typeof token !== "string") return false;
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [payloadB64, sigB64] = parts;

  const secret = process.env.CONSENT_TOKEN_SECRET;
  if (!secret || Buffer.byteLength(secret, "utf8") < 32) return false;

  // Compute expected signature
  let expectedSigB64: string;
  try {
    expectedSigB64 = crypto
      .createHmac("sha256", secret)
      .update(payloadB64)
      .digest("base64url");
  } catch {
    return false;
  }

  // Constant‑time comparison
  const sigBuf = Buffer.from(sigB64, "base64url");
  const expectedBuf = Buffer.from(expectedSigB64, "base64url");
  if (sigBuf.length !== expectedBuf.length) return false;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return false;

  // Decode and validate payload
  let payloadObj: unknown;
  try {
    const payloadJson = Buffer.from(payloadB64, "base64url").toString("utf8");
    payloadObj = JSON.parse(payloadJson);
  } catch {
    return false;
  }

  if (
    typeof payloadObj !== "object" ||
    payloadObj === null ||
    Array.isArray(payloadObj)
  ) {
    return false;
  }

  const obj = payloadObj as Record<string, unknown>;
  const keys = Object.keys(obj);
  if (keys.length !== 1 || keys[0] !== "exp") return false;

  const exp = obj["exp"];
  if (typeof exp !== "number" || !Number.isFinite(exp)) return false;
  const now = Math.floor(Date.now() / 1000);
  if (exp <= now) return false; // expired

  return true;
}
