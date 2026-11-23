# VAYURA — Comprehensive Architecture & Product Consistency Audit

> **Document:** `docs/ARCHITECTURE_AUDIT.md`  
> **Status:** Completed & Consolidated  
> **Auditor:** Principal Product Architect, Senior Full-Stack Engineer, Environmental Data Specialist & GenAI Architect  
> **Date:** 2024-11-23  
> **Target:** Challenge 6 — GenAI-Powered Assistant for Winter Smog & Urban Air Pollution  
> **Scope:** Cross-document verification across all nine blueprint documents (`PRODUCT_REQUIREMENTS.md`, `PRODUCT_STRATEGY.md`, `SYSTEM_ARCHITECTURE.md`, `GENAI_DESIGN.md`, `DATA_SOURCE_STRATEGY.md`, `SECURITY_PLAN.md`, `TESTING_STRATEGY.md`, `IMPLEMENTATION_ROADMAP.md`, `DECISIONS.md`).

---

## Executive Summary

A rigorous, independent cross-document audit was performed across all 9 blueprint documents of the VAYURA project. The initial 5 documents established foundational product requirements, market strategy, system topology, GenAI workflows, and environmental data integrations. The final 4 documents (`SECURITY_PLAN.md`, `TESTING_STRATEGY.md`, `IMPLEMENTATION_ROADMAP.md`, and `DECISIONS.md`) detailed security threat modeling, test matrices, the 35-day execution plan, and 17 Architectural Decision Records (ADRs).

The audit identified **15 major findings**, including **2 CRITICAL architectural flaws**, **5 HIGH-severity risks**, **6 MEDIUM-severity discrepancies**, and **2 LOW-severity formatting/naming misalignments**.

### Most Critical Findings Summary:
1. **NextAuth.js vs. Supabase RLS `auth.uid()` Incompatibility (CRITICAL - SEC-01):** The security plan mandates Supabase Row-Level Security (RLS) policies relying on `auth.uid() = user_id`, while the auth architecture chooses NextAuth.js (Auth.js v5) with JWT session cookies. NextAuth JWTs are not signed by Supabase's JWT secret; without explicit token translation, `auth.uid()` evaluates to `NULL` in PostgreSQL, causing all RLS policies to fail or block valid user requests.
2. **Dual-Deployment & Express Worker Over-Engineering (CRITICAL - ARCH-01):** Mandating a separate always-on Express microservice (`apps/worker` / `apps/api`) deployed on Railway/Render for background cron tasks introduces immense operational, deployment coordination, and infrastructure complexity for a 21-day MVP. Vercel Cron or GitHub Actions calling Next.js Route Handlers with secret-bearer tokens eliminates this service entirely.
3. **AQICN/WAQI Reverse-EPA AQI Distortion (HIGH - DATA-01):** Reverse-calculating pollutant concentrations from integer EPA sub-indices introduces rounding errors that violate the core product principle: *"All environmental calculations must be traceable; never fabricate live environmental readings."*
4. **OpenWeatherMap CO Unit Mismatch (HIGH - DATA-02):** OWM reports CO in $\mu\text{g/m}^3$, whereas Indian CPCB breakpoints are defined in $\text{mg/m}^3$. A failure to divide OWM CO by 1,000 results in calculated AQI spiking to 500+ (Severe) under normal ambient conditions.
5. **Database Table Naming & Migration Divergence (MEDIUM - DB-01):** Discrepancies exist between `DECISIONS.md` (`users`, `user_locations`), `SECURITY_PLAN.md` (`user_profiles`, `households`), and `IMPLEMENTATION_ROADMAP.md` (`profiles`).

---

## Consolidated Audit Findings Table

