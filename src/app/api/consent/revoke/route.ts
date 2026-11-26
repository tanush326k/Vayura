// API route to revoke user consent on the server.
// Validates the request Origin against APP_ORIGIN and clears the consent
// cookie using the server-side helper. No request body is processed.

import { NextRequest, NextResponse } from "next/server";
import { clearConsentCookie } from "@/lib/consent/server";

/** POST /api/consent/revoke
 *  Returns { ok: true } after clearing the consent cookie.
 */
export async function POST(request: NextRequest): Promise<NextResponse> {
  const rawOrigin = process.env.APP_ORIGIN || process.env.RENDER_EXTERNAL_URL;
  if (!rawOrigin) {
    // Misconfiguration – fail closed.
    return NextResponse.json({ error: "Server misconfiguration" }, { status: 500 });
  }

  const allowedOrigins = rawOrigin
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean);
  const requestOrigin = request.headers.get("origin");
  if (!requestOrigin || !allowedOrigins.includes(requestOrigin)) {
    return NextResponse.json({ error: "Origin not allowed" }, { status: 403 });
  }

  try {
    const response = NextResponse.json({ ok: true });
    clearConsentCookie(response);
    return response;
  } catch (e) {
    return NextResponse.json({ error: "Failed to revoke consent" }, { status: 500 });
  }
}
