// Server‑side consent cookie utilities.
// This module provides helpers for setting, clearing, and verifying the consent
// cookie that holds a signed short‑lived token (see token.ts). The token is
// self‑contained and only carries an expiration timestamp, so a copied token
// remains valid until it expires – there is no server‑side revocation store.

import { NextRequest, NextResponse } from "next/server";
import {
  COOKIE_NAME,
  COOKIE_MAX_AGE,
  createSignedConsentToken,
  verifySignedConsentToken,
} from "./token";

/** Set a consent cookie on the response.
 *  The cookie contains a newly created signed token and uses secure attributes.
 */
export function setConsentCookie(response: NextResponse): void {
  const token = createSignedConsentToken();
  const isProd = process.env.NODE_ENV === "production";
  response.cookies.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: isProd,
    sameSite: "strict",
    path: "/",
    maxAge: COOKIE_MAX_AGE,
  });
}

/** Clear the consent cookie.
 *  Uses the same attributes as setConsentCookie but with maxAge 0.
 */
export function clearConsentCookie(response: NextResponse): void {
  const isProd = process.env.NODE_ENV === "production";
  response.cookies.set(COOKIE_NAME, "", {
    httpOnly: true,
    secure: isProd,
    sameSite: "strict",
    path: "/",
    maxAge: 0,
  });
}

/** Retrieve the raw token string from the request cookies. */
export function getConsentToken(request: NextRequest): string | undefined {
  return request.cookies.get(COOKIE_NAME)?.value;
}

/** Validate the consent token from the request.
 *  Returns true only if a token exists and verifies correctly.
 */
export function hasValidConsent(request: NextRequest): boolean {
  const token = getConsentToken(request);
  if (!token) return false;
  return verifySignedConsentToken(token);
}