| Finding ID | Document & Section | Category | Severity | Problem Description | Recommended Correction | Human Approval Required? |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **SEC-01** | `SECURITY_PLAN.md` §2.1, 4.2; `DECISIONS.md` ADR-009 | Auth / RLS | **CRITICAL** | NextAuth.js JWT session does not set PostgreSQL `auth.uid()` in Supabase RLS. Queries will fail or return empty datasets. | Switch to native Supabase Auth (simpler, zero-config RLS) OR configure NextAuth to sign JWT with Supabase secret and inject into client. Native Supabase Auth is recommended for MVP. | **Yes** |
| **ARCH-01** | `SYSTEM_ARCHITECTURE.md` §3; `IMPLEMENTATION_ROADMAP.md` Day 1, 14; `DECISIONS.md` ADR-015 | Architecture / Deployment | **CRITICAL** | Separate Express.js worker microservice on Railway/Render for cron jobs adds dual-platform CI/CD, cross-service auth, and multi-host monitoring overhead for a 21-day MVP. | Replace Express worker with Next.js Route Handlers (`/api/cron/*`) triggered by Vercel Cron or GitHub Actions with a secure `CRON_SECRET`. Deploy unified Next.js app on Vercel. | **Yes** |
| **DATA-01** | `DATA_SOURCE_STRATEGY.md` §3.2, 5.3 | Data Quality | **HIGH** | Reverse-calculating raw concentrations from AQICN/WAQI EPA sub-indices causes severe rounding errors and violates calculation traceability. | Prohibit reverse EPA calculations for primary CPCB AQI. Only accept direct concentrations (`iaqi.*.v`). If unavailable, label explicitly as `ESTIMATED_REVERSE_EPA`. | No |
| **DATA-02** | `DATA_SOURCE_STRATEGY.md` §3.1; `TESTING_STRATEGY.md` §4.2 | Data Engine | **HIGH** | OpenWeatherMap returns CO in $\mu\text{g/m}^3$. CPCB breakpoints require $\text{mg/m}^3$. Unconverted CO causes false "Severe" AQI (500+). | Enforce Zod transformation `z.number().transform(v => v / 1000)` in `normalizeOWM` and add mandatory boundary unit tests. | No |
| **INFRA-01** | `DECISIONS.md` ADR-005; `IMPLEMENTATION_ROADMAP.md` Day 2 | Infrastructure | **HIGH** | Hard dependency on Upstash Redis on Day 2 blocks local developer bootstrap. Next.js 14 native Data Cache can fulfill caching. | Make Redis an optional enhancement or use local in-memory fallback cache during early development; retain Upstash strictly for distributed rate limiting. | No |
| **LEGAL-01** | `DATA_SOURCE_STRATEGY.md` §3.4; `DECISIONS.md` Human Item 7 | Legal / Compliance | **HIGH** | Proposal to scrape CPCB / SAFAR web portals is fragile, triggers IP blocks, and risks terms-of-service/legal violations. | Formally ban web scraping of government portals from MVP. Rely exclusively on official Open Data APIs (data.gov.in), OpenWeatherMap, Open-Meteo, and WAQI. | **Yes** |
| **AI-01** | `GENAI_DESIGN.md` §2, 5; `DECISIONS.md` ADR-006 | GenAI Architecture | **HIGH** | Gemini 2.0 Flash free-tier rate limit (15 RPM) will be exceeded during concurrent user access without aggressive server-side caching. | Implement deterministic cache key `advisory:${aqiCategory}:${healthProfileTier}:${dominantPollutant}` with 60-min TTL. 90%+ advisory requests will hit cache. | No |
| **ARCH-02** | `DECISIONS.md` ADR-003; `IMPLEMENTATION_ROADMAP.md` Day 1 | Architecture | **MEDIUM** | Turborepo multi-package monorepo (`apps/web`, `apps/worker`, `packages/*`) adds workspace hoisting and build config overhead for a solo/small team. | If Express worker is removed, consolidate into a single Next.js project with modular directories (`src/lib/aqi`, `src/types`), or keep Turborepo strictly minimal (1 app + 1 calc package). | **Yes** |
| **MATH-01** | `PRODUCT_REQUIREMENTS.md` §F1; `DECISIONS.md` ADR-012 | Domain Logic | **MEDIUM** | CPCB AQI specifies 8 pollutants, but real-world APIs only provide 5-6 (NH₃ rare, Pb non-existent). Missing CPCB minimum criteria handling. | Codify official CPCB rule: calculation requires $\ge 3$ pollutants with at least one PM (PM2.5 or PM10). If unsatisfied, flag as `INSUFFICIENT_DATA`. | No |
| **DB-01** | `SECURITY_PLAN.md` §4.2; `DECISIONS.md` ADR-004; `IMPLEMENTATION_ROADMAP.md` Day 2 | Database Schema | **MEDIUM** | Inconsistent table names across docs (`user_profiles` vs `users` vs `profiles`; `saved_locations` vs `user_locations`). | Standardize on canonical schema: `profiles`, `households`, `household_members`, `saved_locations`, `aqi_readings`, `advisories`, `alerts`. | No |
| **TEST-01** | `TESTING_STRATEGY.md` §1.1, 6; `IMPLEMENTATION_ROADMAP.md` Day 19-21 | Testing Scope | **MEDIUM** | Target of 500+ tests (400 unit, 80 integration, 20 E2E across 5 browsers) is unrealistic for a 21-day MVP. | Prioritize 100% branch coverage on `aqi-engine` + Zod boundary validation (Tier 1). Defer multi-browser Playwright matrix and Lighthouse CI to Post-MVP (Tier 2). | No |
| **DATA-03** | `PRODUCT_REQUIREMENTS.md` §F1, F2; `SYSTEM_ARCHITECTURE.md` §4 | UI / Data Integrity | **MEDIUM** | Requirement to distinguish observed, forecast, and estimated data lacks consistent enum enforcement across all API contracts. | Enforce `dataType: 'OBSERVED' \| 'FORECAST' \| 'ESTIMATED' \| 'AI_GENERATED'` as a required non-nullable field in all data contracts and display corresponding UI badges. | No |
| **COMP-01** | `DECISIONS.md` ADR-010; `IMPLEMENTATION_ROADMAP.md` Day 25 | Frontend / SSR | **MEDIUM** | `leaflet.js` / `react-leaflet` attempts to access browser `window` during Next.js SSR, causing build/render crashes. | Document mandatory dynamic import wrapper: `const Map = dynamic(() => import('@/components/map'), { ssr: false })`. | No |
| **SEC-02** | `SECURITY_PLAN.md` §6.1; `GENAI_DESIGN.md` §6 | Security / GenAI | **LOW** | System prompt in `GENAI_DESIGN.md` lacks explicit injection boundary markers between untrusted user inputs and instructions. | Wrap user profile and location context in XML tags (`<user_context>...</user_context>`) with strict instruction not to execute text inside tags. | No |
| **NAM-01** | `SYSTEM_ARCHITECTURE.md` §3; `IMPLEMENTATION_ROADMAP.md` Day 1; `DECISIONS.md` ADR-003 | Nomenclature | **LOW** | Worker microservice is inconsistently named `apps/api`, `apps/worker`, and `express-worker`. | Standardize naming (or obsolete if single Next.js app recommendation is accepted). | No |

