// API route to register user consent on the server.
// This handler validates that the request originates from the trusted
// application origin (APP_ORIGIN) and, on success, sets a signed HttpOnly
// consent cookie using the utilities defined in src/lib/consent/server.ts.
// No request body is inspected – consent is derived solely from the
// presence of this request after the user has granted consent in the UI.

import { NextRequest, NextResponse } from "next/server";
import { setConsentCookie } from "@/lib/consent/server";

/** POST /api/consent/register
 *  Returns { ok: true } after setting a secure consent cookie.
 */
export async function POST(request: NextRequest): Promise<NextResponse> {
  // Verify that the server is configured with a trusted origin.
  const trustedOrigin = process.env.APP_ORIGIN;
  if (!trustedOrigin) {
    // Misconfiguration – fail closed.
    return NextResponse.json({ error: "Server misconfiguration" }, { status: 500 });
  }

  const requestOrigin = request.headers.get("origin");
  if (!requestOrigin || requestOrigin !== trustedOrigin) {
    // Origin missing or does not match the trusted value.
    return NextResponse.json({ error: "Origin not allowed" }, { status: 403 });
  }

  // Create a response and set the consent cookie.
  try {
    const response = NextResponse.json({ ok: true });
    setConsentCookie(response);
    return response;
  } catch (e) {
    // Any error (e.g., missing secret) should be treated as a server error.
    return NextResponse.json({ error: "Failed to register consent" }, { status: 500 });
  }
}
