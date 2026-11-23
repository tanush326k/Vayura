# VAYURA — Architectural Decision Records (ADR)

> **Project:** VAYURA — Everyday Air Intelligence
> **Maintainer:** VAYURA Core Team
> **Created:** 2024-11-23
> **Last Updated:** 2024-11-23

This document captures the key architectural decisions made during the design and planning of VAYURA. Each decision follows the standard ADR format and includes context, options evaluated, the final decision, rationale, consequences, and risks. These records are immutable once accepted — superseded decisions are marked as such, not deleted.

> [!IMPORTANT]
> Several decisions in this document have **Requires Human Approval** status. These are collected in a summary at the end of this document and must be resolved before the relevant implementation work begins.

---

## Table of Contents

- [ADR-001: Next.js as Frontend Framework](#adr-001-nextjs-as-frontend-framework)
- [ADR-002: TypeScript-First Architecture](#adr-002-typescript-first-architecture)
- [ADR-003: Monorepo with Turborepo](#adr-003-monorepo-with-turborepo)
- [ADR-004: PostgreSQL via Supabase](#adr-004-postgresql-via-supabase)
- [ADR-005: Redis via Upstash](#adr-005-redis-via-upstash)
- [ADR-006: Gemini 2.0 Flash for GenAI](#adr-006-gemini-20-flash-for-genai)
- [ADR-007: Zustand for Client State](#adr-007-zustand-for-client-state)
- [ADR-008: React Query for Server State](#adr-008-react-query-for-server-state)
- [ADR-009: NextAuth.js for Authentication](#adr-009-nextauthjs-for-authentication)
- [ADR-010: Leaflet.js for Maps](#adr-010-leafletjs-for-maps)
- [ADR-011: Recharts for Data Visualization](#adr-011-recharts-for-data-visualization)
- [ADR-012: CPCB AQI as Primary Standard](#adr-012-cpcb-aqi-as-primary-standard)
- [ADR-013: Server-Side Only Gemini Integration](#adr-013-server-side-only-gemini-integration)
- [ADR-014: Data Source Fallback Strategy](#adr-014-data-source-fallback-strategy)
- [ADR-015: Deployment Architecture (Vercel + Railway)](#adr-015-deployment-architecture-vercel--railway)
- [ADR-016: PWA-First Mobile Strategy](#adr-016-pwa-first-mobile-strategy)
- [ADR-017: Testing Framework Selection](#adr-017-testing-framework-selection)
- [Decisions Requiring Human Approval](#decisions-requiring-human-approval)
- [Decision Log Summary](#decision-log-summary)

---

## ADR-001: Next.js as Frontend Framework

**Status:** Accepted
**Date:** 2024-11-23

### Context

VAYURA needs a frontend framework that supports server-side rendering for SEO (air quality pages should be indexable), fast initial page loads on low-bandwidth Indian mobile networks, an integrated API layer to act as a Backend-For-Frontend (BFF), and a mature ecosystem with strong TypeScript support. The framework must also support Progressive Web App features (see ADR-016) and be deployable on platforms with generous free tiers.

### Options Considered

| Option | Pros | Cons |
|---|---|---|
| **Next.js 14+ (App Router)** | SSR/SSG/ISR out of the box; React Server Components reduce client JS; API Routes serve as BFF eliminating a separate API server for most needs; Vercel deployment is zero-config; largest React ecosystem; excellent TypeScript support; Middleware for edge logic; `next/image` for optimized image delivery; huge community and hiring pool | Vercel lock-in risk (though self-hostable); App Router still maturing (some edge cases); larger initial learning curve vs plain React; opinionated file-system routing; bundle can be large without careful code-splitting |
| **Remix** | Nested routing with per-route data loading; excellent form handling; progressive enhancement first; built-in error boundaries per route; runs anywhere (not Vercel-locked); great mental model for data mutations | Smaller ecosystem than Next.js; fewer third-party integrations; less community content and tutorials; no built-in image optimization; React Server Components not yet fully integrated; deployment requires more manual config |
| **Vite + React SPA** | Fastest dev server; lightest initial setup; full control over architecture; no framework opinions; excellent HMR; works with any hosting | No SSR (terrible for SEO without additional setup); no built-in API layer; must add router (React Router), SSR (custom or via plugin), and meta tag management manually; every concern is a manual integration; poor initial load on slow networks |
| **SvelteKit** | Excellent performance (compiled, no virtual DOM); smaller bundles; built-in SSR and routing; great DX with less boilerplate; growing ecosystem | Different paradigm from React (team would need retraining); smaller ecosystem; fewer UI component libraries (no shadcn/ui equivalent of same quality); harder to hire for; less community support for India-specific use cases |
| **Angular** | Enterprise-grade; built-in dependency injection, forms, HTTP client, routing; strong TypeScript support (TypeScript-first); Angular Universal for SSR; large ecosystem | Heavier framework; steeper learning curve; more verbose code; slower iteration for MVP; not ideal for small teams; SSR story less streamlined than Next.js; larger bundle sizes |

### Decision

**Next.js 14+ with App Router**, deployed on Vercel.

### Rationale

1. **SSR/ISR for Performance:** Indian users frequently access on 3G/4G connections with high latency. Server-side rendering ensures meaningful content is painted before JavaScript hydrates. Incremental Static Regeneration (ISR) allows AQI landing pages to be cached at the edge and revalidated periodically (e.g., every 30 minutes), giving near-static performance with fresh data.

2. **React Server Components (RSC):** Data-heavy pages like the dashboard can fetch AQI data on the server, reducing client-side JavaScript by not shipping data-fetching libraries and intermediate state to the browser. This is critical for performance on budget Android devices with limited memory.

3. **API Routes as BFF:** Next.js API routes at `/api/*` serve as the Backend-For-Frontend layer, handling Gemini API calls (keeping keys server-side), AQI data aggregation from multiple sources, and response transformation. This eliminates the need for a separate BFF server for most use cases. The Express microservice (ADR-015) handles only background jobs.

4. **Vercel Deployment:** Zero-config deployment with preview URLs per PR, edge functions for middleware, built-in analytics, and a generous free tier (100GB bandwidth, serverless function executions). The DX of `git push` → deployed is valuable for rapid MVP iteration.

5. **Ecosystem and Community:** The largest React meta-framework ecosystem means solutions exist for most problems. Libraries like `next-pwa`, `next-auth`, and `next-seo` are battle-tested. shadcn/ui is designed for Next.js projects.

### Consequences

**Positive:**
- Fast time-to-market with integrated routing, SSR, API layer, and deployment
- Excellent performance characteristics for Indian mobile users
- Large talent pool for future team growth
- Preview deployments enable rapid stakeholder feedback

**Negative:**
- Some degree of Vercel lock-in (mitigated: Next.js can self-host on Node.js, Docker, or other platforms; the framework is open-source)
- App Router patterns are newer — some third-party libraries may still target Pages Router
- Need to be disciplined about `'use client'` boundaries to get RSC benefits
- Vercel free tier has limits (serverless function duration, bandwidth) that may require upgrading for production traffic

### Risks

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Vercel free tier exceeded | Medium | Medium | Monitor usage; have Railway as fallback host; Next.js is self-hostable |
| App Router instability | Low | Medium | Pin Next.js version; follow stable release channel only |
| RSC ecosystem gaps | Medium | Low | Can always fall back to `'use client'` components |

---

## ADR-002: TypeScript-First Architecture

**Status:** Accepted
**Date:** 2024-11-23

### Context

VAYURA performs environmental health calculations (AQI sub-index computation, breakpoint interpolation, health risk categorization) where correctness is non-negotiable. A type error in AQI calculation could produce a wrong health advisory, potentially causing real-world harm. The codebase spans frontend, backend (BFF), and shared packages, so type consistency across boundaries is essential. Additionally, API responses from external AQI data sources have varying and sometimes undocumented schemas that must be validated at runtime.

### Options Considered

| Option | Pros | Cons |
|---|---|---|
| **TypeScript strict mode + Zod** | Compile-time type safety catches most bugs before runtime; `strict: true` enables `noImplicitAny`, `strictNullChecks`, `strictFunctionTypes`; Zod provides runtime schema validation at API boundaries; shared types between frontend and backend via monorepo packages; excellent IDE support (autocomplete, refactoring) | Slightly slower initial development speed; Zod adds ~13KB to bundle (server-side, so acceptable); some external library types may be incomplete; learning curve for developers unfamiliar with strict TS |
| **TypeScript loose mode** | Faster initial development; fewer type errors to resolve; easier onboarding for JS developers; can gradually tighten over time | `any` types leak through; nullability bugs slip to production; runtime type mismatches between frontend and backend go undetected; "gradually tighten" almost never happens in practice |
| **JavaScript (plain)** | Zero setup overhead; fastest initial velocity; no compilation step; every web developer knows it; smaller toolchain | No compile-time type safety; refactoring is dangerous; AQI calculation correctness cannot be verified at compile time; API schema changes cause silent failures; poor IDE support for large codebases; shared types require JSDoc or manual discipline |

### Decision

**TypeScript with `strict: true`** across the entire monorepo, combined with **Zod** for runtime schema validation at all external boundaries (API responses, user input, database queries).

### Rationale

1. **Safety-Critical Calculations:** AQI breakpoint interpolation involves precise numeric thresholds. A `number | undefined` flowing into the linear interpolation formula could produce `NaN`, which would display nonsensical AQI values. `strictNullChecks` catches this at compile time.

2. **Shared Types Across Boundaries:** The monorepo `packages/types` package exports interfaces like `AQIReading`, `PollutantConcentration`, `HealthAdvisory`, and `UserProfile` that are imported by both frontend and backend. TypeScript ensures these stay in sync — if a backend route changes the shape of a response, the frontend import immediately shows errors.

3. **Zod at API Boundaries:** External AQI APIs (OpenWeatherMap, AQICN) return JSON with no guarantees. Zod schemas validate these responses at the boundary:
   ```typescript
   // packages/types/src/schemas/openweathermap.ts
   const OpenWeatherAQIResponseSchema = z.object({
     coord: z.object({ lon: z.number(), lat: z.number() }),
     list: z.array(z.object({
       main: z.object({ aqi: z.number().int().min(1).max(5) }),
       components: z.object({
         pm2_5: z.number().nonnegative(),
         pm10: z.number().nonnegative(),
         no2: z.number().nonnegative(),
         so2: z.number().nonnegative(),
         co: z.number().nonnegative(),
         o3: z.number().nonnegative(),
       }),
       dt: z.number(),
     })),
   });
   ```
   If an API changes its response format, Zod throws a descriptive error instead of letting bad data flow into AQI calculations.

4. **Developer Experience:** Modern TypeScript with strict mode provides autocomplete for every function parameter, return type inference, and inline documentation. This accelerates development after the initial setup cost.

### Consequences

**Positive:**
- Compile-time guarantee that AQI calculations receive correct types
- Runtime validation catches malformed external API responses before they corrupt data
- Shared type definitions eliminate frontend/backend contract drift
- Safer refactoring — rename a field and the compiler shows every file that needs updating
- Better onboarding — types serve as inline documentation

**Negative:**
- Initial development is ~10-15% slower due to type annotation overhead
- Some third-party libraries have incomplete or incorrect type definitions
- Zod schemas must be kept in sync with TypeScript interfaces (mitigated: Zod can infer types via `z.infer<typeof schema>`)
- Developers unfamiliar with strict TypeScript may find `strictNullChecks` frustrating initially

### Risks

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Type definition maintenance burden | Medium | Low | Use `z.infer` to derive TS types from Zod schemas; single source of truth |
| External library type incompatibility | Low | Low | Use `@ts-expect-error` sparingly with explanation comments; submit DefinitelyTyped PRs |
| Zod performance overhead | Low | Low | Validate at boundaries only, not in hot paths; Zod is fast for typical payloads |

---

## ADR-003: Monorepo with Turborepo

**Status:** Accepted
**Date:** 2024-11-23

### Context

VAYURA consists of multiple packages that share code:
- `apps/web` — the Next.js frontend application
- `apps/api` — the Express.js background microservice
- `packages/aqi-engine` — deterministic AQI calculation library (CPCB + EPA formulas)
- `packages/types` — shared TypeScript types and Zod schemas
- `packages/ui` — shared UI components (if needed beyond shadcn/ui)
- `packages/config` — shared ESLint, Prettier, and TypeScript configurations

These packages must be developed, tested, and deployed together while maintaining clear boundaries. A monorepo structure is needed to enable cross-package imports without publishing to npm, shared tooling configuration, and atomic commits that change both the calculation engine and the UI that displays results.

### Options Considered

| Option | Pros | Cons |
|---|---|---|
| **Turborepo** | Simple config (`turbo.json`); content-aware hashing for cache hits; parallel task execution; Remote Caching (Vercel); first-class Vercel integration; pnpm workspace compatible; small learning curve; built by Vercel (same deployer) | Less feature-rich than Nx for large teams; no built-in code generators; no dependency graph visualization (use `turbo run --graph`); Vercel ownership may bias toward their ecosystem |
| **Nx** | Most powerful monorepo tool; built-in generators and schematics; dependency graph visualization; affected commands (only rebuild what changed); plugins for Next.js, React, Node; distributed task execution (Nx Cloud) | Complex initial configuration; heavy CLI; opinionated project structure; `nx.json` + `project.json` per package is more config than Turborepo; overkill for a team of 1-5 developers; Nx Cloud adds another service dependency |
| **pnpm workspaces only** | Zero additional tooling; native in pnpm; full control; no lock-in to any monorepo framework; simplest possible setup | No task orchestration (must script build order manually); no caching; no parallelization; no incremental builds; managing build order in CI becomes fragile as packages grow; no remote caching |
| **Polyrepo** | Complete isolation; independent versioning and deployment; clear ownership boundaries; each repo has its own CI/CD | Cannot share code without publishing to npm (adds release overhead); version drift between packages; atomic cross-package changes require coordinated PRs; shared types require a published package with its own release cycle; terrible DX for a small team |

### Decision

**Turborepo with pnpm workspaces.**

### Rationale

1. **Right-Sized Complexity:** Turborepo adds exactly what pnpm workspaces lack (task orchestration, caching, parallelization) without the configuration overhead of Nx. For a team building an MVP, the `turbo.json` configuration is ~30 lines.

2. **Shared `aqi-engine` Package:** The AQI calculation engine must be importable by both the Next.js BFF (for server-side calculations) and the Express microservice (for background data processing). In a monorepo, this is a simple `import { calculateAQI } from '@vayura/aqi-engine'`. In a polyrepo, this requires publishing to npm or a private registry.

3. **Cache and Speed:** Turborepo's content-aware hashing means that if `packages/types` hasn't changed, it won't be rebuilt. With Remote Caching enabled (free on Vercel), CI builds that haven't changed packages complete in seconds instead of minutes.

4. **Vercel Integration:** `vercel.json` can point to `apps/web` as the root, and Vercel automatically detects the Turborepo structure, running only the necessary build steps.

### Consequences

**Positive:**
- Single `git clone` to get the entire project
- Atomic commits across frontend and backend
- Shared TypeScript configuration ensures consistent compiler settings
- Fast CI with caching — only rebuilds what changed
- Simple dependency management with pnpm workspaces

**Negative:**
- All code in one repo — a large `git log` as project grows
- Must be careful with `package.json` workspace dependencies to avoid circular imports
- Turborepo is Vercel-owned — if Vercel changes direction, may need to migrate (but it's open-source, risk is low)

### Monorepo Structure

```
vayura/
├── apps/
│   ├── web/                  # Next.js 14+ frontend (App Router)
│   │   ├── app/              # App Router pages and layouts
│   │   ├── components/       # React components
│   │   └── package.json
│   └── api/                  # Express.js microservice
│       ├── src/
│       └── package.json
├── packages/
│   ├── aqi-engine/           # Deterministic AQI calculations
│   │   ├── src/
│   │   ├── __tests__/
│   │   └── package.json
│   ├── types/                # Shared TypeScript types + Zod schemas
│   │   ├── src/
│   │   └── package.json
│   ├── ui/                   # Shared UI components (optional)
│   │   └── package.json
│   └── config/               # Shared ESLint, TS, Prettier configs
│       └── package.json
├── turbo.json
├── pnpm-workspace.yaml
├── package.json
└── tsconfig.base.json
```

### Risks

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Circular dependency between packages | Medium | Medium | Strict dependency direction: `types` → `aqi-engine` → `apps/*`; never reverse |
| Turborepo version breaking changes | Low | Low | Pin version in `package.json`; update deliberately |
| CI build times as repo grows | Low | Medium | Remote Caching handles this; prune unused dependencies |

---

## ADR-004: PostgreSQL via Supabase

**Status:** Accepted
**Date:** 2024-11-23

### Context

VAYURA needs persistent storage for user profiles, saved locations, alert preferences, historical AQI snapshots, community reports, and audit logs. The database must support relational queries (joins between users, locations, and alerts), geographic queries (finding nearby monitoring stations), row-level access control (users should only see their own data), and have a viable free tier for MVP development. Future requirements may include real-time subscriptions (live AQI updates pushed to clients).

### Options Considered

| Option | Pros | Cons |
|---|---|---|
| **Supabase (PostgreSQL)** | Full PostgreSQL 15 with extensions (PostGIS, pg_cron, pgvector); Row Level Security (RLS) built-in; real-time subscriptions via Postgres Changes; generous free tier (500MB database, 1GB file storage, 50K monthly active users); REST and GraphQL auto-generated APIs; built-in Auth (not used, but available as fallback); dashboard with SQL editor; excellent DX; self-hostable if needed | Supabase-specific features (Realtime, Edge Functions) create migration friction; shared infrastructure on free tier (performance varies); 500MB storage may be tight for historical AQI data at scale; Supabase outages affect all services |
| **PlanetScale (MySQL)** | Serverless MySQL with branching (schema changes without downtime); generous free tier (5GB); Vitess-powered horizontal scaling; excellent for high-read workloads; schema change management built-in | MySQL, not PostgreSQL (no PostGIS, different SQL dialect); no Row Level Security; no real-time subscriptions; PlanetScale removed free tier in 2024 (requires verification); foreign key constraints disabled by default (Vitess limitation) |
| **MongoDB Atlas** | Flexible schema (good for varying AQI response shapes); generous free tier (512MB); built-in aggregation pipeline; Atlas Search for full-text; global clusters; change streams for real-time | Document model less ideal for relational data (users ↔ locations ↔ alerts); no RLS equivalent; schema-less can lead to data inconsistency; aggregation pipeline has steep learning curve; joins (lookups) are expensive; not ideal for geographic queries without additional setup |
| **Firebase Firestore** | Real-time by default; Google ecosystem; generous free tier; excellent mobile SDKs; security rules for access control; offline persistence | NoSQL document model; limited querying (no joins, no aggregation); vendor lock-in to Google; pricing unpredictable at scale (per-read billing); no PostGIS equivalent; not ideal for the relational nature of VAYURA's data |
| **Neon (PostgreSQL)** | Serverless PostgreSQL with branching; autoscaling; generous free tier (512MB, 0.25 compute units); PostgreSQL compatible (PostGIS works); instant database provisioning; excellent cold start times | Newer service (less battle-tested than Supabase); no built-in RLS tooling (must configure manually); no real-time subscriptions; no auto-generated APIs; smaller community; compute may sleep on free tier |

### Decision

**Supabase** as the primary database provider, using its managed PostgreSQL instance with PostGIS extension enabled.

### Rationale

1. **Row Level Security (RLS):** VAYURA stores personal health-related data (respiratory conditions, activity patterns). RLS policies ensure that even if a backend bug exposes a query without a WHERE clause, users can only access their own rows. This is defense-in-depth security that PostgreSQL provides natively and Supabase makes easy to configure.
   ```sql
   -- Example RLS policy
   CREATE POLICY "Users can only access their own locations"
   ON user_locations
   FOR ALL
   USING (auth_user_id = current_setting('app.current_user_id')::uuid);
   ```

2. **PostGIS for Geographic Queries:** Finding the nearest air quality monitoring station to a user's location is a core feature. PostGIS enables efficient spatial queries:
   ```sql
   SELECT station_id, name,
          ST_Distance(location, ST_SetSRID(ST_MakePoint(77.1025, 28.7041), 4326)) AS distance_meters
   FROM monitoring_stations
   ORDER BY location <-> ST_SetSRID(ST_MakePoint(77.1025, 28.7041), 4326)
   LIMIT 5;
   ```

3. **Real-time Subscriptions (Future):** Supabase Realtime can push database changes to connected clients via WebSockets. This enables future features like live AQI updates on the dashboard without polling.

4. **Free Tier Viability:** 500MB database storage, 2GB bandwidth, and 50K monthly active users are sufficient for MVP and early growth. The Pro plan ($25/month) provides 8GB storage when needed.

5. **Developer Experience:** The Supabase dashboard includes a SQL editor, table viewer, RLS policy manager, and real-time inspector. The `supabase` CLI enables local development with a Docker-based local instance that mirrors production.

### Schema Design (Key Tables)

```sql
-- Core tables (simplified)
users (id, email, display_name, health_profile_json, created_at)
user_locations (id, user_id, label, latitude, longitude, geom, is_primary, created_at)
aqi_snapshots (id, station_id, timestamp, pm25, pm10, no2, so2, co, o3, aqi_value, aqi_category, source)
monitoring_stations (id, name, city, state, latitude, longitude, geom, source, is_active)
alerts (id, user_id, location_id, threshold_aqi, is_active, last_triggered_at)
community_reports (id, user_id, location_id, report_type, description, created_at)
```

### Consequences

**Positive:**
- Enterprise-grade PostgreSQL with RLS for user data isolation
- PostGIS enables efficient geographic queries for station proximity
- Real-time subscriptions available for future live features
- Excellent DX with dashboard, CLI, and local development
- Auto-generated REST API can supplement custom API routes

**Negative:**
- Supabase-specific features (Realtime protocol, Edge Functions) are not portable to other PostgreSQL hosts without modification
- Shared infrastructure on free tier — query performance may vary during Supabase's peak usage
- 500MB storage requires careful data retention policies for AQI historical data
- Another external service dependency (availability, pricing changes)

### Risks

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Supabase service outage | Low | High | App degrades gracefully (cached data served from Redis); no writes during outage |
| 500MB storage exceeded | Medium | Medium | Implement data retention policy (archive data older than 90 days); upgrade to Pro tier when needed |
| Supabase pricing changes | Low | Medium | All queries use standard PostgreSQL — can migrate to Neon, Railway Postgres, or self-hosted with moderate effort |
| Vendor lock-in via Supabase-specific features | Medium | Medium | Use Supabase client only in a thin data access layer; core logic uses standard SQL |

---

## ADR-005: Redis via Upstash

**Status:** Accepted
**Date:** 2024-11-23

### Context

VAYURA requires a caching layer for multiple purposes:
- **API Response Caching:** AQI data from external APIs should be cached to reduce API calls and costs (some APIs have rate limits as low as 60 calls/minute).
- **Rate Limiting:** Protect the BFF API routes from abuse and control Gemini API costs.
- **Session-Adjacent Data:** Temporary storage for user preferences that don't need database persistence.
- **Leaderboard/Rankings:** Community engagement features may need sorted sets.

The caching solution must work with Vercel's serverless architecture (no persistent connections), have low latency, and be cost-effective at low scale.

### Options Considered

| Option | Pros | Cons |
|---|---|---|
| **Upstash** | Serverless-native (REST API — no persistent connections needed); pay-per-request pricing ($0.2/100K commands); built-in rate limiter (`@upstash/ratelimit`); works in Vercel Edge Functions; generous free tier (10K commands/day); global replication available; Redis-compatible API; TypeScript SDK | Not full Redis (some commands not supported); REST API adds ~1-2ms latency vs TCP; 1MB max value size; smaller community than Redis Cloud; relatively newer service |
| **Redis Cloud (Redis Labs)** | Full Redis feature set; dedicated instances available; RediSearch, RedisJSON, RedisGraph modules; enterprise support; proven at massive scale; lowest latency (TCP connections) | Requires persistent TCP connections (incompatible with Vercel serverless without connection pooling); free tier limited (30MB); pricing is per-instance, not per-request; more complex setup; overkill for MVP |
| **Vercel KV** | Native Vercel integration; zero config; works in Edge Functions; powered by Upstash under the hood; unified billing with Vercel | Limited feature set vs raw Upstash; Vercel-specific (not portable); pricing embedded in Vercel bill (less transparent); lower free tier limits (3K commands/day on Hobby) |
| **In-memory cache (Node.js)** | Zero external dependencies; zero latency; zero cost; simplest possible implementation; `Map` or `lru-cache` package | Lost on every serverless cold start (Vercel functions are ephemeral); not shared across function instances; useless for rate limiting (each instance has its own counter); no persistence; doesn't scale |

### Decision

**Upstash serverless Redis** with the `@upstash/redis` and `@upstash/ratelimit` SDKs.

### Rationale

1. **Serverless Compatibility:** Vercel functions are stateless and short-lived. Traditional Redis requires TCP connections that can't be reused across invocations. Upstash's REST-based API works over HTTP, making it compatible with serverless and edge environments without connection management.

2. **Built-in Rate Limiting:** The `@upstash/ratelimit` package provides sliding-window and token-bucket algorithms out of the box:
   ```typescript
   import { Ratelimit } from '@upstash/ratelimit';
   import { Redis } from '@upstash/redis';

   const ratelimit = new Ratelimit({
     redis: Redis.fromEnv(),
     limiter: Ratelimit.slidingWindow(10, '60 s'), // 10 requests per 60 seconds
     analytics: true,
   });

   // In API route middleware
   const { success, limit, remaining, reset } = await ratelimit.limit(userId);
   ```

3. **Pay-Per-Request Pricing:** At MVP scale (thousands of users), the cost is negligible. The free tier (10K commands/day) covers development and early production. This is far more cost-effective than a dedicated Redis instance.

4. **Caching Strategy:** AQI data is cached with appropriate TTLs to balance freshness and API conservation:
   - Current AQI readings: TTL 15-30 minutes (data is typically updated hourly by monitoring stations)
   - Gemini advisory responses: TTL 60 minutes (same AQI category produces same advisory class)
   - Geocoding results: TTL 24 hours (city coordinates don't change)
   - Rate limit counters: TTL matches the window (60 seconds for sliding window)

### Consequences

**Positive:**
- Zero connection management overhead in serverless environment
- Rate limiting is a one-line integration with `@upstash/ratelimit`
- Cost scales linearly with usage — free at MVP, pennies at moderate scale
- Works in both Vercel Edge Functions and standard serverless functions
- Redis-compatible API means existing Redis knowledge transfers

**Negative:**
- REST API adds ~1-2ms latency per command compared to TCP Redis (acceptable for caching use case)
- 1MB max value size (sufficient for AQI JSON responses but not large datasets)
- Some advanced Redis features (Lua scripting, Streams) may not be available
- Another external dependency to monitor

### Risks

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Upstash service outage | Low | Medium | Cache miss falls through to direct API call; app functions without cache (slower, more expensive) |
| Free tier command limit hit | Medium | Low | Monitor usage; upgrade to Pay-as-you-go ($0.2/100K commands) when needed |
| Latency spike on REST API | Low | Low | Set timeout on Redis calls; fall through to uncached path |

---

## ADR-006: Gemini 2.0 Flash for GenAI

**Status:** Accepted
**Date:** 2024-11-23

### Context

VAYURA uses generative AI to transform raw AQI data into personalized, actionable health advisories. The GenAI component is responsible for generating natural-language health recommendations based on AQI levels, pollutant composition, weather conditions, and user health profiles. The model must support structured output (JSON mode) for deterministic UI rendering, have fast response times (users expect near-instant advisories), and be cost-effective at scale. Competition rules require the use of a Google AI product.

### Options Considered

| Option | Pros | Cons |
|---|---|---|
| **Gemini 2.0 Flash** | Fastest response time in the Gemini family (~0.5-1s); lowest cost per token; structured output via JSON mode; 1M token context window; multimodal (can process images if needed for future features); `@google/genai` SDK; function calling support; Google AI — eligible for competition | May lack nuance for complex medical reasoning; newer model — less community testing than 1.5 Pro; rate limits on free tier (15 RPM) may be restrictive |
| **Gemini 1.5 Pro** | Largest context window (2M tokens); better at complex reasoning; more extensively tested; proven structured output support; better at following complex system prompts | Slower response time (2-5s); higher cost per token (~10x Flash); overkill for health advisory text generation; competition doesn't require the most expensive model; slower iteration during development |
| **Gemini 2.0 Pro** | Best reasoning capabilities; ideal for complex multi-step analysis; latest architecture improvements | Highest cost; slowest response time; not yet widely available; overkill for the advisory generation use case; availability may be limited |
| **GPT-4o (OpenAI)** | Excellent instruction following; massive community; well-documented structured output; reliable function calling; extensive fine-tuning options | **Ineligible for Google AI competition**; API costs higher than Gemini Flash; different SDK; no strategic benefit for this project |

### Decision

**Gemini 2.0 Flash** via the `@google/genai` SDK, with all calls made server-side (see ADR-013).

### Rationale

1. **Speed is the Primary Requirement:** Health advisories should appear near-instantly after the user views their AQI data. Gemini 2.0 Flash's response time (~0.5-1s) enables a smooth UX where the advisory loads alongside or just after the AQI data. Gemini Pro's 2-5s response time would create a noticeable delay.

2. **Cost Efficiency:** At scale, the difference between Flash and Pro pricing is significant. Advisory generation is a high-frequency operation (every dashboard view, every location check), so cost per token matters. Flash's lower pricing enables VAYURA to offer unlimited advisories without monetization pressure.

3. **Structured Output:** Gemini 2.0 Flash supports JSON mode, which is critical for generating advisories that map to UI components:
   ```typescript
   const result = await model.generateContent({
     contents: [{ role: 'user', parts: [{ text: prompt }] }],
     generationConfig: {
       responseMimeType: 'application/json',
       responseSchema: advisorySchema, // Zod-like schema
     },
   });
   ```
   The structured output ensures every response has `severity`, `headline`, `recommendations[]`, `outdoorAdvice`, and `vulnerableGroupWarnings` — no parsing surprises.

4. **Sufficient Quality:** Health advisories don't require the depth of reasoning that code generation or legal analysis demands. The advisory prompt template is well-structured with explicit AQI data and health profile context, so the model's job is primarily natural language composition and recommendation selection from known health guidelines — a task well within Flash's capabilities.

5. **Competition Eligibility:** Using Google's Gemini API fulfills competition requirements and demonstrates meaningful AI integration.

### Prompt Design Strategy

The system prompt includes:
- Explicit instruction to never diagnose or prescribe medication
- Indian health context (pollution sources, local remedies, activity patterns)
- Structured output schema definition
- Deterministic fallback instruction: if model is uncertain, return conservative advisory
- Language: English with Hindi terms where culturally appropriate

### Consequences

**Positive:**
- Sub-second advisory generation enables smooth UX
- Low cost allows unlimited advisory generation without monetization pressure
- Structured output eliminates parsing failures
- Competition-eligible technology choice
- 1M context window allows rich prompts with historical data

**Negative:**
- May need to upgrade to Gemini Pro for future complex features (trend analysis, multi-city comparison narratives)
- Free tier rate limits (15 RPM for Gemini 2.0 Flash) may be hit during development spikes
- Model quality may degrade for edge cases (unusual pollutant combinations, non-standard health profiles)
- Model updates by Google may change output characteristics without warning

### Risks

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Rate limit hit on free tier | High (dev) | Medium | Aggressive caching (ADR-005); queue requests; apply for quota increase |
| Model produces harmful health advice | Low | Critical | Never bypass Gemini's safety filters; add disclaimers; validate output against known AQI-health mappings before serving |
| Model output quality insufficient | Low | Medium | Fallback to deterministic advisory templates; monitor output quality; switch to Pro for specific endpoints if needed |
| Google deprecates Gemini 2.0 Flash | Low | High | Abstraction layer wraps Gemini SDK; can swap to newer model with config change |

---

## ADR-007: Zustand for Client State

**Status:** Accepted
**Date:** 2024-11-23

### Context

VAYURA's frontend needs client-side state management for UI state that doesn't belong on the server: selected location, theme preference, notification settings, map viewport, sidebar open/close state, onboarding progress, and user-initiated filters. This state is ephemeral (doesn't need to survive page refreshes unless explicitly persisted) and local to the client. Server state (AQI data, user profile from API) is managed separately by React Query (ADR-008).

### Options Considered

| Option | Pros | Cons |
|---|---|---|
| **Zustand** | 1KB bundle size; no boilerplate (no actions, reducers, action creators); TypeScript-native with excellent inference; works with React Server Components (no Provider needed); subscriptions with selectors for performance; built-in `persist` middleware for localStorage; devtools middleware; `immer` middleware for immutable updates; simple mental model (just a function that returns an object) | Less structure for large teams (no enforced patterns); no built-in middleware ecosystem like Redux; fewer tutorials/guides than Redux; computed/derived state requires manual selectors |
| **Redux Toolkit (RTK)** | Most mature state management library; extensive middleware ecosystem; Redux DevTools is best-in-class; enforced patterns (slices, reducers, actions); RTK Query can replace React Query; large community; well-documented | 10x+ larger bundle than Zustand; significant boilerplate even with RTK; Provider required (complicates RSC); overkill for the amount of client state VAYURA needs; learning curve for new developers; often leads to over-centralization of state |
| **Jotai** | Atomic state model (bottom-up); 2KB bundle; works well with React Suspense and RSC; derived atoms are elegant; no Provider needed; great for fine-grained reactivity | Atomic model can fragment state; harder to reason about state shape at a glance; smaller ecosystem; less tooling than Redux; derived atoms can create complex dependency chains; debugging atom relationships is harder |
| **React Context** | Built into React; no additional dependency; simple for small amounts of state; works with RSC | Re-renders entire subtree on any context value change (performance issue); no built-in selectors; no middleware; no devtools; not designed for high-frequency updates; anti-pattern for state management at scale |
| **Recoil** | Atomic model from Meta; works well with React Concurrent features; derived selectors; fine-grained subscriptions | Effectively abandoned by Meta (minimal updates since 2022); experimental status never graduated; larger bundle; uncertain future |

### Decision

**Zustand** for all client-side state management.

### Rationale

1. **Minimal Bundle Impact:** At 1KB gzipped, Zustand adds negligible weight. VAYURA targets budget Android devices on 3G networks where every kilobyte matters.

2. **No Provider:** Zustand stores are created outside the React tree and accessed via hooks. This means no `<Provider>` wrapper is needed, which simplifies the Next.js App Router layout hierarchy and avoids conflicts with React Server Components.

3. **Selector-Based Subscriptions:** Components only re-render when the specific slice of state they subscribe to changes:
   ```typescript
   // Store definition
   const useAppStore = create<AppState>((set) => ({
     selectedLocationId: null,
     sidebarOpen: false,
     setSelectedLocation: (id: string) => set({ selectedLocationId: id }),
     toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
   }));

   // Component — only re-renders when selectedLocationId changes
   const locationId = useAppStore((s) => s.selectedLocationId);
   ```

4. **Persist Middleware:** User preferences (theme, default location, unit preferences) can be persisted to `localStorage` with zero additional code:
   ```typescript
   const usePreferencesStore = create(
     persist<Preferences>(
       (set) => ({ theme: 'system', units: 'metric', /* ... */ }),
       { name: 'vayura-preferences' }
     )
   );
   ```

### Consequences

**Positive:**
- Smallest possible bundle for state management
- Simple API — new developers productive in minutes
- No Provider nesting simplifies the component tree
- Selector-based subscriptions prevent unnecessary re-renders
- Built-in persistence for user preferences

**Negative:**
- Less enforced structure — team must agree on conventions (store file organization, naming)
- Debugging complex state interactions is harder than Redux DevTools (mitigated: Zustand has a devtools middleware)
- No built-in async state management (by design — that's React Query's job)

### Risks

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| State management becomes unstructured | Medium | Low | Establish conventions: one store per domain, selectors in separate file, actions co-located with state |
| Zustand maintainer abandons project | Low | Low | Library is small and stable; can be forked; migration to Jotai is straightforward |

---

## ADR-008: React Query for Server State

**Status:** Accepted
**Date:** 2024-11-23

### Context

VAYURA's frontend frequently fetches server data: current AQI readings, historical trends, Gemini-generated advisories, user profile, saved locations, and community reports. This data has different freshness requirements (AQI should refresh every 15-30 minutes; user profile rarely changes), caching strategies, and error handling needs. The traditional approach of `useEffect` + `useState` + `fetch` leads to scattered loading/error states, no caching, no background refetching, and duplicated fetch logic across components.

### Options Considered

| Option | Pros | Cons |
|---|---|---|
| **TanStack Query v5 (React Query)** | Stale-while-revalidate pattern; automatic background refetching; cache invalidation API; polling support (`refetchInterval`); optimistic updates; request deduplication; devtools; prefetching; infinite queries; works with any fetch function; huge ecosystem; excellent TypeScript support | Additional dependency (~12KB); learning curve for cache invalidation patterns; can over-fetch if refetch intervals are too aggressive; devtools add to development bundle |
| **SWR (Vercel)** | Lightweight (~4KB); stale-while-revalidate built-in; simple API; Vercel-maintained (good for Next.js); revalidation on focus; global configuration | Fewer features than React Query (no optimistic updates, no mutation invalidation, no built-in devtools); less control over cache; no infinite query support; smaller plugin ecosystem; mutation handling is less structured |
| **RTK Query** | Integrated with Redux; auto-generated hooks from API definitions; cache management built-in; code generation from OpenAPI specs | Requires Redux Toolkit (see ADR-007 — we chose Zustand instead); heavy bundle; overkill; couples server state management to client state library; different mental model |
| **Manual fetch (useEffect + useState)** | Zero dependencies; full control; simplest for one-off fetches; no learning curve | No caching; no background refetching; no request deduplication; loading/error states duplicated in every component; stale data shown to users; must manually implement every optimization that React Query provides for free |

### Decision

**TanStack Query v5** for all server state management.

### Rationale

1. **Stale-While-Revalidate for AQI Data:** AQI readings update roughly every hour from monitoring stations. The SWR pattern shows cached data instantly while fetching fresh data in the background. This means the user sees AQI data immediately on page load (from cache) and it silently updates when new data arrives:
   ```typescript
   const { data: aqiData, isLoading, isStale } = useQuery({
     queryKey: ['aqi', locationId],
     queryFn: () => fetchAQI(locationId),
     staleTime: 15 * 60 * 1000,     // Consider data stale after 15 minutes
     refetchInterval: 30 * 60 * 1000, // Refetch every 30 minutes
     gcTime: 60 * 60 * 1000,         // Keep in cache for 1 hour
   });
   ```

2. **Polling for Live Data:** `refetchInterval` enables automatic polling for AQI data without manual `setInterval` management. The interval can be dynamic (more frequent when AQI is in hazardous range).

3. **Request Deduplication:** If multiple components on the dashboard need AQI data for the same location, React Query makes one request and shares the result. This prevents duplicate API calls to external AQI services.

4. **Mutation + Invalidation:** When a user saves a new location or updates their health profile, the mutation automatically invalidates relevant cached data:
   ```typescript
   const mutation = useMutation({
     mutationFn: saveLocation,
     onSuccess: () => {
       queryClient.invalidateQueries({ queryKey: ['user-locations'] });
     },
   });
   ```

5. **DevTools:** The React Query DevTools panel shows all active queries, their state (fresh/stale/fetching/error), cache entries, and timing. This is invaluable for debugging data flow in a data-heavy application.

### Consequences

**Positive:**
- Instant perceived performance via cached data with background refresh
- Automatic polling keeps AQI data fresh without manual interval management
- Request deduplication reduces external API calls
- Structured mutation handling with cache invalidation
- DevTools provide visibility into server state

**Negative:**
- 12KB additional bundle size (acceptable trade-off for the value provided)
- Cache invalidation requires careful thought about query key structure
- Must establish conventions for query key naming to avoid conflicts
- Learning curve for advanced patterns (optimistic updates, infinite queries)

### Query Key Convention

```typescript
// Convention: [domain, ...params]
['aqi', locationId]                      // Current AQI for a location
['aqi', locationId, 'history', days]     // Historical AQI data
['advisory', locationId, aqiCategory]    // Gemini advisory (cached by category)
['user', 'profile']                      // Current user's profile
['user', 'locations']                    // User's saved locations
['community', 'reports', locationId]     // Community reports for a location
```

### Risks

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Over-fetching due to aggressive refetch intervals | Medium | Low | Configure `staleTime` appropriately per query; monitor API call counts |
| Cache inconsistency after mutations | Medium | Medium | Use `invalidateQueries` after every mutation; establish query key conventions |
| Memory usage from large cache | Low | Low | Configure `gcTime` to evict old entries; limit history query depth |

---

## ADR-009: NextAuth.js for Authentication

**Status:** Accepted
**Date:** 2024-11-23

### Context

VAYURA requires user authentication to support personalized features: saved locations, health profile-based advisories, alert preferences, and community reporting. The auth system must support social login (Google OAuth — most common in India), passwordless login (email magic links for users without Google accounts), JWT sessions (compatible with Vercel serverless), and be free to use at MVP scale. The auth solution must integrate cleanly with Next.js App Router and middleware.

### Options Considered

| Option | Pros | Cons |
|---|---|---|
| **NextAuth.js v5 (Auth.js)** | Native Next.js integration (middleware, server components, API routes); free and open-source; Google OAuth provider pre-built; email magic link provider; JWT sessions (no server state); database adapters for Supabase/Prisma; well-documented; active community; supports middleware-based route protection | v5 is still stabilizing (some breaking changes between betas); documentation split between v4 and v5; session management is JWT-only on serverless (no server-side sessions without DB); magic link emails require SMTP configuration |
| **Supabase Auth** | Integrated with Supabase database (same dashboard); built-in social providers; magic links; RLS policies can reference `auth.uid()`; free tier included; excellent mobile SDKs | Couples authentication to database provider (migration friction); less flexible session management; not native to Next.js (requires client-side SDK); RLS integration is a double-edged sword (great for security, adds complexity); limited customization of auth flows |
| **Clerk** | Beautiful pre-built UI components; user management dashboard; social login; MFA; session management; webhooks; excellent DX; active development | Paid after 10K monthly active users; external dependency for critical auth path; pricing scales with MAU; vendor lock-in; less control over auth flow; adds latency for auth checks (external API call) |
| **Auth0** | Enterprise-grade; extensive provider list; MFA; anomaly detection; RBAC; custom rules/actions; universal login page | Complex configuration; free tier limited (7K MAU); pricing escalates quickly; heavy for an MVP; custom domain requires paid plan; latency for auth checks |
| **Firebase Auth** | Google ecosystem; extensive provider support; free for unlimited users; good mobile SDKs; works well with Firebase Hosting | Couples to Google Firebase ecosystem; JavaScript SDK is heavy; not natively integrated with Next.js; session management requires custom implementation for serverless; Firestore coupling pressure |
| **Custom JWT** | Full control; no external dependency; can design exact flow needed; no vendor lock-in | Significant security risk (implementing auth correctly is hard); must handle token rotation, CSRF protection, secure storage, password hashing, rate limiting, etc.; no pre-built social login; months of development time for a secure implementation |

### Decision

**NextAuth.js (Auth.js v5)** with Google OAuth and email magic link providers, using JWT sessions.

### Rationale

1. **Native Next.js Integration:** NextAuth.js v5 provides a `auth()` function that works in Server Components, API routes, and middleware. Route protection is a one-liner:
   ```typescript
   // middleware.ts
   export { auth as middleware } from '@/auth';
   export const config = { matcher: ['/dashboard/:path*', '/settings/:path*'] };
   ```

2. **Google OAuth:** The vast majority of Indian smartphone users have Google accounts (Android market share >95%). Google OAuth provides one-click login with no password management. NextAuth's Google provider requires only a Client ID and Secret.

3. **Email Magic Links:** For users who prefer not to use Google login, email magic links provide a passwordless alternative. This eliminates the security burden of storing and managing passwords.

4. **JWT Sessions:** Vercel serverless functions are stateless — there's no persistent server to hold session state. JWT sessions embed user identity in an encrypted cookie, requiring no session store. This is compatible with Vercel's execution model and Upstash Redis doesn't need to manage sessions.

5. **Free and Open-Source:** No per-MAU pricing. VAYURA can grow to any scale without auth costs increasing.

6. **Supabase Adapter:** NextAuth can write user records to the Supabase PostgreSQL database using the Supabase adapter, keeping user data co-located with application data.

### Consequences

**Positive:**
- One-click Google login for 95% of Indian smartphone users
- No password management or storage security concerns
- JWT sessions work perfectly with Vercel serverless
- Free at any scale
- Middleware-based route protection is clean and maintainable

**Negative:**
- v5 is still maturing — some API changes between releases
- Magic link emails require SMTP setup (can use Resend, Postmark, or similar)
- JWT sessions can't be revoked server-side without a blocklist (acceptable trade-off)
- Auth flow customization is limited compared to building custom auth

### Risks

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| NextAuth v5 breaking changes | Medium | Medium | Pin version; test upgrades in preview deployments; follow release notes |
| Magic link email deliverability | Medium | Medium | Use reputable SMTP provider (Resend); monitor bounce rates; provide Google OAuth as primary path |
| JWT token theft | Low | High | Short expiry (15 min access, 7 day refresh); HttpOnly + Secure + SameSite cookies; CSRF protection |
| Google OAuth outage | Very Low | Medium | Email magic link as fallback provider |

---

## ADR-010: Leaflet.js for Maps

**Status:** Accepted
**Date:** 2024-11-23

### Context

VAYURA's community features include a map showing air quality monitoring stations, user-reported pollution events, and AQI heatmap overlays. The map must display India-specific geography with good detail, support custom markers (AQI color-coded station pins), and handle clustering for dense urban areas (Delhi has 40+ monitoring stations). The mapping solution must be free for unlimited usage and open-source.

### Options Considered

| Option | Pros | Cons |
|---|---|---|
| **Leaflet.js + OpenStreetMap** | Completely free (no API key required for OSM tiles); open-source (BSD license); lightweight (42KB gzipped); extensive plugin ecosystem (marker clustering, heatmaps, draw tools); excellent India coverage on OSM; mobile-friendly touch handling; React wrapper (`react-leaflet`) available; works offline with cached tiles | Less polished UI than Google Maps; no built-in directions/places API; no Street View; must handle marker clustering with plugins; OSM tile servers can be slow (mitigated by using CDN tile providers); no commercial support |
| **Google Maps** | Most polished map experience; built-in Places API, Directions, Street View; excellent geocoding; Google brand trust; best satellite imagery; native clustering | $7/1000 loads after free tier (200$/month credit); requires API key management; Google Terms of Service restrictions; pricing scales with usage; must display Google attribution; less customizable styling than alternatives |
| **Mapbox** | Beautiful default styles; GL-based rendering (smooth); Mapbox Studio for custom styles; 3D terrain; built-in geocoding; excellent documentation | Paid after 50K loads/month; requires API key; Mapbox GL JS license changed (not fully open-source since v2); pricing can be complex; overkill for MVP |
| **Deck.gl** | WebGL-based (handles millions of points); excellent for data visualization overlays; works with React; powerful aggregation layers | Very heavy framework; steep learning curve; overkill for 500-1000 markers; requires another base map (Mapbox or Google); not designed for standard map interactions; complex setup |

### Decision

**Leaflet.js** with OpenStreetMap tiles, using `react-leaflet` for React integration.

### Rationale

1. **Zero Cost:** OpenStreetMap tiles are free to use with attribution. For MVP and beyond, there is no API key to manage and no billing to monitor. This eliminates a category of operational concern.

2. **India Coverage:** OpenStreetMap has excellent coverage of Indian cities, roads, and landmarks — often better than Google Maps for smaller cities and towns. The community of Indian OSM contributors is large and active.

3. **Lightweight:** Leaflet.js is 42KB gzipped — roughly 10x smaller than the Google Maps JavaScript API. On budget Android devices with limited bandwidth, this matters.

4. **Plugin Ecosystem:** Key plugins for VAYURA's features:
   - `leaflet.markercluster` — groups nearby station markers at lower zoom levels
   - `leaflet-heat` — heatmap overlay for AQI visualization
   - `leaflet-draw` — user-drawn areas for custom monitoring zones (future)

5. **Customization:** Leaflet markers can be fully custom HTML/CSS, allowing AQI color-coded pins:
   ```typescript
   const getMarkerColor = (aqi: number): string => {
     if (aqi <= 50) return '#00e400';   // Good (green)
     if (aqi <= 100) return '#ffff00';  // Satisfactory (yellow)
     if (aqi <= 200) return '#ff7e00';  // Moderate (orange)
     if (aqi <= 300) return '#ff0000';  // Poor (red)
     if (aqi <= 400) return '#8f3f97';  // Very Poor (purple)
     return '#7e0023';                  // Severe (maroon)
   };
   ```

### Consequences

**Positive:**
- Zero ongoing mapping costs
- Lightweight bundle for mobile performance
- Full customization of markers, popups, and overlays
- Open-source with no licensing concerns
- Excellent India-specific coverage

**Negative:**
- No built-in geocoding API (must use Nominatim or similar — rate limited)
- No Street View or satellite imagery equivalent
- Less polished default UI than Google Maps (mitigated by custom styling)
- OSM tile server reliability varies (mitigated by using CDN tile providers like Carto, Stadia, or Thunderforest)
- `react-leaflet` requires careful SSR handling in Next.js (Leaflet expects `window` object; must use `dynamic()` with `ssr: false`)

### Risks

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| OSM tile server slowness | Medium | Low | Use CDN-backed tile providers (Carto: `https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png`) |
| Leaflet SSR incompatibility | Medium | Low | Use Next.js `dynamic()` import with `ssr: false` for map components |
| Geocoding rate limits (Nominatim) | Medium | Medium | Cache geocoding results in Redis (ADR-005); use Photon as fallback; limit user geocoding requests |

---

## ADR-011: Recharts for Data Visualization

**Status:** Accepted
**Date:** 2024-11-23

### Context

VAYURA displays AQI data through several chart types: line charts (AQI trends over 24h/7d/30d), bar charts (pollutant concentration breakdown), area charts (historical comparison), and potentially gauge charts (current AQI). The charting library must be React-native (declarative component API), responsive (mobile-first), lightweight, and support the chart types VAYURA needs. Advanced visualizations like force-directed graphs or 3D plots are not required.

### Options Considered

| Option | Pros | Cons |
|---|---|---|
| **Recharts** | Built on React (declarative JSX components); built on D3 for calculations; responsive via `ResponsiveContainer`; lightweight (~50KB gzipped); good TypeScript support; sufficient chart types (Line, Area, Bar, Composed, Pie); customizable with Tailwind; active maintenance; straightforward API | Limited for exotic chart types; no built-in gauge/radial chart; animation performance can lag with many data points; less customizable than raw D3; no built-in real-time streaming charts |
| **Chart.js (via react-chartjs-2)** | Popular (most used charting library); many chart types; lightweight (~60KB gzipped); good documentation; canvas-based (performant with many data points) | Canvas-based (not React-native — wrapper is thin); imperative API under the hood; styling doesn't integrate naturally with Tailwind; ref-based updates feel non-React; TypeScript support adequate but not excellent |
| **D3.js** | Most powerful visualization library; complete control over every SVG element; can create any visualization imaginable; huge community; excellent for custom/unique charts | Very steep learning curve; imperative (mutates DOM directly — conflicts with React's virtual DOM); no built-in React components; must handle responsiveness manually; massive library if imported fully; overkill for standard charts |
| **Visx (Airbnb)** | Low-level D3 primitives wrapped as React components; full customization; TypeScript-first; composable; maintained by Airbnb; excellent for custom designs | Low-level means more code for standard charts; smaller community; less documentation; every chart requires assembling primitives; no pre-built responsive container; steeper learning curve than Recharts |
| **Nivo** | Built on D3 and React; beautiful default styles; many chart types (including geo/heatmap); responsive; server-side rendering support; theming system | Heavier bundle (~80-120KB depending on chart types); fewer customization options than D3/Visx; opinionated styling may conflict with Tailwind; some chart types poorly documented |

### Decision

**Recharts** for all data visualization needs.

### Rationale

1. **React-Native API:** Recharts uses declarative JSX components that feel natural in a React codebase:
   ```tsx
   <ResponsiveContainer width="100%" height={300}>
     <LineChart data={aqiHistory}>
       <CartesianGrid strokeDasharray="3 3" />
       <XAxis dataKey="time" />
       <YAxis domain={[0, 500]} />
       <Tooltip />
       <Line type="monotone" dataKey="aqi" stroke="#8884d8" strokeWidth={2} />
       <ReferenceLine y={200} stroke="red" label="Poor" />
     </LineChart>
   </ResponsiveContainer>
   ```

2. **Responsive:** `ResponsiveContainer` automatically resizes charts to fit their parent container. This is essential for a mobile-first PWA where screen sizes vary dramatically (5" budget phones to 15" laptops).

3. **Tailwind Integration:** Recharts components accept `stroke`, `fill`, and `className` props, making them customizable with VAYURA's design tokens. The chart palette can match the AQI color scale.

4. **Sufficient Chart Types:** VAYURA's visualization needs are well-served by Recharts' built-in types:
   - `LineChart` — AQI trends over time
   - `BarChart` — pollutant concentration breakdown (PM2.5, PM10, NO₂, SO₂, CO, O₃)
   - `AreaChart` — historical AQI comparison (this week vs last week)
   - `ComposedChart` — overlay line + bar for multi-metric views
   - `PieChart` — pollutant contribution percentages

5. **Lightweight:** At ~50KB gzipped (with tree-shaking), Recharts adds acceptable weight to the bundle. This is 2-3x lighter than Nivo and infinitely lighter than D3 (which must be fully imported for most use cases).

### Consequences

**Positive:**
- Familiar React component model for rapid development
- Built-in responsiveness for mobile-first design
- Lightweight bundle impact
- Straightforward customization for AQI color themes
- Good enough for all MVP visualization needs

**Negative:**
- Cannot create highly custom or exotic visualizations (would need D3 fallback)
- Animation performance may degrade with >1000 data points (mitigated by aggregating historical data before rendering)
- No built-in gauge chart for current AQI display (can use a custom SVG component or a micro-library)
- Tooltip customization has limits compared to fully custom D3 tooltips

### Risks

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Need for visualization beyond Recharts' capabilities | Low | Medium | Use D3 directly for one-off custom charts; Recharts handles 90% of needs |
| Performance with large datasets | Medium | Low | Aggregate data server-side before sending to client; never render >500 points |
| Recharts project maintenance decline | Low | Medium | Library is stable and feature-complete; forking is feasible given its size |

---

## ADR-012: CPCB AQI as Primary Standard

**Status:** Accepted
**Date:** 2024-11-23

### Context

Air Quality Index standards differ significantly between countries. The Indian Central Pollution Control Board (CPCB) defines the National Air Quality Index with breakpoints and categories that differ from the US EPA AQI. For example, PM2.5 breakpoints:

| Category | CPCB (µg/m³, 24h avg) | US EPA (µg/m³, 24h avg) |
|---|---|---|
| Good | 0-30 | 0-9.0 |
| Satisfactory/Moderate | 31-60 | 9.1-35.4 |
| Moderate/USG | 61-90 | 35.5-55.4 |
| Poor/Unhealthy | 91-120 | 55.5-125.4 |
| Very Poor/Very Unhealthy | 121-250 | 125.5-225.4 |
| Severe/Hazardous | 250+ | 225.5+ |

VAYURA is an India-first product. Using the wrong AQI standard would confuse users who see CPCB values on government websites and news channels, potentially leading to under- or over-reaction to pollution levels.

### Options Considered

| Option | Pros | Cons |
|---|---|---|
| **US EPA AQI only** | Most widely documented; used by most international AQI apps and APIs; well-understood breakpoint formula; extensive health guidance literature | Confusing for Indian users (different categories and thresholds); a PM2.5 of 50 µg/m³ is "Good" on CPCB but "Moderate" on EPA; users may distrust an app that shows different numbers than the government; loses India-first positioning |
| **CPCB AQI only** | Matches what Indian users see on government websites, SAFAR, and news; correct categories for Indian regulatory context; aligns with Indian health advisories | Less familiar to international users; some international AQI APIs return EPA-standard data (requires recalculation); less documentation available online for CPCB formula implementation |
| **Both standards** | Users can toggle between CPCB and EPA; appeals to both domestic and international users; demonstrates technical sophistication; useful for expats in India who know EPA scale | Increased complexity; must calculate and display two sets of values; potential confusion if both are shown simultaneously; more UI states to manage; more testing |
| **WHO guidelines** | Based on health evidence, not regulatory targets; globally applicable; avoids country-specific debate | WHO provides guidelines (annual/24h targets), not an index scale; no color-coded categories; not what any user expects to see; would need to build a custom index |

### Decision

**Indian CPCB National Air Quality Index as the primary standard**, with US EPA AQI available as an optional secondary view in settings.

### Rationale

1. **India-First Product Identity:** VAYURA's core value proposition is being an India-first air quality platform. Using CPCB as the default standard aligns with this identity and builds trust with Indian users who recognize the CPCB categories from government communications.

2. **User Expectation Alignment:** When an Indian user checks AQI on the CPCB website, SAFAR, or hears it on news channels, they see CPCB values. If VAYURA shows a different number for the same location, users will question the app's accuracy. Matching the CPCB standard eliminates this trust gap.

3. **Health Advisory Accuracy:** CPCB health advisories are calibrated to Indian conditions — activity patterns, indoor/outdoor exposure ratios, and healthcare context. Using EPA health advisories for CPCB-level pollution would be misleading.

4. **EPA as Secondary:** Offering EPA AQI as a toggle serves expats, researchers, and users who want to compare with international standards. This is a settings toggle, not a competing display.

### CPCB AQI Calculation Formula

The CPCB AQI is calculated using the same linear interpolation formula as EPA, but with CPCB-specific breakpoints:

```
AQI_p = ((I_hi - I_lo) / (BP_hi - BP_lo)) × (C_p - BP_lo) + I_lo

Where:
- AQI_p = AQI for pollutant p
- C_p = Concentration of pollutant p (rounded)
- BP_hi = Breakpoint concentration ≥ C_p
- BP_lo = Breakpoint concentration ≤ C_p
- I_hi = AQI value corresponding to BP_hi
- I_lo = AQI value corresponding to BP_lo
```

The overall AQI is the **maximum** of all individual pollutant AQIs:
```
AQI = max(AQI_PM2.5, AQI_PM10, AQI_NO2, AQI_SO2, AQI_CO, AQI_O3, AQI_NH3, AQI_Pb)
```

> [!IMPORTANT]
> CPCB includes **8 pollutants** (PM2.5, PM10, NO₂, SO₂, CO, O₃, NH₃, Pb), while EPA uses **6** (PM2.5, PM10, NO₂, SO₂, CO, O₃). The `aqi-engine` package must implement CPCB breakpoints for all 8 pollutants.

### CPCB AQI Categories

| AQI Range | Category | Color Code (hex) | Health Impact |
|---|---|---|---|
| 0-50 | Good | `#009966` | Minimal impact |
| 51-100 | Satisfactory | `#ffde33` | Minor breathing discomfort to sensitive people |
| 101-200 | Moderate | `#ff9933` | Breathing discomfort to people with lung/heart disease, children, older adults |
| 201-300 | Poor | `#cc0033` | Breathing discomfort on prolonged exposure |
| 301-400 | Very Poor | `#660099` | Respiratory illness on prolonged exposure |
| 401-500 | Severe | `#7e0023` | Serious health impacts, affects healthy population |

### Consequences

**Positive:**
- Builds trust with Indian user base by matching government standards
- Health advisories are contextually appropriate for India
- Clear product differentiation from international apps using EPA-only
- EPA toggle adds value for a secondary user segment

**Negative:**
- Must implement CPCB breakpoint tables from scratch (less documented than EPA online)
- External API data often comes in EPA format — must recalculate using raw concentrations
- Must handle 8 pollutants instead of 6 (NH₃ and Pb are rarely reported by APIs)
- Dual-standard support increases testing surface

### Risks

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| CPCB breakpoint implementation error | Medium | Critical | Extensive unit tests with known AQI values from CPCB website; cross-validate with SAFAR |
| NH₃ and Pb data unavailable from APIs | High | Low | Calculate AQI from available pollutants; note missing pollutants in UI |
| CPCB updates breakpoints | Very Low | Medium | Implement breakpoints as configuration, not hardcoded; monitor CPCB publications |

---

## ADR-013: Server-Side Only Gemini Integration

**Status:** Accepted
**Date:** 2024-11-23

### Context

VAYURA integrates Google Gemini 2.0 Flash for generating health advisories. The integration involves sending AQI data, weather context, and user health profiles to the Gemini API and receiving structured advisory responses. A key design decision is whether Gemini API calls should originate from the client (browser) or the server (BFF/API route).

### Options Considered

| Option | Pros | Cons |
|---|---|---|
| **Server-side only** | API key never exposed to client; full control over prompts (prevents prompt injection); response caching in Redis; cost control (rate limit at server); output validation before serving; can aggregate/enrich prompts with database data; audit logging of all Gemini calls | Additional latency (client → server → Gemini → server → client); server becomes a bottleneck; slightly more complex architecture |
| **Client-side SDK** | Lower latency (direct to Gemini); simpler architecture; reduces server load; streaming responses direct to UI | API key exposed in browser (even if restricted, risk of abuse); users can inject prompts via DevTools; no server-side caching; no cost control; can't validate output before display; can't enrich prompts with server data; usage-based billing with no server-side throttle |
| **Mixed (server for sensitive, client for non-sensitive)** | Flexible; can use client for low-risk features and server for sensitive ones; best of both approaches | Complex to reason about which calls go where; API key still exposed for client calls; inconsistent caching strategy; harder to monitor/audit; confusing for developers |

### Decision

**All Gemini API calls are made server-side only**, through Next.js API routes in the BFF layer. The Gemini API key is exclusively a server-side environment variable and never reaches the client.

### Rationale

1. **API Key Security:** Exposing the Gemini API key in client-side JavaScript (even with API restrictions) allows anyone to extract it and make unauthorized calls, consuming VAYURA's quota and generating cost. Server-side calls keep the key in `process.env.GEMINI_API_KEY`, accessible only to the backend.

2. **Prompt Injection Protection:** If Gemini calls originated from the client, users could modify the prompt via browser DevTools to bypass safety instructions, inject harmful content, or extract the system prompt. Server-side control ensures the prompt template is immutable.

3. **Response Caching:** Advisories for the same AQI category and health profile are cacheable. The server can check Redis (ADR-005) before making a Gemini call:
   ```typescript
   const cacheKey = `advisory:${aqiCategory}:${healthProfileHash}`;
   const cached = await redis.get(cacheKey);
   if (cached) return JSON.parse(cached);

   const advisory = await generateAdvisory(aqiData, healthProfile);
   await redis.set(cacheKey, JSON.stringify(advisory), { ex: 3600 }); // 1 hour TTL
   return advisory;
   ```

4. **Cost Control:** Server-side rate limiting (via `@upstash/ratelimit`) ensures no single user can trigger excessive Gemini calls. Combined with caching, actual Gemini API calls are a fraction of user requests.

5. **Output Validation:** Before sending the advisory to the client, the server validates the Gemini response against the expected schema (via Zod), strips any unexpected content, and applies content safety checks. This prevents malformed or harmful output from reaching users.

### Consequences

**Positive:**
- Complete API key security
- Full prompt control and injection prevention
- Response caching reduces Gemini API costs by 80-90%
- Server-side rate limiting prevents abuse
- Output validation ensures safe, well-structured responses
- Audit logging of all Gemini interactions

**Negative:**
- Additional latency: client → BFF → Gemini → BFF → client adds ~50-100ms of network overhead
- Server is a single point of failure for Gemini features (mitigated by fallback to deterministic templates)
- Cannot use Gemini's streaming mode directly to the client (must SSE from BFF if streaming is desired)

### Risks

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| BFF becomes bottleneck | Low | Medium | Aggressive caching; Vercel serverless scales automatically |
| Gemini latency + BFF latency = slow UX | Medium | Medium | Show AQI data immediately; load advisory asynchronously; cache reduces most calls to 0ms |
| BFF outage cuts off advisory feature | Low | Medium | Fallback to deterministic advisory templates based on AQI category (no Gemini needed) |

---

## ADR-014: Data Source Fallback Strategy

**Status:** Requires Human Approval
**Date:** 2024-11-23

### Context

VAYURA depends on external APIs for real-time AQI data. No single API provides reliable, comprehensive coverage for all Indian cities with guaranteed uptime. API outages, rate limit exhaustion, incomplete coverage for smaller cities, and data quality issues are real risks. A fallback strategy ensures the user always sees some AQI data, even if the primary source is unavailable.

### Options Considered

| Option | Pros | Cons |
|---|---|---|
| **Single source** | Simplest implementation; no data reconciliation needed; consistent data quality; minimal API management | Single point of failure; if the API goes down, VAYURA shows nothing; coverage gaps in smaller cities; rate limit exhaustion kills the entire app |
| **Multi-source with prioritized fallback** | Redundancy — if primary fails, secondary kicks in; broader geographic coverage (different sources cover different stations); can compare sources for data quality validation | Increased complexity; different APIs return data in different formats (normalization needed); may show inconsistent data if sources disagree; more API keys to manage; more external dependencies |
| **Multi-source with consensus** | Most accurate — average or median across sources reduces noise; can detect anomalous readings by comparing sources; highest data quality | Very complex; requires real-time data from multiple sources simultaneously (more API calls); consensus logic is non-trivial; slower (waits for all sources); overkill for MVP |

### Decision

**Multi-source with prioritized fallback chain:**

```
Priority 1: OpenWeatherMap Air Pollution API (primary)
Priority 2: AQICN (World Air Quality Index) API
Priority 3: Open-Meteo Air Quality API (no API key required)
Priority 4: Cached data from Redis/PostgreSQL (last known good reading)
Priority 5: Deterministic "data unavailable" state with general advisory
```

### Rationale

1. **OpenWeatherMap as Primary:** Provides current and forecast AQI data for any lat/lon coordinate. Good Indian coverage. API returns raw pollutant concentrations (PM2.5, PM10, NO₂, SO₂, CO, O₃) which allows CPCB AQI recalculation (ADR-012). Free tier allows 1,000 calls/day, sufficient for MVP with caching.

2. **AQICN as Secondary:** The World Air Quality Index project aggregates data from CPCB monitoring stations directly. Provides station-level data for Indian cities. Requires API token (free). Covers stations that OpenWeatherMap may not.

3. **Open-Meteo as Tertiary:** Completely free, no API key required. Provides modeled air quality data (not station-based) for any location globally. Lower accuracy than station data but always available. Useful as a fallback when both OWM and AQICN are down.

4. **Cached Data as Quaternary:** Redis (ADR-005) stores the last successful reading for each location with extended TTLs. If all APIs fail, the most recent cached reading is shown with a "Last updated X minutes ago" indicator.

5. **Graceful Degradation:** If even cached data is unavailable (new location, Redis outage), the UI shows a "data unavailable" state with a general health advisory (deterministic, no Gemini call needed).

### Fallback Decision Logic

```typescript
async function getAQIData(lat: number, lon: number): Promise<AQIResult> {
  // 1. Try primary source
  const owm = await tryOpenWeatherMap(lat, lon);
  if (owm.success) return { data: owm.data, source: 'openweathermap', fresh: true };

  // 2. Try secondary source
  const aqicn = await tryAQICN(lat, lon);
  if (aqicn.success) return { data: aqicn.data, source: 'aqicn', fresh: true };

  // 3. Try tertiary source (always available, modeled data)
  const openmeteo = await tryOpenMeteo(lat, lon);
  if (openmeteo.success) return { data: openmeteo.data, source: 'open-meteo', fresh: true };

  // 4. Try cached data
  const cached = await getCachedAQI(lat, lon);
  if (cached) return { data: cached.data, source: cached.source, fresh: false, cachedAt: cached.timestamp };

  // 5. Data unavailable
  return { data: null, source: 'none', fresh: false };
}
```

### Consequences

**Positive:**
- High availability — users almost always see AQI data
- Broader coverage — different sources cover different stations
- Graceful degradation — clear UX for each fallback level
- Data quality improvement — can cross-validate between sources

**Negative:**
- Increased complexity — normalization layer for each API's response format
- Multiple API keys to manage (OWM, AQICN)
- Data inconsistency — different sources may report different AQI values for the same location
- More external dependencies to monitor
- API key procurement requires budget decisions

> [!WARNING]
> **This ADR requires human approval.** The specific API key procurement (free vs. paid tiers for each source) depends on the team's budget and expected usage. OpenWeatherMap's paid tiers ($40-$180/month) provide higher rate limits. This decision must be made before implementation begins.

### Risks

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Primary API key procurement delayed | Medium | High | Start with Open-Meteo (no key needed); add OWM and AQICN as keys are obtained |
| Data inconsistency between sources | Medium | Medium | Show data source attribution in UI; normalize to CPCB scale from raw concentrations |
| API pricing changes | Low | Medium | Abstraction layer allows swapping sources; Open-Meteo is always free as backstop |
| Rate limits exhausted on all paid sources | Low | Medium | Aggressive caching (15-30 min TTL); queue requests; implement backoff |

---

## ADR-015: Deployment Architecture (Vercel + Railway)

**Status:** Accepted
**Date:** 2024-11-23

### Context

VAYURA has two distinct runtime requirements:
1. **Next.js Application:** Serves the web frontend and BFF API routes. Benefits from edge deployment, serverless scaling, and CDN distribution. Deployment should be zero-config from `git push`.
2. **Express.js Microservice:** Runs background jobs — scheduled AQI data fetching (cron), alert evaluation (checking if any user's threshold is exceeded), and data cleanup. These jobs require persistent execution (not serverless — a cron job can't start from an HTTP request on Vercel's free tier).

### Options Considered

| Option | Pros | Cons |
|---|---|---|
| **Vercel only** | Single deployment target; zero config for Next.js; edge functions; preview deployments; analytics; integrated with Turborepo | Vercel serverless functions can't run persistent cron jobs (Vercel Cron has limitations on free tier — max 1/day for Hobby); no always-on process; function duration limits (10s on Hobby); cold starts |
| **AWS (ECS/Lambda/etc.)** | Most flexibility; any runtime; full control; autoscaling; global infrastructure | Complex setup (IAM, VPC, CloudFormation/Terraform); expensive for small projects; massive operational overhead; overkill for MVP; no preview deployments without additional tooling |
| **GCP (Cloud Run/App Engine)** | Good serverless options; Cloud Scheduler for cron; global infrastructure; Google ecosystem | Similar complexity to AWS for initial setup; Cloud Run cold starts; IAM configuration; pricing hard to predict; overkill for MVP |
| **Railway only** | Simple deployment; supports cron jobs; Docker-based (runs anything); affordable ($5/month base); good DX; integrated PostgreSQL and Redis (though we use external) | No edge functions; no built-in preview deployments; no CDN (must add separately); Next.js deployment not as optimized as Vercel; smaller community |
| **Self-hosted (VPS)** | Cheapest at scale; full control; no vendor lock-in; can run anything; Docker Compose for easy setup | Must manage server, security patches, SSL, monitoring, scaling; single point of failure; no auto-scaling; significant operational burden; no preview deployments |

### Decision

**Vercel** for the Next.js frontend and BFF, **Railway** (or Render as equivalent alternative) for the Express.js background microservice.

### Rationale

1. **Vercel for Next.js:** Vercel is the creator and maintainer of Next.js. Their deployment platform is purpose-built for Next.js with automatic optimizations: edge middleware, ISR, image optimization, build caching, and preview deployments. The Hobby (free) tier provides 100GB bandwidth, 100 hours serverless function execution, and automatic SSL — sufficient for MVP.

2. **Railway for Background Jobs:** The Express microservice runs scheduled tasks that require persistent execution:
   - `*/30 * * * *` — Fetch AQI data for all saved user locations every 30 minutes
   - `*/15 * * * *` — Evaluate alert thresholds and send notifications
   - `0 2 * * *` — Nightly data cleanup and aggregation

   These cron jobs need an always-on process, which Vercel's serverless architecture doesn't support on the free tier. Railway's $5/month Starter plan provides 8GB RAM, 8 vCPU, and always-on containers.

3. **Separation of Concerns:** The Next.js app handles request/response (user-facing), while Express handles background processing (system-facing). This separation means a background job crash doesn't affect frontend availability.

### Architecture Diagram

```
                    ┌─────────────────────────────────────────┐
                    │                 Vercel                    │
                    │                                          │
  User ──────────► │  Next.js App (App Router)                │
                    │  ├── Pages (SSR/ISR/Static)              │
                    │  ├── API Routes (BFF)                    │
                    │  │   ├── /api/aqi/* ──────► External APIs │
                    │  │   ├── /api/advisory/* ──► Gemini API  │
                    │  │   └── /api/user/* ──────► Supabase    │
                    │  └── Middleware (auth, rate limit)        │
                    └─────────────────────────────────────────┘
                                       │
                                       │ Shared: Supabase (DB), Upstash (Redis)
                                       │
                    ┌─────────────────────────────────────────┐
                    │              Railway / Render             │
                    │                                          │
                    │  Express.js Microservice                 │
                    │  ├── Cron: Fetch AQI data (*/30 * * * *) │
                    │  ├── Cron: Evaluate alerts (*/15 * * * *)│
                    │  ├── Cron: Nightly cleanup (0 2 * * *)   │
                    │  └── Queue processor (future)            │
                    └─────────────────────────────────────────┘
```

### Consequences

**Positive:**
- Best-in-class Next.js deployment via Vercel
- Preview deployments for every PR enable stakeholder feedback
- Background jobs run reliably on Railway's always-on containers
- Each system can scale independently
- Clear separation of user-facing vs system-facing workloads

**Negative:**
- Two deployment targets increase operational complexity
- Must coordinate deployments when shared package changes affect both
- Railway adds $5/month cost (Vercel free tier covers frontend)
- Two different logging/monitoring systems (mitigated by Sentry for both — ADR not shown)

### Risks

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Vercel free tier limits reached | Medium | Medium | Monitor usage; upgrade to Pro ($20/month) when needed; alert on 80% usage |
| Railway outage stops background jobs | Low | Medium | Missed cron runs caught by next iteration; AQI data staleness alert; can migrate to Render quickly |
| Deployment coordination failure | Medium | Low | CI/CD pipeline deploys both from same commit; shared packages versioned in monorepo |

---

## ADR-016: PWA-First Mobile Strategy

**Status:** Accepted
**Date:** 2024-11-23

### Context

VAYURA's target users are predominantly mobile users in India. Android commands over 95% of the Indian smartphone market, with many users on budget devices with limited storage (16-32GB). App Store discovery is dominated by established players. The question is whether VAYURA should invest in native mobile apps, a Progressive Web App (PWA), or both.

### Options Considered

| Option | Pros | Cons |
|---|---|---|
| **Progressive Web App (PWA)** | Single codebase (web = mobile); no app store dependency (direct URL access); installable on Android via "Add to Home Screen" (looks like native); offline support via Service Worker; push notifications (supported on Android); smaller install size (< 1MB vs 50-200MB for native); instant updates (no app store review); lower development cost; works on any browser | iOS support limited (no push until iOS 16.4, some PWA restrictions); no access to some native APIs (Bluetooth, NFC); less discoverable than app store listing; "not a real app" perception; limited background processing; no native widgets |
| **React Native** | Native performance; true native UI components; access to all device APIs; app store distribution; push notifications on all platforms; Expo simplifies development; can share some logic with web via React | Two codebases (web + mobile); React Native expertise needed; app store review/approval delays; binary size (50-100MB minimum); debugging is harder; native module linking complexity; must maintain two deployment pipelines; doubles development effort for a small team |
| **Flutter** | Excellent UI performance; single codebase for iOS + Android; Material Design looks native on Android; growing ecosystem; Dart is easy to learn; good developer tools | Completely different language (Dart) from web codebase (TypeScript); no code sharing with Next.js; must learn new framework; larger binary size; smaller ecosystem than React; three codebases (web + Flutter) |
| **Native iOS/Android** | Best performance; full platform API access; best UX; app store visibility; native push notifications | Two completely separate codebases (Swift/Kotlin); highest development cost; longest time to market; requires specialized developers; app store review delays; must maintain three codebases (web + iOS + Android) |
| **Responsive web only** | Simplest approach; zero additional work; works everywhere; no installation | Not installable; no push notifications (without PWA); no offline support; no home screen icon; perceived as "just a website" |

### Decision

**Progressive Web App (PWA)** as the primary mobile strategy, with native app development deferred until proven user demand warrants it.

### Rationale

1. **Android Dominance in India:** Over 95% of Indian smartphones run Android, which has excellent PWA support. PWAs installed via Chrome's "Add to Home Screen" appear in the app drawer, have their own splash screen, run in standalone mode (no browser chrome), and support push notifications. The experience is nearly indistinguishable from a native app.

2. **Low Storage Footprint:** A PWA's install footprint is typically under 1MB (cached HTML/CSS/JS), compared to 50-200MB for a React Native or native app. Indian budget phones with 16-32GB storage are often critically low on space. Users are more likely to "install" a lightweight PWA than download a heavy native app.

3. **No App Store Dependency:** App store listing requires Apple Developer ($99/year) and Google Play ($25 one-time) accounts, review processes (delays updates), and adherence to platform-specific policies. A PWA is accessible via URL immediately — users can be onboarded via WhatsApp share links, QR codes, or social media.

4. **Instant Updates:** PWA updates are deployed via Vercel and immediately available to all users on next visit. No app store review, no staged rollouts, no users stuck on old versions. This enables rapid iteration critical for MVP development.

5. **Offline Support:** Service Workers can cache the AQI dashboard, last known readings, and advisory templates for offline access. Users in areas with intermittent connectivity can still view their last cached data.

6. **Single Codebase:** The Next.js web application IS the mobile application. No separate mobile codebase, no separate CI/CD pipeline, no separate deployment. This is critical for a small team building an MVP.

### Implementation Plan

```json
// next.config.js — PWA configuration via next-pwa
const withPWA = require('next-pwa')({
  dest: 'public',
  register: true,
  skipWaiting: true,
  disable: process.env.NODE_ENV === 'development',
  runtimeCaching: [
    {
      urlPattern: /^https:\/\/api\.openweathermap\.org\/.*/i,
      handler: 'StaleWhileRevalidate',
      options: { cacheName: 'aqi-api-cache', expiration: { maxAgeSeconds: 1800 } },
    },
  ],
});
```

### Consequences

**Positive:**
- Single codebase for web and mobile
- Sub-1MB install footprint ideal for Indian market
- No app store fees, delays, or policies
- Instant updates via Vercel deployment
- Offline capability via Service Worker
- Push notifications on Android (Chrome, Edge)

**Negative:**
- iOS PWA support is limited (improving but still behind Android)
- Cannot access some native APIs (Bluetooth, NFC, advanced sensors)
- No app store discoverability (must drive traffic via marketing)
- "Add to Home Screen" is a manual step — users must be prompted
- Background sync is limited compared to native apps
- No native widgets or deep OS integration

### Risks

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Users don't understand "Add to Home Screen" | High | Medium | Implement install prompt banner; in-app tutorial; WhatsApp share with deep link |
| iOS users have degraded experience | Medium | Medium | iOS PWA support improving in each release; most Indian users on Android; monitor iOS market share |
| Push notification permission denied | Medium | Low | Ask at contextually appropriate time (not on first visit); explain value before requesting |

---

## ADR-017: Testing Framework Selection

**Status:** Accepted
**Date:** 2024-11-23

### Context

VAYURA requires a comprehensive testing strategy covering:
- **Unit tests:** AQI calculation engine (correctness is critical — wrong AQI = wrong health advice), utility functions, Zod schema validation, and React component logic
- **Integration tests:** API route handlers, database interactions, Gemini response processing
- **End-to-end tests:** User flows (search location → view AQI → read advisory → save location), authentication flows, map interactions
- **API tests:** BFF endpoints, request/response validation, error handling

The testing tools must support TypeScript natively, work with ES modules, integrate with CI/CD (GitHub Actions), and have fast execution times for developer feedback loops.

### Options Considered

#### Unit/Integration Test Runner

| Option | Pros | Cons |
|---|---|---|
| **Vitest** | Vite-native (fast HMR and watch mode); native TypeScript support (no ts-jest); native ESM support; Jest-compatible API (easy migration); in-source testing; built-in coverage (c8/istanbul); concurrent test execution; snapshot testing; workspace support for monorepos; under active development | Newer than Jest (fewer tutorials); some Jest plugins may not work; less battle-tested in production at massive scale |
| **Jest** | Most popular test runner; huge ecosystem; extensive documentation; widely understood; create-react-app default; many plugins and integrations; excellent TypeScript support via ts-jest | Slower than Vitest (CommonJS-based); ESM support is experimental and unreliable; ts-jest adds compilation overhead; configuration for monorepos is complex; heavier setup; Node.js-centric (not Vite-aware) |

#### E2E Test Framework

| Option | Pros | Cons |
|---|---|---|
| **Playwright** | Multi-browser (Chromium, Firefox, WebKit) out of the box; auto-wait (no explicit waits needed); built-in assertions; parallel execution; trace viewer for debugging; codegen (record tests by clicking); network interception; mobile viewport testing; maintained by Microsoft; fast execution | Slightly steeper learning curve than Cypress; less established in React ecosystem; debugging requires trace files (not live browser) |
| **Cypress** | Interactive test runner (see tests run in browser); excellent DX for debugging; large community; Component Testing mode; great documentation; dashboard for CI results | Only Chromium-based browsers (no Firefox/WebKit); no native multi-tab support; slower than Playwright; paid dashboard for CI features; Node.js access limited (runs in browser); no native mobile browser testing |

#### API Test Framework

| Option | Pros | Cons |
|---|---|---|
| **Supertest** | Lightweight; works with any HTTP server (Express, Next.js); chainable assertions; well-documented; small API surface; works with Vitest | No built-in schema validation (use Zod separately); synchronous-only assertions (must `await`); less feature-rich than Pactum |
| **Pactum** | Built-in schema validation; request/response logging; mock server; data templates; comprehensive API testing features | Heavier dependency; less widely used; more API surface to learn; overkill for MVP API testing needs |

### Decision

- **Unit/Integration Tests:** Vitest
- **E2E Tests:** Playwright
- **API Tests:** Supertest (with Vitest as the runner)
- **Component Tests:** React Testing Library (with Vitest as the runner)

### Rationale

1. **Vitest over Jest:** Vitest shares Vite's transform pipeline, providing native TypeScript and ESM support without additional configuration. In a Turborepo monorepo with multiple packages, Vitest's workspace feature allows a single configuration to run tests across all packages. Speed matters for developer feedback — Vitest's watch mode re-runs only affected tests in milliseconds.

2. **Playwright over Cypress:** VAYURA's PWA features (offline mode, service worker, install prompt) require testing across browsers. Playwright's multi-browser support (Chromium, Firefox, WebKit) ensures PWA features work consistently. Auto-wait eliminates flaky tests caused by race conditions. Playwright's codegen tool accelerates E2E test creation.

3. **Supertest for API Tests:** Lightweight and focused. Tests BFF endpoints by spawning a test server and making real HTTP requests. Combined with Zod schema validation (ADR-002), Supertest verifies both response structure and content:
   ```typescript
   describe('GET /api/aqi', () => {
     it('returns valid AQI data for a known location', async () => {
       const response = await supertest(app)
         .get('/api/aqi?lat=28.7041&lon=77.1025')
         .expect(200);

       const parsed = AQIResponseSchema.safeParse(response.body);
       expect(parsed.success).toBe(true);
       expect(parsed.data?.aqi).toBeGreaterThanOrEqual(0);
       expect(parsed.data?.aqi).toBeLessThanOrEqual(500);
     });
   });
   ```

4. **React Testing Library:** Tests React components by simulating user behavior (click, type, navigate) rather than testing implementation details (state, props, internal methods). This aligns with VAYURA's user-centric design philosophy.

### Test Coverage Targets

| Package | Target Coverage | Critical Paths |
|---|---|---|
| `packages/aqi-engine` | 100% line coverage | Breakpoint interpolation, all 8 CPCB pollutants, edge cases (0, 500, boundary values) |
| `apps/web` API routes | 90% line coverage | AQI fetching, advisory generation, auth middleware, error handling |
| `apps/web` components | 80% line coverage | Dashboard, AQI card, advisory display, search, settings |
| `apps/api` cron jobs | 90% line coverage | Data fetching, alert evaluation, error recovery |
| E2E flows | 100% critical paths | Search → view AQI → advisory; login → save location → alert setup |

### Consequences

**Positive:**
- Fast unit test feedback loop with Vitest (millisecond re-runs)
- Cross-browser E2E confidence with Playwright
- Native TypeScript and ESM support (no transpilation overhead)
- Comprehensive testing pyramid: unit → integration → API → E2E
- 100% coverage target for AQI calculations ensures health advisory accuracy

**Negative:**
- Multiple test tools to learn and maintain (Vitest, Playwright, Supertest, RTL)
- Playwright E2E tests are slower than unit tests (expected)
- E2E tests require a running application (adds CI complexity)
- 100% coverage for aqi-engine requires extensive test data preparation

### Risks

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| E2E test flakiness | Medium | Medium | Use Playwright's auto-wait; avoid hardcoded timeouts; retry failed tests once in CI |
| Test suite becomes slow | Medium | Low | Vitest's watch mode for dev; parallelize in CI; only run E2E on PR merge (not every commit) |
| Coverage targets not met | Medium | Low | Enforce coverage gates in CI (fail build if aqi-engine drops below 100%) |

---

## Decisions Requiring Human Approval

The following decisions cannot be made by the engineering team alone and require input from product leadership, legal, or business stakeholders.

> [!CAUTION]
> These items are **blocking** for their respective features. Each should be resolved before the related implementation sprint begins.

### 1. API Key Procurement Budget (ADR-014)

**Question:** Which paid API tiers should VAYURA register for?

| API | Free Tier | Paid Tier | Decision Needed |
|---|---|---|---|
| OpenWeatherMap | 1,000 calls/day | $40/month (60 calls/min) | Is 1K/day sufficient with caching? |
| AQICN | 1,000 calls/day | Contact for pricing | Register for free token immediately |
| Open-Meteo | Unlimited (non-commercial) | €15/month (commercial) | Is MVP commercial use? |
| Google Gemini API | 15 RPM (free) | Pay-per-token | Apply for quota increase? |

**Impact:** Directly affects data availability and reliability.
**Deadline:** Before Sprint 2 (data integration sprint).

### 2. Domain Name Selection

**Question:** What production domain should VAYURA use?

**Candidates to evaluate:** `vayura.com`, `vayura.in`, `vayura.app`, `getvayura.com`

**Impact:** Affects SEO, branding, and SSL certificate.
**Deadline:** Before production deployment.

### 3. Supabase Plan Selection

**Question:** Free tier vs Pro ($25/month) for production?

**Considerations:**
- Free tier: 500MB database, shared compute, no daily backups
- Pro tier: 8GB database, dedicated compute, daily backups, 7-day point-in-time recovery

**Impact:** Data safety and performance in production.
**Deadline:** Before production deployment with real user data.

### 4. Gemini API Quota

**Question:** Should VAYURA apply for increased Gemini API quota?

**Considerations:**
- Free tier: 15 RPM (requests per minute) for Gemini 2.0 Flash
- With caching, actual Gemini calls may be ~5-10% of user requests
- Quota increase request requires a Google Cloud project and billing account

**Impact:** Advisory generation capacity under load.
**Deadline:** Before user-facing launch.

### 5. Privacy Policy and Terms of Service

**Question:** Who drafts the legal documents?

**Considerations:**
- VAYURA collects location data, health profiles, and email addresses
- Indian data protection laws (Digital Personal Data Protection Act, 2023) apply
- Must disclose GenAI usage in health advisories
- Must clarify data retention and deletion policies

**Impact:** Legal compliance. Required before collecting any user data.
**Deadline:** Before user registration is enabled.

### 6. Health Advisory Disclaimer Text

**Question:** What legal disclaimer must accompany Gemini-generated health advisories?

**Recommended minimum:**
> "These advisories are AI-generated based on current air quality data and are for informational purposes only. They do not constitute medical advice. Consult a healthcare professional for personalized health guidance."

**Considerations:**
- Gemini should never diagnose or prescribe
- Disclaimer must be visible (not hidden in footer)
- May need regional language translations (Hindi, Marathi, Tamil, etc.)

**Impact:** Legal liability for health-related content.
**Deadline:** Before advisory feature is launched.

### 7. CPCB Data Access Strategy

**Question:** How should VAYURA access official CPCB monitoring station data?

**Options:**
1. **Official partnership:** Apply to CPCB for data access API (slow, bureaucratic, but most legitimate)
2. **Third-party APIs:** Use AQICN/OpenWeatherMap which aggregate CPCB data (faster, but indirect)
3. **Web scraping:** Scrape CPCB/SAFAR websites (legally questionable, fragile, ethically dubious)

**Recommendation:** Start with option 2 (third-party APIs) for MVP. Pursue option 1 (official partnership) in parallel for long-term legitimacy.

**Impact:** Data accuracy, legal standing, and product credibility.
**Deadline:** Before marketing VAYURA as using "official CPCB data."

### 8. Monetization Strategy Timeline

**Question:** When should VAYURA introduce paid features?

**Considerations:**
- MVP must be free to build user base
- Potential paid features: extended historical data, multi-city monitoring, API access, ad-free experience
- Freemium model recommended — core AQI + advisory always free
- Indian users are price-sensitive — pricing must reflect market

**Impact:** Architecture must support feature gating (but no payment infrastructure needed for MVP).
**Deadline:** Post-MVP, before scaling marketing spend.

---

## Decision Log Summary

| ADR | Title | Status | Category |
|---|---|---|---|
| ADR-001 | Next.js as Frontend Framework | ✅ Accepted | Frontend |
| ADR-002 | TypeScript-First Architecture | ✅ Accepted | Architecture |
| ADR-003 | Monorepo with Turborepo | ✅ Accepted | Architecture |
| ADR-004 | PostgreSQL via Supabase | ✅ Accepted | Database |
| ADR-005 | Redis via Upstash | ✅ Accepted | Infrastructure |
| ADR-006 | Gemini 2.0 Flash for GenAI | ✅ Accepted | AI/ML |
| ADR-007 | Zustand for Client State | ✅ Accepted | Frontend |
| ADR-008 | React Query for Server State | ✅ Accepted | Frontend |
| ADR-009 | NextAuth.js for Authentication | ✅ Accepted | Security |
| ADR-010 | Leaflet.js for Maps | ✅ Accepted | Frontend |
| ADR-011 | Recharts for Data Visualization | ✅ Accepted | Frontend |
| ADR-012 | CPCB AQI as Primary Standard | ✅ Accepted | Domain Logic |
| ADR-013 | Server-Side Only Gemini Integration | ✅ Accepted | Security/AI |
| ADR-014 | Data Source Fallback Strategy | ⏳ Requires Human Approval | Data |
| ADR-015 | Deployment Architecture (Vercel + Railway) | ✅ Accepted | Infrastructure |
| ADR-016 | PWA-First Mobile Strategy | ✅ Accepted | Mobile |
| ADR-017 | Testing Framework Selection | ✅ Accepted | Quality |

---

> **Document Version:** 1.0
> **Next Review Date:** 2025-02-23 (quarterly review)
> **Process:** To propose a new ADR, create ADR-0XX in draft status and submit for team review. Accepted ADRs are immutable — to change a decision, create a new ADR that supersedes the original.