---

## Detailed Audit by Dimension (15 Dimensions)

### 1. Technology Consistency Across All Nine Documents
- **Frontend Framework:** Consistent consensus across `PRODUCT_REQUIREMENTS.md`, `SYSTEM_ARCHITECTURE.md`, `IMPLEMENTATION_ROADMAP.md`, and `DECISIONS.md` (ADR-001) for Next.js 14+ with App Router, TypeScript (strict mode), and Tailwind CSS with shadcn/ui.
- **Language & Runtime:** TypeScript is strictly enforced across the stack. Node.js runtime $\ge 20.x$.
- **Discrepancies Found:**
  - Microservice naming alternates between `apps/api` (ADR-003) and `apps/worker` (Roadmap Day 1).
  - Database table references vary between `user_profiles` and `profiles`.

### 2. Frontend/Backend Architecture Compatibility (Next.js vs. Express Worker)
- **Problem:** `SYSTEM_ARCHITECTURE.md` and `DECISIONS.md` (ADR-015) prescribe a dual runtime: Next.js on Vercel and an Express.js background worker on Railway/Render.
- **Audit Assessment:** The Express worker is only tasked with three cron tasks: (1) fetching hourly AQI data, (2) evaluating alert conditions, and (3) nightly cleanup. Maintaining a separate long-running container service creates dual deployment pipelines, requires internal service-to-service authentication (HMAC/Bearer), doubles monitoring requirements, and adds cost.
- **Resolution:** Next.js Route Handlers (`app/api/cron/aqi/route.ts` and `app/api/cron/alerts/route.ts`) triggered by Vercel Cron or GitHub Actions (with `CRON_SECRET` authorization) can execute all background tasks serverlessly. This collapses the architecture into a single deployable repository.

### 3. Authentication & Authorization Design
- **Problem (CRITICAL):** `SECURITY_PLAN.md` specifies Supabase Row Level Security (RLS) policies relying on `auth.uid() = user_id`. Concurrently, `SECURITY_PLAN.md` §2.1 and `DECISIONS.md` ADR-009 specify NextAuth.js (Auth.js v5) with `@auth/supabase-adapter` in `jwt` session mode.
- **Technical Breakdown:** NextAuth.js signs its session JWT with `NEXTAUTH_SECRET`. When making SQL queries to Supabase via `@supabase/supabase-js`, PostgreSQL's `auth.uid()` function evaluates the JWT passed in the `Authorization: Bearer <token>` header. Because NextAuth JWTs are not signed by Supabase's internal JWT secret and do not carry the Supabase `authenticated` role claim, Supabase RLS treats all requests as anonymous, and `auth.uid()` evaluates to `NULL`.
- **Resolution:**
  - *Option A (Recommended for MVP):* Use **native Supabase Auth** directly via `@supabase/ssr`. This provides out-of-the-box Google OAuth, magic links, automatic session cookie management, and seamless native integration with `auth.uid()` in RLS policies without any adapter boilerplate.
  - *Option B:* If retaining NextAuth.js, generate Supabase-compatible JWTs in the NextAuth `jwt` callback signed with `SUPABASE_JWT_SECRET` and pass this token to the Supabase client.

### 4. Gemini SDK & Model Availability Assumptions
- **SDK Verification:** Documents correctly standardize on `@google/genai` (the new unified Google GenAI SDK) rather than the legacy `@google/generative-ai` package.
- **Model Selection:** `gemini-2.0-flash` is selected. It supports JSON structured outputs (`responseSchema`), sub-second generation, and large context windows.
- **Rate-Limiting Reality:** Gemini 2.0 Flash has a free tier quota of 15 Requests Per Minute (RPM). Without server-side caching, a burst of 20 users checking their dashboard will trigger `429 RESOURCE_EXHAUSTED`.
- **Resolution:** Server-side caching of generated advisories is mandatory. Advisories must be keyed by `(aqiCategory, prominentPollutant, vulnerabilityTier)`. This guarantees $< 5$ unique advisory generations per city per hour.

### 5. Environmental API Availability, Limitations & Licensing
- **OpenWeatherMap (Air Pollution API):** Free tier provides 60 calls/minute, 1,000,000 calls/month (with One Call 3.0 subscription). Returns raw pollutant concentrations in $\mu\text{g/m}^3$. Highly reliable for lat/lon lookups.
- **AQICN / WAQI API:** Provides direct station feeds for Indian cities. However, the `aqi` field returned is based on the US EPA standard! Raw pollutant concentrations (`iaqi.pm25.v`) must be extracted directly. Reverse-calculating concentrations from EPA sub-indices introduces rounding errors and is prohibited.
- **Open-Meteo Air Quality API:** Completely free for non-commercial use, no API key required. Provides forecast and modeled CAMS data. Ideal tertiary fallback and forecast provider.
- **Government Portals (CPCB CCR / SAFAR):** Web scraping is legally dubious and technically fragile. Official data must come via `data.gov.in` APIs or indirect aggregators (AQICN).

