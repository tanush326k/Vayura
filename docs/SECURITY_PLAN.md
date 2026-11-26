# VAYURA — Security Plan

> **Project:** VAYURA — Everyday Air Intelligence
> **Maintainer:** VAYURA Core Team
> **Last Updated:** 2024-11-23
>
> **Current Implementation Note:** In the shipped application, user household profiles stay local in browser IndexedDB (`localStorage` fallback), consent gating uses stateless HMAC-SHA256 signed `HttpOnly` `SameSite=Strict` cookies (`vayura_consent`), and server telemetry/AI protection uses Zod validation, origin verification (`APP_ORIGIN` / `RENDER_EXTERNAL_URL`), in-memory caching, and sliding-window IP rate limiting—without external Supabase or Upstash Redis dependencies. The historical Milestone 0 threat-model plan is preserved below.

## Overview

This security plan documents the threat model, mitigation strategies, and operational security controls for the VAYURA platform. The architecture has been audited and reconciled (see `ARCHITECTURE_AUDIT.md`). The key security decisions are summarised below.

## Authentication & Authorization

- **Native Supabase Auth** (`@supabase/ssr`) is the *sole* authentication mechanism for the MVP. All user sessions are created via Supabase and the JWT token is automatically injected into server‑side requests, enabling seamless use of PostgreSQL Row‑Level Security (RLS) policies that rely on `auth.uid()`.
- **NextAuth.js** and any other custom auth adapters have been **superseded** and must no longer be referenced in documentation or code.
- **RLS Policies**: Every user‑owned table (e.g., `profiles`, `households`, `saved_locations`, `alerts`) includes an RLS policy that restricts access to rows where `auth.uid() = user_id`. The policies are defined in the database schema and enforced automatically by Supabase.

## Rate Limiting & Caching

- **Upstash Redis** is **optional**. The platform must function correctly without it (e.g., local in‑memory cache for a single serverless instance). When enabled, Redis is used only for *distributed* rate‑limiting counters and advisory caching. An environment variable `ENABLE_REDIS` toggles its usage.
- **In‑memory caching** (e.g., `Map` or LRU cache) is permitted for per‑instance request optimisation but must *not* be relied upon for global state consistency across Vercel serverless functions.

## Secrets Management

- All provider API keys (`OPENWEATHERMAP_API_KEY`, `AQICN_API_KEY`, `GOOGLE_GEMINI_API_KEY`) and the Supabase service key are stored **server‑side only** (e.g., `.env` files, Vercel environment variables). **Never** prefix these with `NEXT_PUBLIC_`.
- Secrets are scanned on commit using a `gitleaks` pre‑commit hook (configured in `.husky/pre-commit`).

## Data Handling & Privacy

- **Household and health‑profile data** are stored exclusively in Supabase. No personal health data is persisted locally on the client.
- **User‑provided text** (e.g., custom location names) is treated as *untrusted* and is sanitized before any storage or display.
- Sensitive logs (raw health profiles, API keys) are never written to stdout or persisted logs.

## Threat Model Summary (STRIDE)

| Threat | Mitigation |
|---|---|
| **Spoofing** | Supabase Auth JWT verification, HTTPS‑only transport. |
| **Tampering** | RLS policies, immutable database schema migrations, server‑side validation via Zod. |
| **Repudiation** | Audit logs in Supabase (`auth.audit_log`) with immutable timestamps. |
| **Information Disclosure** | Server‑side secret handling, no client‑side exposure of keys, response sanitisation. |
| **Denial of Service** | Optional Redis rate‑limiting; fallback to per‑instance in‑memory limits. |
| **Elevation of Privilege** | Least‑privilege service roles in Supabase, no admin keys in client code. |

## Open Items

- Review of any third‑party library that may log request payloads.
- Formal privacy impact assessment for health‑profile storage (to be completed in Milestone 1).

---

*This document supersedes any prior references to NextAuth.js, Express workers, or mandatory Turborepo usage.*