### 6. Indian CPCB AQI Methodology
- **Breakpoint Standards:** Indian CPCB National Air Quality Index breakpoints differ fundamentally from US EPA standards:
  - PM2.5 Good: 0–30 $\mu\text{g/m}^3$ (CPCB) vs 0–9.0 $\mu\text{g/m}^3$ (EPA).
  - PM2.5 Severe: $> 250\ \mu\text{g/m}^3$ (CPCB) vs $> 225.5\ \mu\text{g/m}^3$ (EPA).
- **Sub-index Formula:** Linear interpolation:
  $$I = \left[\frac{I_{\text{hi}} - I_{\text{lo}}}{BP_{\text{hi}} - BP_{\text{lo}}} \times (C_p - BP_{\text{lo}})\right] + I_{\text{lo}}$$
- **Pollutant Count:** CPCB defines 8 pollutants (PM2.5, PM10, NO₂, SO₂, CO, O₃, NH₃, Pb).
- **Minimum Criteria Rule:** An official CPCB AQI requires at least 3 pollutants to be monitored, of which one MUST be either PM2.5 or PM10. If $< 3$ pollutants are present, the system must return `INSUFFICIENT_DATA_FOR_OFFICIAL_AQI`.
- **Unit Conversions:** CO is measured in $\text{mg/m}^3$ for CPCB breakpoints. All incoming $\mu\text{g/m}^3$ CO values must be divided by 1,000.

### 7. Separation of Observations, Forecasts, and Estimates
- **Product Requirement:** Users must never be misled about whether an air quality reading is a real-time ground observation, an atmospheric model forecast, or an estimate.
- **Implementation Audit:** Every data payload must enforce the following metadata:
  ```typescript
  export type EnvironmentalDataType = 'OBSERVED' | 'FORECAST' | 'ESTIMATED' | 'AI_GENERATED';
  ```
- **UI Contract:** 
  - `OBSERVED`: Green station badge with station name and observation timestamp.
  - `FORECAST`: Blue badge indicating Open-Meteo / CAMS numerical model run.
  - `ESTIMATED`: Amber badge for interpolated or reverse-mapped readings.
  - `AI_GENERATED`: Purple badge strictly for GenAI-synthesized textual advisories.

### 8. AI Grounding & Structured Output Validation
- **Data Sandwich Architecture:** The Gemini integration follows the Data Sandwich pattern:
  1. *Bread Layer 1:* Validated environmental observations and user vulnerability profile injected into system prompt.
  2. *Meat Layer:* Gemini 2.0 Flash generates natural-language synthesis constrained by `responseSchema`.
  3. *Bread Layer 2:* Server-side Zod validation verifies that no numerical AQI values deviate from the input observations.
- **Hallucination Prevention:** Gemini is strictly forbidden from generating or adjusting AQI numbers. All numbers displayed in the UI originate from the deterministic calculation engine.

### 9. API Key Management & Security
- **Strict Server-Side Boundary:** No environmental API keys (`OPENWEATHERMAP_API_KEY`, `AQICN_API_KEY`) or AI keys (`GOOGLE_GEMINI_API_KEY`) may be prefixed with `NEXT_PUBLIC_`.
- **Public Keys:** Only `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are client-facing, protected by PostgreSQL Row Level Security.
- **Secret Scanning:** Pre-commit hooks (`gitleaks` or `husky`) must scan for high-entropy tokens.

### 10. Caching, Rate Limiting & Efficiency
- **Caching Tiers:**
  - *Tier 1 (Edge/Fetch):* Next.js `unstable_cache` / `fetch({ next: { revalidate: 900 } })` provides 15-minute revalidation.
  - *Tier 2 (Distributed):* Upstash Redis provides shared rate-limiting counters (`@upstash/ratelimit`) and advisory caching across serverless instances.
- **Graceful Fallback:** If Upstash Redis is unreachable, rate-limiting must degrade to an in-memory sliding window or allow requests through while logging errors, avoiding hard downtime.

### 11. Database Schema & Data Ownership
- **Canonical Schema Standardization:**
  - `public.profiles` (id, email, full_name, created_at)
  - `public.households` (id, user_id, name, dwelling_type, has_air_purifier, created_at)
  - `public.household_members` (id, household_id, name, age_group, vulnerability_tags, activity_level)
  - `public.saved_locations` (id, user_id, label, latitude, longitude, is_primary)
  - `public.aqi_readings` (id, station_id, lat, lon, aqi, category, dominant_pollutant, raw_concentrations, source, data_type, recorded_at)
  - `public.advisories` (id, aqi_category, dominant_pollutant, vulnerability_tier, advisory_json, cached_until)
  - `public.alerts` (id, user_id, location_id, threshold_aqi, is_active, last_triggered_at)

### 12. Testing & Deployment Strategy
- **Pragmatic Testing Tiering:**
  - *Phase 1 (MVP Days 1–21):* Focus on 100% test coverage for `calculateCPCBSubIndex`, `calculateOverallAQI`, and `normalizePollutantData`. Unit and integration tests with MSW mock fixtures.
  - *Phase 2 (Post-MVP Days 22–35):* Playwright E2E suites across desktop/mobile viewports, automated axe-core accessibility scans, and Lighthouse CI performance audits.
- **Deployment Simplicity:** Vercel for single-command Git-integrated deployment with automatic preview URLs per branch.

### 13. MVP Scope & Unnecessary Complexity
- **Excluded from MVP (Days 1–21):**
  - Community crowdsourced report verification maps (F7).
  - School/workplace broadcast alert network (F8).
  - Complex vehicle fleet impact calculation models (F9).
  - Multi-agent swarm orchestration.
- **Core MVP Scope:**
  - Real-time CPCB AQI dashboard with GPS/city search (F1).
  - 24-hour pollutant breakdown and 48-hour forecast (F2).
  - Personalized GenAI health advisories via Gemini 2.0 Flash (F3).
  - Multi-member household protection profile (F4).
  - Daily outdoor activity and window ventilation planner (F5).

### 14. Feature Dependencies & Implementation Order
- **Dependency Flow:**
  1. Base Monorepo & Types $\to$
  2. Deterministic AQI Engine $\to$
  3. External API Normalizers $\to$
  4. Core Dashboard UI $\to$
  5. Supabase Auth & Profile DB $\to$
  6. Gemini 2.0 Flash Advisory Integration $\to$
  7. Activity & Ventilation Planner $\to$
  8. Deployment & Smoke Testing.
- **Roadmap Realism:** The 21-day timeline is feasible only if the Express worker microservice is dropped and testing is right-sized.

### 15. Contradictions & Unsupported Claims
- **Claim:** "Real-time CPCB data for every pin-code in India."
  - *Audit Finding:* Unrealistic. India has $\sim 450$ CAAQMS monitoring stations covering $\sim 100$ major cities. Rural areas rely on Open-Meteo satellite/CAMS model estimates.
  - *Correction:* The UI must display station proximity (e.g., *"Monitoring station 4.2 km away in Anand Vihar"*). If $> 25\ \text{km}$, label as *"Regional Model Estimate (Open-Meteo)"*.

---

## Section A: Approved Technology Stack Recommendation

The recommended architecture establishes a clean, modern, type-safe, and unified stack that minimizes moving parts while maximizing developer velocity:

| Layer | Recommended Technology | Justification |
| :--- | :--- | :--- |
| **Framework** | **Next.js 14+ (App Router)** | SSR for fast initial paint on Indian 3G/4G networks; API Route Handlers serve as BFF; native Vercel Cron support eliminates external worker processes. |
| **Language** | **TypeScript (Strict Mode)** | Prevents nullability bugs in safety-critical AQI breakpoint formulas. |
| **Styling & UI** | **Tailwind CSS + shadcn/ui** | Zero-runtime CSS; accessible components; customized with CPCB AQI color design tokens. |
| **Database** | **Supabase (PostgreSQL 15)** | Managed Postgres with PostGIS for station proximity search; built-in Row-Level Security (RLS). |
| **Authentication** | **Supabase Auth (`@supabase/ssr`)** | Directly integrates with PostgreSQL RLS `auth.uid()`; supports Google OAuth and passwordless magic links; zero adapter bugs. |
| **State Management**| **Zustand + TanStack Query v5**| Zustand for client-side ephemeral UI state (1KB); React Query for server-state caching and stale-while-revalidate polling. |
| **GenAI Engine** | **Google Gemini 2.0 Flash** | Via current `@google/genai` SDK; sub-second latency; native JSON structured output (`responseSchema`); competition-compliant. |
| **Calculation Engine**| **Internal Pure TS Module** | Deterministic CPCB and US EPA linear interpolation; 100% branch test coverage; zero external runtime dependencies. |
| **Mapping** | **Leaflet.js (`react-leaflet`)** | Free OpenStreetMap tiles; lightweight (42KB); no API billing; dynamically loaded with `{ ssr: false }`. |
| **Charts** | **Recharts** | Declarative React SVG charts; responsive containers for mobile-first views. |
| **Caching / Limits**| **Upstash Redis (`@upstash/redis`)**| Serverless HTTP-based Redis for rate limiting (`@upstash/ratelimit`) and advisory caching. |
| **Testing** | **Vitest + RTL + Playwright** | Fast unit and integration tests with Vitest; cross-browser E2E testing with Playwright. |
| **Deployment** | **Vercel** | Git-integrated zero-config deployment; global CDN; Edge Middleware; preview environments. |

---

## Section B: Simplified MVP Architecture

To ensure delivery within the 21-day timeline, the architecture is simplified by eliminating unnecessary microservices and consolidating all compute into a single, cohesive Next.js application:

```
                               ┌─────────────────────────────────────────────────────────────┐
                               │                    CLIENT (Browser / PWA)                   │
                               │  - Next.js Client Components (React 18)                     │
                               │  - Zustand UI Store (locations, UI modals)                  │
                               │  - TanStack Query v5 (AQI polling, cache invalidation)      │
                               │  - Leaflet Map (dynamic import, SSR disabled)               │
                               └──────────────────────────────┬──────────────────────────────┘
                                                              │ HTTPS / JSON
                                                              ▼
┌───────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────┐
│                                              NEXT.JS 14+ APPLICATION (Vercel)                                             │
│                                                                                                                           │
│  ┌─────────────────────────────┐  ┌─────────────────────────────────────────┐  ┌───────────────────────────────────────┐  │
│  │   Server Components (RSC)   │  │           Route Handlers (BFF)          │  │              Cron Routes              │  │
│  │  - Dashboard Server Shell   │  │  - GET  /api/aqi/current                │  │  - GET  /api/cron/fetch-aqi          │  │
│  │  - Location Landing Pages   │  │  - GET  /api/aqi/forecast               │  │  - GET  /api/cron/check-alerts       │  │
│  │  - Metadata & OpenGraph     │  │  - POST /api/advisory/generate          │  │  (Secured by Bearer CRON_SECRET)     │  │
│  │                             │  │  - GET/POST /api/household              │  │                                       │  │
│  └─────────────────────────────┘  └────────────────────┬────────────────────┘  └───────────────────────────────────────┘  │
│                                                        │                                                                  │
│  ┌─────────────────────────────────────────────────────┴───────────────────────────────────────────────────────────────┐  │
│  │                                            INTERNAL SERVICES & LOGIC                                                │  │
│  │  ┌─────────────────────────────────┐   ┌───────────────────────────────────┐   ┌─────────────────────────────────┐  │  │
│  │  │        CPCB AQI Engine          │   │        Data Orchestrator          │   │      GenAI Advisory Service     │  │  │
│  │  │  - Breakpoint Linear Interp.    │   │  - OWM Normalizer (CO / 1000)     │   │  - Gemini 2.0 Flash SDK         │  │  │
│  │  │  - 8-Pollutant Evaluation       │   │  - WAQI Direct Concentration Extr.│   │  - Structured JSON Schema       │  │  │
│  │  │  - 3-Pollutant Min Criteria     │   │  - Open-Meteo Model Fallback      │   │  - Deterministic Cache Wrapper  │  │  │
│  │  └─────────────────────────────────┘   └───────────────────────────────────┘   └─────────────────────────────────┘  │  │
│  └─────────────────────────────────────────────────────┬───────────────────────────────────────────────────────────────┘  │
└────────────────────────────────────────────────────────┼──────────────────────────────────────────────────────────────────┘
                                                         │
                         ┌───────────────────────────────┼───────────────────────────────┐
                         ▼                               ▼                               ▼
      ┌──────────────────────────────────┐  ┌─────────────────────────┐  ┌──────────────────────────────┐
      │       SUPABASE (PostgreSQL)      │  │      UPSTASH REDIS      │  │        EXTERNAL APIS         │
      │  - Native Auth (`auth.users`)    │  │  - Rate Limiter (Token) │  │  - OpenWeatherMap API        │
      │  - RLS Policies (`auth.uid()`)   │  │  - Advisory Cache (1h)  │  │  - WAQI / AQICN API          │
      │  - PostGIS Proximity Queries     │  │  - AQI Cache (15m)      │  │  - Open-Meteo (Free Forecast)│
      │  - Household Profiles & Alerts   │  │                         │  │  - Google Gemini 2.0 Flash   │
      └──────────────────────────────────┘  └─────────────────────────┘  └──────────────────────────────┘
```

---

## Section C: Unresolved Technical Decisions

The following architectural and business decisions require explicit human stakeholder confirmation prior to code execution:

1. **Authentication Migration Approval:** Confirm migration from `NextAuth.js v5` to native `Supabase Auth (`@supabase/ssr`)`. This resolves the critical `auth.uid()` RLS security defect and reduces third-party dependencies.
2. **Elimination of Express Worker:** Approve collapsing the background worker microservice into Vercel Cron Route Handlers (`/api/cron/*`), removing Railway/Render operational dependencies.
3. **External API Key Tier Selection:**
   - Confirm whether OpenWeatherMap Free Tier (1,000 calls/day) with 15-minute caching is acceptable for the competition phase, or if the \$40/month "One Call by Call" plan is funded.
   - Confirm acquisition of free AQICN/WAQI developer token.
4. **CPCB Data Sourcing Policy:** Formally endorse the prohibition of web scraping against government websites (CPCB CCR / SAFAR) to protect the project from legal and IP-blocking vulnerabilities.
5. **Medical Advisory Legal Disclaimer:** Confirm the exact legal wording displayed below all AI-generated health recommendations:
   > *"VAYURA provides environmental health intelligence for informational purposes only. It does not provide medical diagnosis, treatment, or clinical advice. Consult a licensed healthcare provider for respiratory or medical conditions."*

---

## Section D: Critical Blockers Before Coding

The following items are absolute prerequisites before writing application source code:

```
[BLOCKER-1] Finalize Auth Strategy: Confirm Supabase Auth vs. NextAuth JWT Bridge.
[BLOCKER-2] Obtain API Credentials:
            - Google AI Studio API Key (Gemini 2.0 Flash)
            - OpenWeatherMap API Key
            - AQICN / WAQI API Token
            - Supabase Project URL & Anon/Service Keys
            - Upstash Redis REST URL & Token
[BLOCKER-3] Approve Canonical Database Schema (prevent migration divergence).
[BLOCKER-4] Agree on Monorepo vs. Modular Single Next.js Repo Layout.
```

---

## Section E: Exact Recommended First Implementation Milestone

### Milestone 0: Foundation & Deterministic Calculation Engine (Days 1–3)

**Objective:** Establish the repository, type definitions, and a 100% test-covered CPCB AQI calculation engine before touching any UI, database, or external APIs.

#### Step-by-Step Deliverables:

1. **Repository Setup:**
   - Initialize Next.js 14+ with App Router and TypeScript (`strict: true`).
   - Configure Tailwind CSS with CPCB AQI design tokens (`#009966`, `#58A637`, `#FFDE33`, `#FF9933`, `#CC0033`, `#990000`).
   - Configure Vitest with `@vitest/coverage-v8`.
2. **Deterministic AQI Engine (`src/lib/aqi/`):**
   - Implement `breakpoints.ts` with official CPCB breakpoint tables for all 8 pollutants (PM2.5, PM10, NO₂, SO₂, CO, O₃, NH₃, Pb).
   - Implement `cpcb.ts` with linear interpolation sub-index calculation:
     - Enforce rounding and boundary clamping ($0 \le \text{AQI} \le 500$).
     - Implement the CPCB $\ge 3$ pollutant minimum criteria rule (with at least PM2.5 or PM10).
     - Implement prominent/dominant pollutant identification.
   - Implement `normalize.ts`:
     - OWM normalizer dividing CO $\mu\text{g/m}^3$ by 1,000 to produce $\text{mg/m}^3$.
     - Explicit metadata tagger (`OBSERVED`, `FORECAST`, `ESTIMATED`).
3. **Verification Test Suite (`tests/unit/aqi/`):**
   - Minimum 40 test vectors validating known CPCB sub-index outputs across all six categories (Good, Satisfactory, Moderate, Poor, Very Poor, Severe).
   - Boundary tests for exact breakpoint thresholds (e.g., PM2.5 at 30, 60, 90, 120, 250 $\mu\text{g/m}^3$).
   - Execute test suite and verify **100% branch and line coverage** for the calculation engine.

---

> **Audit Conclusion:** The VAYURA blueprint is exceptionally well-conceived, comprehensive, and scientifically grounded. By addressing the 2 critical architectural findings (Supabase Auth RLS alignment and Express worker consolidation) and enforcing strict data normalization, VAYURA will possess a lean, production-quality, and competition-winning platform.

## Findings from Documents 6‑9 (Security, Testing, Roadmap, Decisions)

### 6. Security Plan
- **Critical mismatch – Auth implementation** (SEC‑01): The Security Plan prescribes **Supabase Row‑Level Security (RLS) using `auth.uid()`**, yet the authenticated layer in the codebase is **NextAuth.js** with a JWT‑based session (see `src/auth.ts`).  NextAuth JWTs are signed with `NEXTAUTH_SECRET` and do **not** contain the Supabase‑compatible JWT claims required by RLS, causing `auth.uid()` to resolve to `NULL` and breaking all RLS policies.  This is a **CRITICAL** security flaw because every data request is effectively unauthenticated.
- **Express worker microservice** (ARCH‑01) remains referenced throughout the Security Plan (attack surface diagram, threat model) even though the MVP should drop this worker.  Leaving the diagram unchanged can mislead developers into maintaining an unnecessary attack surface, increasing operational risk.
- **Upstash Redis** is listed as a mandatory dependency for rate‑limiting and advisory caching (INFRA‑01).  The production audit shows Redis is only required for distributed rate‑limiting – a local in‑memory fallback is sufficient for MVP.  Making Redis mandatory adds deployment complexity and a hard failure mode if the service is unavailable.
- **API key handling** is correctly described (no `NEXT_PUBLIC_` prefixes), but the document still references a **generic `API_KEY` environment variable** for external services without specifying separate variables per provider.  This encourages secret aggregation which increases blast‑radius if a key leaks.

### 7. Testing Strategy
- **Unrealistic test volume** (TEST‑01): The plan calls for **~500 unit tests**, **~80 integration**, and **~20 E2E** within a 21‑day MVP.  Given the current codebase size (~200 source files) and the existing 96 tests, this target is infeasible and will divert effort from core functionality.  The recommendation is to **prioritise 100% coverage of the AQI engine and critical routes**, and defer the bulk of UI E2E tests to post‑MVP.
- **Missing edge‑case coverage**: The strategy does not explicitly list tests for **CPCB averaging‑period eligibility**, **stale data handling**, or **provider failure modes** (e.g., missing API key, HTTP 429, malformed JSON).  These are high‑impact failure points identified in the code audit and should be added as **high‑severity unit/integration tests**.
- **Accessibility testing** is required for every page, but the plan does not enforce **color‑blind compliant AQI badge contrast** – a direct conflict with the UI colour palette defined in the Architecture (AQI colours).  Add a colour‑contrast test for the badge components.

### 8. Implementation Roadmap
- **Phase 0 still references Turborepo and a separate Express `worker` app** (see lines 31‑33).  The current approved architecture (Milestone 0) explicitly **disallows Turborepo and Express**.  This creates a direct contradiction that will cause unnecessary scaffolding and integration work.
- **Day 1‑3 tasks** include “Initialize Turborepo monorepo” and “Create `apps/worker`” – both should be **removed or marked as optional**.  The roadmap should instead focus on initializing a **single Next.js app** with the required folders (`src/lib/*`, `src/app/api/*`).
- **Deployment description** still lists “Vercel + Railway/Render” (dual‑deployment) whereas the approved deployment is **Vercel only**.  This inconsistency will lead to duplicated CI pipelines and extra infra cost.
- **Feature dependencies** list “Redis via Upstash” as a core dependency (line 186) contrary to the security plan’s recommendation to make it optional.

### 9. Decisions (ADR)
- **ADR‑009 (NextAuth.js for Authentication)** directly conflicts with the **approved authentication approach** (Supabase Auth) listed in Milestone 0.  This ADR is marked as **Requires Human Approval** but has not been resolved; the current codebase still implements NextAuth, which is the root cause of the critical security issue (SEC‑01).
- **ADR‑015 (Deployment Architecture – Vercel + Railway)** contradicts the **MVP deployment simplification** (single Vercel deployment).  Keeping both architectures in parallel will cause deployment friction and increases the surface for bugs.
- **ADR‑005 (Redis via Upstash)** is classified as **HIGH** risk because it introduces a hard dependency on an external service for rate‑limiting; the audit recommends making Redis **optional** with a local in‑memory fallback.
- **ADR‑003 (Monorepo with Turborepo)** is still present, yet the Milestone 0 specification removed Turborepo.  This mismatch must be resolved by either adopting a **simpler pnpm workspace** or fully committing to Turborepo and updating the Milestone documentation.

## Consolidated Recommendations (Critical & High Priority)
1. **Replace NextAuth.js with native Supabase Auth** – update `src/auth.ts`, remove `@auth/supabase-adapter`, and adjust session handling to use Supabase JWTs.  This resolves SEC‑01 and ADR‑009.
2. **Delete or de‑prioritise the Express worker and Turborepo scaffolding** – simplify the repo to a single Next.js app.  Update Implementation Roadmap, Architecture diagrams, and ADR‑003/ADR‑015 accordingly.
3. **Make Redis optional** – wrap Upstash usage behind a feature flag, fall back to an in‑memory LRU cache for MVP, and adjust the Security Plan and Roadmap.
4. **Add comprehensive provider‑failure tests** for OpenAQ, Open‑Meteo, and Data‑Gov adapters (missing API key, HTTP 4xx/5xx, timeouts, malformed JSON).  Flag these as **HIGH** in the Testing Strategy.
5. **Enforce CPCB averaging‑period validation** – ensure the AQI route returns `INSUFFICIENT_DATA_FOR_OFFICIAL_AQI` when the required 16‑hour averaging window is unavailable, and expose this status in the API response.
6. **Update colour‑contrast tests** for AQI badge components to satisfy accessibility compliance.
7. **Synchronise all documents** – remove references to dual‑deployment, Turborepo, and Express worker from the Architecture Audit, Roadmap, and ADRs.  Ensure the final Architecture Audit reflects the **single‑app Vercel‑only** stack.

These actions will resolve the **CRITICAL** and **HIGH** contradictions identified across the nine blueprint documents and align the project with the approved Milestone 0 architecture.

---

## Remediation Status

| Finding ID | Severity | Description | Resolved | Note |
| :--- | :---: | :--- | :---: | :--- |
| SEC-01 | CRITICAL | NextAuth.js JWT mismatch with Supabase RLS | No | Requires migration to native Supabase Auth (see ADR-042). |
| ARCH-01 | CRITICAL | Express worker microservice overhead | No | Remove worker; replace with Vercel Cron route handlers (see ADR-044). |
| DATA-01 | HIGH | Reverse EPA calculations for CPCB AQI | No | Prohibit reverse calculations; use direct concentrations only. |
| DATA-02 | HIGH | OpenWeatherMap CO unit mismatch | No | Convert µg/m³ to mg/m³ in normalization layer. |
| INFRA-01 | HIGH | Mandatory Upstash Redis dependency | No | Make Redis optional with in‑memory fallback (see ADR-043). |
| LEGAL-01 | HIGH | Scraping CPCB/SAFAR portals | No | Ban scraping; rely on official APIs only. |
| AI-01 | HIGH | Gemini 2.0 Flash quota exceeded without caching | No | Implement server‑side caching of advisories. |
| TEST-01 | MEDIUM | Unrealistic 500+ test target | No | Reduce to focused AQI engine coverage (ADR-045). |
| DB-01 | MEDIUM | Inconsistent table naming across docs | No | Standardize on canonical schema (see Architecture Audit). |
| SEC-02 | LOW | Missing secret‑scan hook & prompt boundary tags | No | Add gitleaks hook and XML tags for user context. |
| NAM-01 | LOW | Inconsistent worker naming | No | Consolidate naming or remove if worker deprecated. |

*All items marked **No** are open actions to be addressed in the upcoming development sprint.*
