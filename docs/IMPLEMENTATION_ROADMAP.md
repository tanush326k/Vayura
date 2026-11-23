# VAYURA — Implementation Roadmap

> **Actionable sprint plan from zero to deployed MVP in 21 days, plus post-MVP features through Day 35.**

---

## Table of Contents

- [Overview](#overview)
- [Phase 0 — Foundation (Days 1–3)](#phase-0--foundation-days-13)
- [Phase 1 — Core AQI Engine (Days 4–7)](#phase-1--core-aqi-engine-days-47)
- [Phase 2 — Dashboard Frontend (Days 8–12)](#phase-2--dashboard-frontend-days-812)
- [Phase 3 — Gemini Integration + Health Advisory (Days 13–17)](#phase-3--gemini-integration--health-advisory-days-1317)
- [Phase 4 — MVP Polish (Days 18–21)](#phase-4--mvp-polish-days-1821)
- [Phase 5 — Post-MVP Features (Days 22–35)](#phase-5--post-mvp-features-days-2235)
- [Milestone Checklist](#milestone-checklist)
- [Dependencies & Blockers](#dependencies--blockers)
- [Definition of Done per Feature](#definition-of-done-per-feature)
- [Risk Register](#risk-register)

---

## Overview

| Attribute | Value |
| :--- | :--- |
| **Total Duration** | 35 working days (7 weeks) |
| **MVP Deadline** | Day 21 |
| **Team Size** | Solo developer / small team |
| **Methodology** | Day-level sprints with daily deliverables |
| **Source Control** | Git + GitHub (feature branches, squash merges) |
| **Deployment** | Vercel (Next.js frontend) + Railway/Render (Express microservice) |
| **Monorepo** | Turborepo |

### Feature → Phase Mapping

| Feature | ID | Phase | Days |
| :--- | :--- | :--- | :--- |
| AQI Dashboard | F1 | Phase 1–2 | 4–12 |
| AQI Forecast | F2 | Phase 1–2 | 7, 10 |
| Health Advisory | F3 | Phase 3 | 13–17 |
| Household Profile | F4 | Phase 3 | 15–16 |
| Activity Planner | F5 | Phase 3 | 16–17 |
| Indoor Air Quality Guide | F6 | Phase 5 | 22–24 |
| Community Map | F7 | Phase 5 | 25–28 |
| School/Workplace Alerts | F8 | Phase 5 | 29–31 |
| Impact Calculator | F9 | Phase 5 | 32–33 |
| Historical Trends | F10 | Phase 5 | 34–35 |

---

## Phase 0 — Foundation (Days 1–3)

> **Goal:** Every developer can clone, install, run, test, and deploy a skeleton app within minutes.

---

### Day 1 — Monorepo, Tooling & First Test

**Morning: Monorepo Bootstrap**

1. **Initialize Turborepo monorepo:**
   ```bash
   npx create-turbo@latest vayura --example basic
   ```
2. **Create workspace structure:**
   ```
   vayura/
   ├── apps/
   │   ├── web/              # Next.js 14+ (App Router)
   │   └── worker/           # Express.js microservice (future background jobs)
   ├── packages/
   │   ├── aqi-engine/       # Pure TS: AQI calculations, breakpoints, formulas
   │   ├── types/            # Shared TypeScript interfaces & Zod schemas
   │   ├── eslint-config/    # Shared ESLint configuration
   │   └── tsconfig/         # Shared tsconfig.json base files
   ├── turbo.json
   ├── package.json
   ├── .gitignore
   ├── .env.example
   └── README.md
   ```
3. **Configure `turbo.json` pipelines:**
   ```jsonc
   {
     "pipeline": {
       "build": { "dependsOn": ["^build"], "outputs": [".next/**", "dist/**"] },
       "dev": { "cache": false, "persistent": true },
       "lint": {},
       "typecheck": {},
       "test": { "dependsOn": ["^build"] },
       "test:e2e": { "dependsOn": ["build"] }
     }
   }
   ```
4. **Configure TypeScript** (`packages/tsconfig/base.json`):
   - `strict: true`, `noUncheckedIndexedAccess: true`, `exactOptionalPropertyTypes: true`
   - `moduleResolution: "bundler"`, `target: "ES2022"`
5. **Configure ESLint** (`packages/eslint-config/`):
   - Extends `eslint:recommended`, `@typescript-eslint/recommended`, `next/core-web-vitals`
   - Add `eslint-plugin-import` for import ordering
6. **Configure Prettier** (`.prettierrc`):
   ```json
   { "semi": true, "singleQuote": true, "trailingComma": "all", "printWidth": 100, "tabWidth": 2 }
   ```

**Afternoon: Next.js + UI Foundation**

7. **Initialize Next.js 14+ in `apps/web/`:**
   ```bash
   npx create-next-app@latest apps/web --typescript --tailwind --eslint --app --src-dir
   ```
   - Confirm App Router (`app/` directory structure)
   - Confirm `src/` directory usage for clean separation
8. **Install and configure Tailwind CSS:**
   - Extend `tailwind.config.ts` with VAYURA design tokens:
     ```ts
     // AQI color palette — matches CPCB categories exactly
     colors: {
       aqi: {
         good: '#009966',          // 0–50
         satisfactory: '#58A637',  // 51–100
         moderate: '#FFDE33',      // 101–200
         poor: '#FF9933',          // 201–300
         'very-poor': '#CC0033',   // 301–400
         severe: '#990000',        // 401–500
       }
     }
     ```
   - Add `darkMode: 'class'` for future dark mode support
9. **Install shadcn/ui:**
   ```bash
   npx shadcn-ui@latest init
   ```
   - Choose `New York` style, `Zinc` base color, CSS variables: `yes`
   - Install initial components: `button`, `card`, `input`, `badge`, `skeleton`, `toast`
10. **Set up Vitest in `packages/aqi-engine/`:**
    ```bash
    npm install -D vitest @vitest/coverage-v8
    ```
    - Configure `vitest.config.ts` with TypeScript path aliases
    - Add `test` script to `package.json`

**Evening: First Package + First Test**

11. **Scaffold `packages/aqi-engine/`:**
    ```
    packages/aqi-engine/
    ├── src/
    │   ├── index.ts
    │   ├── cpcb.ts           # CPCB AQI calculation
    │   ├── epa.ts            # EPA AQI calculation
    │   ├── breakpoints.ts    # Pollutant breakpoint tables
    │   └── types.ts          # Internal types
    ├── __tests__/
    │   └── cpcb.test.ts      # First test file
    ├── package.json
    ├── tsconfig.json
    └── vitest.config.ts
    ```
12. **Scaffold `packages/types/`:**
    ```ts
    // packages/types/src/aqi.ts
    export interface NormalizedAQIData {
      aqi: number;
      category: AQICategory;
      dominantPollutant: Pollutant;
      pollutants: PollutantReading[];
      source: DataSource;
      dataType: 'OBSERVED' | 'FORECAST';
      timestamp: string;         // ISO 8601
      location: GeoLocation;
      attribution: string;
    }
    ```
13. **Write first test** — CPCB sub-index calculation:
    ```ts
    // packages/aqi-engine/__tests__/cpcb.test.ts
    import { describe, it, expect } from 'vitest';
    import { calculateSubIndex } from '../src/cpcb';

    describe('CPCB Sub-Index Calculation', () => {
      it('calculates PM2.5 sub-index for "Good" range (0-30 µg/m³ → 0-50)', () => {
        expect(calculateSubIndex('PM25', 15)).toBeCloseTo(25, 0);
      });
      it('calculates PM2.5 sub-index for "Severe" range (250+ µg/m³ → 401-500)', () => {
        expect(calculateSubIndex('PM25', 350)).toBeGreaterThanOrEqual(401);
      });
      it('returns 0 for concentration of 0', () => {
        expect(calculateSubIndex('PM25', 0)).toBe(0);
      });
    });
    ```
14. **Initialize git repo:**
    ```bash
    git init
    git add .
    git commit -m "chore: initialize turborepo monorepo with aqi-engine scaffold"
    ```
15. **Create `.env.example`:**
    ```env
    # AQI Data Sources
    OPENWEATHERMAP_API_KEY=
    AQICN_API_KEY=
    # (OpenMeteo is free, no key needed)

    # Supabase
    NEXT_PUBLIC_SUPABASE_URL=
    NEXT_PUBLIC_SUPABASE_ANON_KEY=
    SUPABASE_SERVICE_ROLE_KEY=

    # Upstash Redis
    UPSTASH_REDIS_REST_URL=
    UPSTASH_REDIS_REST_TOKEN=

    # Auth
    NEXTAUTH_SECRET=
    NEXTAUTH_URL=http://localhost:3000
    GOOGLE_CLIENT_ID=
    GOOGLE_CLIENT_SECRET=

    # GenAI
    GOOGLE_GEMINI_API_KEY=

    # Monitoring
    SENTRY_DSN=
    NEXT_PUBLIC_SENTRY_DSN=
    ```

**Day 1 Deliverables:**
- [x] Turborepo monorepo with `apps/web`, `apps/worker`, `packages/aqi-engine`, `packages/types`
- [x] TypeScript strict mode configured across workspace
- [x] ESLint + Prettier configured and running
- [x] Next.js 14+ with App Router rendering "Hello VAYURA" at `localhost:3000`
- [x] Tailwind CSS with AQI color tokens
- [x] shadcn/ui initialized with base components
- [x] Vitest configured with one passing test
- [x] Git repo initialized with clean first commit

---

### Day 2 — Database, Auth & API Skeleton

**Morning: Database Setup**

1. **Create Supabase project** via dashboard (project name: `vayura`, region: Mumbai `ap-south-1`).
2. **Write PostgreSQL schema migration** (`supabase/migrations/001_initial_schema.sql`):
   ```sql
   -- Users table (extends NextAuth default)
   CREATE TABLE public.profiles (
     id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
     display_name TEXT,
     default_latitude DOUBLE PRECISION,
     default_longitude DOUBLE PRECISION,
     default_city TEXT,
     preferred_aqi_standard TEXT DEFAULT 'CPCB' CHECK (preferred_aqi_standard IN ('CPCB', 'EPA')),
     created_at TIMESTAMPTZ DEFAULT NOW(),
     updated_at TIMESTAMPTZ DEFAULT NOW()
   );

   -- Household members
   CREATE TABLE public.household_members (
     id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
     user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
     name TEXT NOT NULL,
     age_group TEXT NOT NULL CHECK (age_group IN ('infant', 'child', 'adult', 'elderly')),
     health_conditions TEXT[] DEFAULT '{}',
     -- Valid conditions: 'asthma', 'copd', 'cardiac', 'pregnancy', 'diabetes',
     --                   'allergic_rhinitis', 'lung_cancer_risk'
     is_outdoor_worker BOOLEAN DEFAULT FALSE,
     created_at TIMESTAMPTZ DEFAULT NOW(),
     updated_at TIMESTAMPTZ DEFAULT NOW()
   );

   -- AQI data cache (avoid re-fetching from external APIs)
   CREATE TABLE public.aqi_cache (
     id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
     grid_lat DOUBLE PRECISION NOT NULL,   -- Rounded to 0.01°
     grid_lon DOUBLE PRECISION NOT NULL,   -- Rounded to 0.01°
     data_source TEXT NOT NULL,
     data_type TEXT NOT NULL CHECK (data_type IN ('OBSERVED', 'FORECAST')),
     raw_data JSONB NOT NULL,
     normalized_data JSONB NOT NULL,
     fetched_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
     expires_at TIMESTAMPTZ NOT NULL,
     UNIQUE (grid_lat, grid_lon, data_source, data_type)
   );

   -- Indexes
   CREATE INDEX idx_aqi_cache_location ON public.aqi_cache (grid_lat, grid_lon);
   CREATE INDEX idx_aqi_cache_expires ON public.aqi_cache (expires_at);
   CREATE INDEX idx_household_user ON public.household_members (user_id);
   ```
3. **Configure Row Level Security (RLS):**
   ```sql
   -- Profiles: users can only read/write their own profile
   ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
   CREATE POLICY "Users can read own profile"   ON public.profiles FOR SELECT USING (auth.uid() = id);
   CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id);
   CREATE POLICY "Users can insert own profile" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);

   -- Household: users can only manage their own household
   ALTER TABLE public.household_members ENABLE ROW LEVEL SECURITY;
   CREATE POLICY "Users manage own household" ON public.household_members
     FOR ALL USING (auth.uid() = user_id);

   -- AQI cache: readable by all authenticated, writable by service role only
   ALTER TABLE public.aqi_cache ENABLE ROW LEVEL SECURITY;
   CREATE POLICY "AQI cache is publicly readable" ON public.aqi_cache FOR SELECT USING (TRUE);
   ```
4. **Configure Supabase client** (`apps/web/src/lib/supabase/`):
   - `client.ts` — Browser client (uses anon key)
   - `server.ts` — Server client (uses service role key for mutations)
   - `middleware.ts` — Supabase Auth middleware for Next.js

**Afternoon: Redis + Auth**

5. **Set up Upstash Redis:**
   - Create Redis instance in Upstash console (region: `ap-south-1`)
   - Install `@upstash/redis`:
     ```bash
     npm install @upstash/redis
     ```
   - Create cache utility (`apps/web/src/lib/redis.ts`):
     ```ts
     import { Redis } from '@upstash/redis';

     export const redis = new Redis({
       url: process.env.UPSTASH_REDIS_REST_URL!,
       token: process.env.UPSTASH_REDIS_REST_TOKEN!,
     });

     export async function getCachedOrFetch<T>(
       key: string,
       fetcher: () => Promise<T>,
       ttlSeconds: number
     ): Promise<T> {
       const cached = await redis.get<T>(key);
       if (cached) return cached;
       const data = await fetcher();
       await redis.set(key, data, { ex: ttlSeconds });
       return data;
     }
     ```
6. **Configure NextAuth.js (Auth.js v5):**
   - Install: `npm install next-auth@beta @auth/supabase-adapter`
   - Create `apps/web/src/lib/auth.ts`:
     ```ts
     import NextAuth from 'next-auth';
     import Google from 'next-auth/providers/google';

     export const { handlers, auth, signIn, signOut } = NextAuth({
       providers: [
         Google({
           clientId: process.env.GOOGLE_CLIENT_ID!,
           clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
         }),
       ],
       callbacks: {
         async session({ session, token }) {
           if (session.user) session.user.id = token.sub!;
           return session;
         },
       },
     });
     ```
   - Create route handler: `apps/web/src/app/api/auth/[...nextauth]/route.ts`

**Evening: API Skeleton**

7. **Create API route skeleton** (`apps/web/src/app/api/aqi/current/route.ts`):
   ```ts
   import { NextRequest, NextResponse } from 'next/server';

   export async function GET(request: NextRequest) {
     const lat = request.nextUrl.searchParams.get('lat');
     const lon = request.nextUrl.searchParams.get('lon');

     if (!lat || !lon) {
       return NextResponse.json(
         { error: 'Missing lat/lon parameters' },
         { status: 400 }
       );
     }

     // TODO: Implement in Phase 1
     return NextResponse.json({
       status: 'ok',
       message: 'AQI endpoint skeleton — implementation coming Day 6',
       location: { lat: parseFloat(lat), lon: parseFloat(lon) },
     });
   }
   ```
8. **Set up environment variable management:**
   - Create `apps/web/.env.local` from `.env.example` with real values
   - Add `packages/types/src/env.ts` with Zod schema for env validation:
     ```ts
     import { z } from 'zod';

     export const envSchema = z.object({
       OPENWEATHERMAP_API_KEY: z.string().min(1),
       AQICN_API_KEY: z.string().min(1),
       UPSTASH_REDIS_REST_URL: z.string().url(),
       UPSTASH_REDIS_REST_TOKEN: z.string().min(1),
       GOOGLE_GEMINI_API_KEY: z.string().min(1),
       // ... all other env vars
     });
     ```

**Day 2 Deliverables:**
- [x] Supabase project created with PostgreSQL schema
- [x] RLS policies active on all tables
- [x] Upstash Redis instance created with cache utilities
- [x] NextAuth.js configured with Google OAuth
- [x] API skeleton returning JSON at `/api/aqi/current`
- [x] Environment variable validation with Zod

---

### Day 3 — CI/CD, Monitoring & First Deploy

**Morning: CI/CD Pipeline**

1. **Create GitHub Actions workflow** (`.github/workflows/ci.yml`):
   ```yaml
   name: CI
   on:
     push:
       branches: [main]
     pull_request:
       branches: [main]

   jobs:
     quality:
       runs-on: ubuntu-latest
       steps:
         - uses: actions/checkout@v4
         - uses: actions/setup-node@v4
           with: { node-version: '20', cache: 'npm' }
         - run: npm ci
         - name: Lint
           run: npx turbo lint
         - name: Typecheck
           run: npx turbo typecheck
         - name: Test
           run: npx turbo test -- --coverage
         - name: Build
           run: npx turbo build
         - name: Upload coverage
           uses: codecov/codecov-action@v4
           with:
             files: packages/aqi-engine/coverage/lcov.info
   ```
2. **Configure branch protection:**
   - Require CI pass before merge
   - Require at least 1 approval for PRs
   - Squash merge only

**Afternoon: Monitoring & Deployment**

3. **Set up Sentry:**
   ```bash
   npx @sentry/wizard@latest -i nextjs
   ```
   - Configure `sentry.client.config.ts` and `sentry.server.config.ts`
   - Set sample rate: `tracesSampleRate: 0.1` (10% in production)
   - Add custom error boundary component:
     ```tsx
     // apps/web/src/components/error-boundary.tsx
     'use client';
     import * as Sentry from '@sentry/nextjs';
     // Wraps Next.js error.tsx with Sentry reporting
     ```
4. **Set up Vercel project:**
   - Connect GitHub repo to Vercel
   - Configure environment variables in Vercel dashboard
   - Configure `vercel.json`:
     ```json
     {
       "framework": "nextjs",
       "buildCommand": "cd ../.. && npx turbo build --filter=web",
       "installCommand": "cd ../.. && npm install",
       "outputDirectory": ".next"
     }
     ```
   - Enable preview deployments for PRs
5. **Set up Railway/Render for Express microservice (`apps/worker/`):**
   - Scaffold minimal Express app:
     ```ts
     // apps/worker/src/index.ts
     import express from 'express';
     const app = express();
     app.get('/health', (_, res) => res.json({ status: 'ok', service: 'vayura-worker' }));
     app.listen(process.env.PORT || 3001);
     ```
   - Configure build command: `npm run build --filter=worker`
   - Set environment variables in Railway/Render dashboard
6. **Deploy "Hello World" to verify full pipeline:**
   - Push to `main` → GitHub Actions runs → Vercel deploys → verify at production URL
   - Verify Railway/Render `/health` endpoint returns `200`
   - Verify Sentry receives a test error event

**Evening: Seed Data**

7. **Create development seed data** (`supabase/seed.sql`):
   ```sql
   -- Seed test user profile
   INSERT INTO public.profiles (id, display_name, default_latitude, default_longitude, default_city)
   VALUES ('00000000-0000-0000-0000-000000000001', 'Dev User', 28.6139, 77.2090, 'New Delhi');

   -- Seed household members
   INSERT INTO public.household_members (user_id, name, age_group, health_conditions, is_outdoor_worker)
   VALUES
     ('00000000-0000-0000-0000-000000000001', 'Rahul', 'adult', '{}', FALSE),
     ('00000000-0000-0000-0000-000000000001', 'Priya', 'adult', '{asthma}', FALSE),
     ('00000000-0000-0000-0000-000000000001', 'Aarav', 'child', '{}', FALSE),
     ('00000000-0000-0000-0000-000000000001', 'Dadi', 'elderly', '{copd,cardiac}', FALSE);
   ```
8. **Create API test fixtures** (`packages/aqi-engine/__fixtures__/`):
   - `openweathermap-response.json` — Sample OWM Air Pollution response for Delhi
   - `aqicn-response.json` — Sample AQICN response for Delhi
   - `openmeteo-response.json` — Sample Open-Meteo response

**Day 3 Deliverables:**
- [x] GitHub Actions CI pipeline running (lint → typecheck → test → build)
- [x] Sentry error tracking configured and verified
- [x] Vercel deployment live at production URL
- [x] Railway/Render worker service live with `/health` endpoint
- [x] Full deploy pipeline verified end-to-end
- [x] Development seed data created

---

## Phase 1 — Core AQI Engine (Days 4–7)

> **Goal:** A fully tested, production-ready AQI API that fetches from multiple sources, normalizes data, caches aggressively, and returns accurate CPCB/EPA AQI values.

---

### Day 4 — CPCB & EPA AQI Calculation Engine

**Morning: CPCB AQI Engine**

1. **Implement CPCB breakpoint tables** (`packages/aqi-engine/src/breakpoints.ts`):
   ```ts
   // CPCB National Air Quality Index breakpoints
   // Source: CPCB "National Air Quality Index" document, 2014
   export const CPCB_BREAKPOINTS: Record<Pollutant, BreakpointRow[]> = {
     PM25: [
       { cLow: 0,   cHigh: 30,  iLow: 0,   iHigh: 50   }, // Good
       { cLow: 31,  cHigh: 60,  iLow: 51,  iHigh: 100  }, // Satisfactory
       { cLow: 61,  cHigh: 90,  iLow: 101, iHigh: 200  }, // Moderate
       { cLow: 91,  cHigh: 120, iLow: 201, iHigh: 300  }, // Poor
       { cLow: 121, cHigh: 250, iLow: 301, iHigh: 400  }, // Very Poor
       { cLow: 251, cHigh: 380, iLow: 401, iHigh: 500  }, // Severe
     ],
     PM10: [ /* ... full table ... */ ],
     NO2:  [ /* ... full table ... */ ],
     SO2:  [ /* ... full table ... */ ],
     CO:   [ /* ... full table ... */ ],
     O3:   [ /* ... full table ... */ ],
     NH3:  [ /* ... full table ... */ ],
     Pb:   [ /* ... full table ... */ ],
   };
   ```
2. **Implement sub-index calculation** (`packages/aqi-engine/src/cpcb.ts`):
   ```ts
   /**
    * CPCB Sub-Index formula:
    * Ip = [(IHi - ILo) / (BPHi - BPLo)] × (Cp - BPLo) + ILo
    *
    * Where:
    *   Ip    = Sub-index for pollutant p
    *   Cp    = Truncated concentration of pollutant p
    *   BPHi  = Breakpoint concentration ≥ Cp
    *   BPLo  = Breakpoint concentration ≤ Cp
    *   IHi   = AQI value corresponding to BPHi
    *   ILo   = AQI value corresponding to BPLo
    */
   export function calculateSubIndex(pollutant: Pollutant, concentration: number): number { /* ... */ }

   /**
    * Overall AQI = max of all sub-indices.
    * The pollutant whose sub-index equals the overall AQI is the "dominant pollutant."
    */
   export function calculateCPCBAQI(readings: PollutantReading[]): CPCBAQIResult { /* ... */ }
   ```
3. **Implement category mapping:**
   ```ts
   export function getAQICategory(aqi: number): AQICategory {
     if (aqi <= 50)  return { label: 'Good',          color: '#009966', emoji: '😊', healthImplication: '...' };
     if (aqi <= 100) return { label: 'Satisfactory',   color: '#58A637', emoji: '🙂', healthImplication: '...' };
     if (aqi <= 200) return { label: 'Moderate',        color: '#FFDE33', emoji: '😐', healthImplication: '...' };
     if (aqi <= 300) return { label: 'Poor',            color: '#FF9933', emoji: '😷', healthImplication: '...' };
     if (aqi <= 400) return { label: 'Very Poor',       color: '#CC0033', emoji: '🤢', healthImplication: '...' };
     return              { label: 'Severe',         color: '#990000', emoji: '🆘', healthImplication: '...' };
   }
   ```

**Afternoon: EPA AQI Engine**

4. **Implement EPA breakpoint tables** (different from CPCB — different pollutant ranges, different truncation rules).
5. **Implement EPA AQI calculation** (`packages/aqi-engine/src/epa.ts`):
   - Same linear interpolation formula but EPA-specific breakpoints
   - EPA uses "NowCast" for PM2.5 and PM10 (weighted average of recent hours)
   - Implement NowCast algorithm for real-time EPA AQI

**Evening: Exhaustive Testing**

6. **Write exhaustive test suite** (`packages/aqi-engine/__tests__/`):
   - `cpcb.test.ts`:
     - Every pollutant at every breakpoint boundary (0, 30, 31, 60, 61, ... for PM2.5)
     - Mid-range values for each category
     - Concentration = 0 for all pollutants
     - Maximum concentration (above highest breakpoint)
     - Dominant pollutant selection with ties
     - Invalid/negative concentration → error
   - `epa.test.ts`:
     - Same boundary testing for EPA breakpoints
     - NowCast weighted average calculation
   - `breakpoints.test.ts`:
     - Breakpoint lookup edge cases
     - Contiguous ranges (no gaps between breakpoints)
   - **Target: 100% branch coverage on all AQI engine modules**

**Day 4 Deliverables:**
- [x] CPCB AQI engine: `calculateSubIndex()`, `calculateCPCBAQI()`, `getAQICategory()`
- [x] EPA AQI engine: `calculateEPAAQI()`, NowCast algorithm
- [x] Exhaustive test suite: all pollutants × all categories × all edge cases
- [x] 100% branch coverage on `packages/aqi-engine/`

---

### Day 5 — External API Adapters

**Morning: OpenWeatherMap Adapter**

1. **Implement OpenWeatherMap Air Pollution adapter** (`apps/web/src/lib/adapters/openweathermap.ts`):
   - Endpoint: `https://api.openweathermap.org/data/2.5/air_pollution?lat={lat}&lon={lon}&appid={key}`
   - Forecast endpoint: `https://api.openweathermap.org/data/2.5/air_pollution/forecast?lat={lat}&lon={lon}&appid={key}`
   - Parse response: extract `components` (CO, NO, NO2, O3, SO2, PM2.5, PM10, NH3)
   - Convert units: OWM returns µg/m³ for all — convert CO from µg/m³ to mg/m³ for CPCB
   - Handle errors: 401 (bad key), 429 (rate limit), 5xx (server error)
   - Timeout: 5 seconds with AbortController

2. **Implement AQICN adapter** (`apps/web/src/lib/adapters/aqicn.ts`):
   - Endpoint: `https://api.waqi.info/feed/geo:{lat};{lon}/?token={key}`
   - Parse response: extract `iaqi` (individual pollutant readings)
   - Note: AQICN returns pre-calculated US EPA AQI — we need raw concentrations
   - Use `iaqi.pm25.v`, `iaqi.pm10.v`, etc. for raw values
   - Handle: `status: "error"`, `status: "ok"` with `data: null`

3. **Implement Open-Meteo adapter** (`apps/web/src/lib/adapters/openmeteo.ts`):
   - **Free, no API key required** — primary fallback
   - Endpoint: `https://air-quality-api.open-meteo.com/v1/air-quality?latitude={lat}&longitude={lon}&hourly=pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone`
   - Also fetch forecast: `&forecast_days=2`
   - Parse hourly arrays, pick the latest reading

**Afternoon: Adapter Interface + Fallback Chain**

4. **Define adapter interface** (`apps/web/src/lib/adapters/types.ts`):
   ```ts
   export interface AQIDataAdapter {
     readonly name: DataSource;
     readonly requiresApiKey: boolean;
     fetchCurrent(lat: number, lon: number): Promise<RawAQIResponse>;
     fetchForecast(lat: number, lon: number): Promise<RawForecastResponse>;
     isAvailable(): boolean;
   }
   ```
5. **Implement fallback chain** (`apps/web/src/lib/adapters/chain.ts`):
   ```ts
   /**
    * Fallback priority:
    * 1. OpenWeatherMap (most reliable, requires paid key)
    * 2. AQICN (good India coverage, requires free key)
    * 3. Open-Meteo (free, no key, slightly less India-specific)
    *
    * On failure: try next adapter. If all fail: return stale cache or error.
    */
   export async function fetchAQIWithFallback(lat: number, lon: number): Promise<RawAQIResponse> { /* ... */ }
   ```
6. **Implement circuit breaker** per adapter:
   - Track last 5 requests: if 3+ fail, mark adapter as "open" (skip for 60s)
   - Log adapter failures to Sentry

**Evening: Integration Tests**

7. **Set up MSW (Mock Service Worker)** for adapter tests:
   ```bash
   npm install -D msw
   ```
8. **Write integration tests** (`apps/web/src/lib/adapters/__tests__/`):
   - `openweathermap.test.ts`: success response, 401 error, timeout, malformed JSON
   - `aqicn.test.ts`: success, error status, missing pollutants
   - `openmeteo.test.ts`: success, empty hourly array, network error
   - `chain.test.ts`: primary succeeds, primary fails → fallback, all fail → error
   - Each test uses MSW request handlers with realistic response fixtures

**Day 5 Deliverables:**
- [x] OpenWeatherMap adapter with error handling and unit conversion
- [x] AQICN adapter with status parsing
- [x] Open-Meteo adapter (free fallback)
- [x] Adapter interface + fallback chain with circuit breaker
- [x] MSW-based integration tests for all adapters

---

### Day 6 — Normalization, Caching & Current AQI Endpoint

**Morning: Data Normalization**

1. **Implement normalization layer** (`apps/web/src/lib/normalizer.ts`):
   ```ts
   /**
    * Converts any adapter response → NormalizedAQIData.
    * Steps:
    *   1. Extract pollutant concentrations (handle missing pollutants)
    *   2. Apply unit conversions (CO: µg/m³ → mg/m³ for CPCB)
    *   3. Truncate concentrations per CPCB/EPA rules
    *   4. Calculate sub-indices using packages/aqi-engine
    *   5. Determine overall AQI + dominant pollutant
    *   6. Attach metadata (source, timestamp, data type)
    */
   export function normalizeAQIData(raw: RawAQIResponse, source: DataSource): NormalizedAQIData { /* ... */ }
   ```
2. **Implement data validation** (`apps/web/src/lib/validators.ts`):
   - Range checks: PM2.5 must be 0–1000 µg/m³, CO must be 0–100 mg/m³, etc.
   - Staleness check: data older than 2 hours → flag as `stale: true`
   - Consistency check: if AQI is 500 but PM2.5 is 5 → reject as invalid
   - Log validation failures to Sentry with context

**Afternoon: Redis Caching Layer**

3. **Implement AQI data caching** (`apps/web/src/lib/cache.ts`):
   ```ts
   const AQI_CACHE_TTL = 15 * 60; // 15 minutes

   export function buildCacheKey(lat: number, lon: number, source: string): string {
     const gridLat = Math.round(lat * 100) / 100; // 0.01° grid ≈ 1.1km
     const gridLon = Math.round(lon * 100) / 100;
     return `aqi:${gridLat}:${gridLon}:${source}`;
   }

   export async function getCachedAQI(lat: number, lon: number): Promise<NormalizedAQIData | null> {
     const key = buildCacheKey(lat, lon, 'primary');
     return redis.get<NormalizedAQIData>(key);
   }

   export async function setCachedAQI(lat: number, lon: number, data: NormalizedAQIData): Promise<void> {
     const key = buildCacheKey(lat, lon, data.source);
     await redis.set(key, data, { ex: AQI_CACHE_TTL });
   }
   ```
4. **Implement geo-grid caching:**
   - All requests within the same 0.01° × 0.01° cell share a cache entry
   - Explanation: 0.01° ≈ 1.1 km — AQI doesn't change meaningfully within 1 km
   - This dramatically reduces external API calls

**Evening: Current AQI Endpoint**

5. **Build full `/api/aqi/current` endpoint** (`apps/web/src/app/api/aqi/current/route.ts`):
   ```ts
   export async function GET(request: NextRequest) {
     // 1. Parse & validate lat/lon
     // 2. Check Redis cache (geo-grid key)
     // 3. If cache miss: fetch via adapter chain
     // 4. Normalize raw data
     // 5. Validate normalized data
     // 6. Cache result (15min TTL)
     // 7. Return NormalizedAQIData
     // Error: return { error, fallbackData? } with stale cache if available
   }
   ```
   - Response shape:
     ```json
     {
       "aqi": 156,
       "category": { "label": "Moderate", "color": "#FFDE33" },
       "dominantPollutant": "PM25",
       "pollutants": [
         { "name": "PM25", "concentration": 72.5, "unit": "µg/m³", "subIndex": 156 },
         { "name": "PM10", "concentration": 120, "unit": "µg/m³", "subIndex": 85 }
       ],
       "source": "openweathermap",
       "dataType": "OBSERVED",
       "timestamp": "2025-01-15T10:30:00Z",
       "location": { "lat": 28.61, "lon": 77.21 },
       "cache": { "hit": false, "ttl": 900 }
     }
     ```

**Day 6 Deliverables:**
- [x] Data normalization layer: any raw response → `NormalizedAQIData`
- [x] Data validation: range checks, staleness detection, consistency checks
- [x] Redis caching with 15-minute TTL and geo-grid keys
- [x] `/api/aqi/current` endpoint returning real, validated AQI data

---

### Day 7 — Forecast Endpoint, Rate Limiting & API Docs

**Morning: Forecast Endpoint**

1. **Implement `/api/aqi/forecast` endpoint** (`apps/web/src/app/api/aqi/forecast/route.ts`):
   ```ts
   // Returns 48-hour forecast as array of hourly NormalizedAQIData
   export async function GET(request: NextRequest) {
     // 1. Parse lat/lon
     // 2. Check forecast cache (longer TTL: 30min)
     // 3. Fetch from OWM forecast endpoint (or Open-Meteo)
     // 4. Normalize each hourly entry
     // 5. Mark dataType: 'FORECAST' on each entry
     // 6. Add confidence indicator (decreases with forecast hours)
     // 7. Return array of ForecastDataPoint[]
   }
   ```
   - Forecast-specific types:
     ```ts
     interface ForecastDataPoint extends NormalizedAQIData {
       forecastHour: number;        // 1–48
       confidence: 'HIGH' | 'MEDIUM' | 'LOW'; // 1-12h: HIGH, 13-24h: MEDIUM, 25-48h: LOW
     }
     ```
2. **Implement forecast caching:**
   - Cache key: `forecast:{gridLat}:{gridLon}`
   - TTL: 30 minutes (forecasts change less frequently)
   - Store entire 48-hour array as single cache entry

**Afternoon: Geo-Grid Caching & Rate Limiting**

3. **Refine geo-grid caching** to handle forecast + current as separate cache pools:
   ```ts
   // Cache key structure:
   // Current:  aqi:current:{gridLat}:{gridLon}:{source}
   // Forecast: aqi:forecast:{gridLat}:{gridLon}:{source}
   ```
4. **Build rate limiting middleware** (`apps/web/src/middleware/rate-limit.ts`):
   ```ts
   import { Ratelimit } from '@upstash/ratelimit';
   import { redis } from '@/lib/redis';

   // Sliding window: 60 requests per minute per IP
   const rateLimiter = new Ratelimit({
     redis,
     limiter: Ratelimit.slidingWindow(60, '1 m'),
     analytics: true,
     prefix: 'ratelimit:api',
   });

   export async function rateLimit(request: NextRequest): Promise<RateLimitResult> {
     const ip = request.ip ?? request.headers.get('x-forwarded-for') ?? 'anonymous';
     const { success, limit, remaining, reset } = await rateLimiter.limit(ip);
     return { success, headers: { 'X-RateLimit-Limit': limit, 'X-RateLimit-Remaining': remaining, 'X-RateLimit-Reset': reset } };
   }
   ```
5. **Apply rate limiting** to all API routes via Next.js middleware:
   ```ts
   // apps/web/src/middleware.ts
   export async function middleware(request: NextRequest) {
     if (request.nextUrl.pathname.startsWith('/api/')) {
       const result = await rateLimit(request);
       if (!result.success) {
         return NextResponse.json({ error: 'Rate limit exceeded' }, { status: 429, headers: result.headers });
       }
     }
   }
   ```

**Evening: Documentation & Testing**

6. **Write API documentation** (`docs/API.md`):
   - `GET /api/aqi/current?lat=28.61&lon=77.21` — Full request/response documentation
   - `GET /api/aqi/forecast?lat=28.61&lon=77.21` — Forecast documentation
   - Error codes, rate limits, caching behavior
   - curl examples for quick testing
7. **Manual API testing:**
   ```bash
   # Test current AQI for Delhi
   curl "http://localhost:3000/api/aqi/current?lat=28.6139&lon=77.2090"

   # Test forecast
   curl "http://localhost:3000/api/aqi/forecast?lat=28.6139&lon=77.2090"

   # Test rate limiting (send 61 requests)
   for i in {1..61}; do curl -s -o /dev/null -w "%{http_code}\n" "http://localhost:3000/api/aqi/current?lat=28.61&lon=77.21"; done
   ```
8. **Write integration tests** for endpoints using Supertest:
   ```ts
   describe('GET /api/aqi/current', () => {
     it('returns valid AQI data for Delhi coordinates', async () => { /* ... */ });
     it('returns 400 for missing lat/lon', async () => { /* ... */ });
     it('returns cached data on second request', async () => { /* ... */ });
     it('returns 429 when rate limit exceeded', async () => { /* ... */ });
     it('returns stale cache when all adapters fail', async () => { /* ... */ });
   });
   ```

**Day 7 Deliverables:**
- [x] `/api/aqi/forecast` returning 48-hour forecast with confidence levels
- [x] Geo-grid caching for both current and forecast data
- [x] Rate limiting: 60 req/min per IP via `@upstash/ratelimit`
- [x] API documentation with curl examples
- [x] Integration tests for all endpoints

---

## Phase 2 — Dashboard Frontend (Days 8–12)

> **Goal:** A beautiful, responsive, accessible dashboard that displays real-time AQI data with India-first design.

---

### Day 8 — Layout, Location & State Management

**Morning: App Layout**

1. **Create app layout** (`apps/web/src/app/layout.tsx`):
   - Responsive navigation:
     - **Mobile (< 768px):** Bottom tab bar with icons (Home, Forecast, Health, Profile)
     - **Desktop (≥ 768px):** Left sidebar with icon + label nav items
   - Header: VAYURA logo + current city name + settings gear icon
   - Main content area with max-width container

2. **Build navigation components:**
   - `BottomNav.tsx` — Fixed bottom bar, 4 tabs, active indicator
   - `Sidebar.tsx` — Collapsible left sidebar with section headers
   - `Header.tsx` — App name, city, user avatar (if signed in)

**Afternoon: Location Detection**

3. **Implement location detection** (`apps/web/src/hooks/useLocation.ts`):
   ```ts
   // Priority:
   // 1. User's saved default city (from profile)
   // 2. Browser Geolocation API (prompt once, remember choice)
   // 3. Manual city search (Indian cities autocomplete)
   // 4. Fallback: New Delhi (28.6139, 77.2090)
   ```
4. **Build city search component** (`CitySearch.tsx`):
   - Autocomplete with Indian cities (500+ cities pre-loaded from static JSON)
   - Search: OpenStreetMap Nominatim API (free, no key) for coordinates
   - Recent cities stored in localStorage
   - Debounced input (300ms)

**Evening: State Management**

5. **Create Zustand stores:**
   - `locationStore.ts`:
     ```ts
     interface LocationState {
       latitude: number;
       longitude: number;
       city: string;
       source: 'gps' | 'manual' | 'saved' | 'default';
       setLocation: (lat: number, lon: number, city: string, source: LocationSource) => void;
     }
     ```
   - `aqiStore.ts`:
     ```ts
     interface AQIState {
       currentAQI: NormalizedAQIData | null;
       forecast: ForecastDataPoint[] | null;
       isLoading: boolean;
       error: string | null;
       lastUpdated: Date | null;
     }
     ```
6. **Configure React Query:**
   ```ts
   // apps/web/src/providers/query-provider.tsx
   const queryClient = new QueryClient({
     defaultOptions: {
       queries: {
         staleTime: 5 * 60 * 1000,     // 5 minutes
         gcTime: 15 * 60 * 1000,        // 15 minutes (was cacheTime)
         refetchInterval: 10 * 60 * 1000, // Auto-refetch every 10 minutes
         retry: 2,
       },
     },
   });
   ```
7. **Create data fetching hooks:**
   - `useCurrentAQI(lat, lon)` — React Query hook for `/api/aqi/current`
   - `useForecast(lat, lon)` — React Query hook for `/api/aqi/forecast`

**Day 8 Deliverables:**
- [x] Responsive app layout with mobile bottom nav + desktop sidebar
- [x] Location detection (GPS → manual → default)
- [x] City search with Indian cities autocomplete
- [x] Zustand stores for location and AQI state
- [x] React Query configured with auto-refresh

---

### Day 9 — AQI Dashboard Components

**Morning: Primary AQI Display**

1. **Build `AQIHero` component:**
   - **Large AQI number** (96px font, CPCB color background)
   - **Category label** ("Good", "Satisfactory", etc.) with emoji
   - **Dominant pollutant** badge (e.g., "PM2.5 is driving the AQI")
   - **Data source attribution** ("Source: OpenWeatherMap") + link to data provider
   - **Timestamp** ("Updated 5 min ago" with relative time)
   - **Data type badge**: `OBSERVED` (green) or `FORECAST` (blue) using shadcn Badge

2. **Implement AQI color system:**
   ```ts
   // Dynamic background gradient based on AQI category
   function getAQIGradient(aqi: number): string {
     if (aqi <= 50)  return 'from-green-500 to-green-600';
     if (aqi <= 100) return 'from-lime-500 to-lime-600';
     // ... etc.
   }
   ```
   - Text color automatically switches white/dark for contrast

**Afternoon: Pollutant Breakdown**

3. **Build `PollutantBreakdown` component:**
   - 6 pollutant cards in a responsive grid (2 columns mobile, 3 desktop)
   - Each card shows:
     - Pollutant name + chemical formula (e.g., PM₂.₅, NO₂, SO₂, CO, O₃, PM₁₀)
     - Concentration value + unit (e.g., "72.5 µg/m³")
     - Sub-index value + mini color bar (portion of overall scale 0–500)
     - Category for that specific pollutant
   - Highlight the dominant pollutant card with a border/glow effect
4. **Build `AQIScale` component:**
   - Horizontal color bar showing 0–500 range with CPCB category boundaries
   - Animated needle/marker at current AQI position
   - Category labels below each section

**Day 9 Deliverables:**
- [x] `AQIHero`: large AQI number with dynamic CPCB color
- [x] Category label, dominant pollutant, attribution, timestamp, data type badge
- [x] `PollutantBreakdown`: 6-pollutant grid with individual sub-indices
- [x] `AQIScale`: horizontal color bar with current position marker

---

### Day 10 — Forecast Charts & Trends

**Morning: 48-Hour Forecast Chart**

1. **Build `ForecastChart` component** using Recharts:
   ```tsx
   <ResponsiveContainer width="100%" height={300}>
     <LineChart data={forecastData}>
       <XAxis dataKey="time" tickFormatter={formatHour} />
       <YAxis domain={[0, 500]} />
       <Tooltip content={<CustomTooltip />} />
       <ReferenceLine y={100} stroke="#58A637" strokeDasharray="3 3" label="Satisfactory" />
       <ReferenceLine y={200} stroke="#FFDE33" strokeDasharray="3 3" label="Moderate" />
       <Line type="monotone" dataKey="aqi" stroke="#4F46E5" strokeWidth={2}
             dot={false} activeDot={{ r: 6 }} />
       {/* Gradient fill under the line, colored by AQI category */}
       <Area type="monotone" dataKey="aqi" fill="url(#aqiGradient)" />
     </LineChart>
   </ResponsiveContainer>
   ```
2. **Custom tooltip** shows: time, AQI value, category, dominant pollutant, confidence level.
3. **Confidence bands:** Render a semi-transparent area around the forecast line that widens for later hours (representing decreasing confidence).

**Afternoon: Hourly Timeline & Trend Indicators**

4. **Build `HourlyTimeline` component:**
   - Horizontal scrollable row of hourly AQI values
   - Each hour shows: time label, small AQI number, colored dot
   - Current hour highlighted with ring animation
   - Touch-scroll on mobile, horizontal scroll on desktop

5. **Build `TrendIndicator` component:**
   ```ts
   function calculateTrend(current: number, forecast6h: number): Trend {
     const delta = forecast6h - current;
     const percentChange = (delta / current) * 100;
     if (percentChange < -10) return { direction: 'improving', icon: '📉', label: 'Improving' };
     if (percentChange > 10)  return { direction: 'worsening', icon: '📈', label: 'Worsening' };
     return { direction: 'stable', icon: '➡️', label: 'Stable' };
   }
   ```
   - Shows arrow icon + label + "AQI expected to reach X by Y PM"

**Day 10 Deliverables:**
- [x] 48-hour forecast line chart with Recharts
- [x] Confidence bands and reference lines for AQI categories
- [x] Horizontal scrollable hourly timeline
- [x] Trend indicator (improving / stable / worsening)

---

### Day 11 — Offline Support, States & Polish

**Morning: Offline Support**

1. **Implement Service Worker** using `next-pwa`:
   ```bash
   npm install next-pwa
   ```
   - Cache strategy: NetworkFirst for API routes, CacheFirst for static assets
   - Cache last-known AQI data for offline display:
     ```ts
     // On successful fetch, store in IndexedDB via idb-keyval
     import { set, get } from 'idb-keyval';

     async function cacheAQILocally(data: NormalizedAQIData) {
       await set('lastKnownAQI', { data, cachedAt: Date.now() });
     }

     async function getOfflineAQI(): Promise<{ data: NormalizedAQIData; cachedAt: number } | undefined> {
       return get('lastKnownAQI');
     }
     ```
2. **Build offline indicator banner:**
   - Detects `navigator.onLine` + `online`/`offline` events
   - Shows yellow banner: "You're offline. Showing data from [time ago]."
   - AQI data displayed with "OFFLINE" badge and dimmed visuals

**Afternoon: Loading, Error & Empty States**

3. **Build loading states for all components:**
   - `AQIHeroSkeleton` — shimmer/skeleton matching exact layout of AQIHero
   - `PollutantBreakdownSkeleton` — 6 skeleton cards
   - `ForecastChartSkeleton` — Placeholder chart area with animated lines
   - Use shadcn/ui `Skeleton` component throughout

4. **Build error states:**
   - `AQIError` component: "Unable to fetch air quality data"
     - Retry button
     - Shows stale cached data if available with warning
     - Contact support link
   - Different messages for different error types:
     - Network error: "Check your internet connection"
     - API error: "Our data source is temporarily unavailable"
     - Location error: "We couldn't determine your location"

5. **Build empty states:**
   - No location selected: "Search for your city to see air quality data"
   - No data available: "No air quality data available for this location"

6. **Implement pull-to-refresh on mobile:**
   - Custom hook `usePullToRefresh` using touch events
   - Triggers React Query `refetch` on all AQI queries
   - Visual pull indicator with spring animation

7. **Add data freshness indicator:**
   ```tsx
   // "Updated 5 minutes ago" / "Updated just now"
   function DataFreshness({ timestamp }: { timestamp: string }) {
     const [relative, setRelative] = useState('');
     // Update every 30 seconds
     useEffect(() => {
       const interval = setInterval(() => {
         setRelative(formatDistanceToNow(new Date(timestamp), { addSuffix: true }));
       }, 30_000);
       return () => clearInterval(interval);
     }, [timestamp]);
     return <span className="text-xs text-muted-foreground">Updated {relative}</span>;
   }
   ```

**Day 11 Deliverables:**
- [x] Service Worker caching for offline support
- [x] Offline indicator banner with stale data display
- [x] Skeleton loading states for all components
- [x] Error states with retry and stale cache fallback
- [x] Empty states with CTAs
- [x] Pull-to-refresh on mobile
- [x] Data freshness indicator ("Updated X minutes ago")

---

### Day 12 — Responsive Testing, A11y & E2E

**Morning: Responsive Testing**

1. **Test across all breakpoints:**
   | Breakpoint | Device | Things to verify |
   | :--- | :--- | :--- |
   | 375px | iPhone SE | Bottom nav visible, AQI hero stacked, pollutant grid 2-col |
   | 390px | iPhone 14 | Same as above, slightly more breathing room |
   | 768px | iPad Mini | Sidebar appears, pollutant grid 3-col, chart wider |
   | 1024px | iPad Pro | Full sidebar with labels, all content comfortable |
   | 1440px | Desktop | Max-width container centered, optimal reading width |
   | 1920px | Large desktop | Same as 1440 but with side margins |

2. **Fix responsive issues:**
   - Ensure no horizontal overflow at 375px
   - Verify touch targets ≥ 44×44px on mobile
   - Ensure forecast chart is scrollable/responsive on mobile
   - Test landscape orientation on mobile

**Afternoon: Accessibility Audit**

3. **Automated a11y audit with axe-core:**
   ```bash
   npm install -D @axe-core/react axe-core
   ```
   - Run against all pages, fix all critical/serious issues
4. **Manual accessibility checks:**
   - Color contrast: AQI category colors on white/dark backgrounds meet WCAG AA (4.5:1)
   - Screen reader: AQI value reads as "Air Quality Index: 156, Moderate"
   - Keyboard navigation: Tab through all interactive elements in logical order
   - Focus indicators: Visible focus rings on all interactive elements
   - `aria-live="polite"` on AQI data that updates dynamically
   - `role="img"` + `aria-label` on the AQI color bar

**Evening: Performance & E2E Tests**

5. **Performance optimization:**
   - Run `next/bundle-analyzer`:
     ```bash
     ANALYZE=true npm run build
     ```
   - Lazy load below-fold components (`React.lazy` + `Suspense`)
   - Lazy load Recharts (it's large): only import when forecast tab is active
   - Optimize images: Next.js `<Image>` with proper `width`/`height`
   - Target: First Contentful Paint < 1.5s, Largest Contentful Paint < 2.5s

6. **Write Playwright E2E tests** (`apps/web/e2e/dashboard.spec.ts`):
   ```ts
   import { test, expect } from '@playwright/test';

   test.describe('AQI Dashboard', () => {
     test('displays current AQI for default location', async ({ page }) => {
       await page.goto('/');
       await expect(page.getByTestId('aqi-hero')).toBeVisible();
       await expect(page.getByTestId('aqi-value')).toHaveText(/\d+/);
       await expect(page.getByTestId('aqi-category')).toBeVisible();
     });

     test('allows city search and updates AQI', async ({ page }) => {
       await page.goto('/');
       await page.getByPlaceholder('Search city').fill('Mumbai');
       await page.getByText('Mumbai, Maharashtra').click();
       await expect(page.getByTestId('current-city')).toHaveText('Mumbai');
       await expect(page.getByTestId('aqi-value')).toHaveText(/\d+/);
     });

     test('shows forecast chart', async ({ page }) => {
       await page.goto('/');
       await page.getByRole('tab', { name: 'Forecast' }).click();
       await expect(page.getByTestId('forecast-chart')).toBeVisible();
     });

     test('handles offline gracefully', async ({ page, context }) => {
       await page.goto('/');
       await expect(page.getByTestId('aqi-value')).toHaveText(/\d+/);
       await context.setOffline(true);
       await page.reload();
       await expect(page.getByTestId('offline-banner')).toBeVisible();
     });
   });
   ```

**Day 12 Deliverables:**
- [x] Responsive on 375px, 768px, 1024px, 1440px
- [x] Accessibility audit passing (axe-core, keyboard, screen reader)
- [x] Performance: LCP < 2.5s, bundle size optimized with lazy loading
- [x] Playwright E2E tests for complete dashboard user journey

---

## Phase 3 — Gemini Integration + Health Advisory (Days 13–17)

> **Goal:** Personalized, AI-powered health advisories using Google Gemini 2.0 Flash, with deterministic guardrails and fallback templates.

---

### Day 13 — Gemini SDK Setup & Prompt Engineering

**Morning: SDK Setup**

1. **Install Gemini SDK:**
   ```bash
   npm install @google/genai
   ```
2. **Create server-side Gemini singleton** (`apps/web/src/lib/gemini/client.ts`):
   ```ts
   import { GoogleGenAI } from '@google/genai';

   let genaiInstance: GoogleGenAI | null = null;

   export function getGeminiClient(): GoogleGenAI {
     if (!genaiInstance) {
       genaiInstance = new GoogleGenAI({ apiKey: process.env.GOOGLE_GEMINI_API_KEY! });
     }
     return genaiInstance;
   }

   // Use gemini-2.0-flash for all advisory generation
   export const GEMINI_MODEL = 'gemini-2.0-flash';
   ```
3. **Configure safety settings and generation config:**
   ```ts
   export const GENERATION_CONFIG = {
     temperature: 0.3,       // Low temperature for consistent medical-adjacent advice
     topP: 0.8,
     topK: 40,
     maxOutputTokens: 1024,
     responseMimeType: 'application/json',  // Force JSON output
   };
   ```

**Afternoon: Prompt Builder**

4. **Implement prompt builder** (`apps/web/src/lib/gemini/prompts.ts`):
   ```ts
   export function buildHealthAdvisoryPrompt(input: AdvisoryInput): string {
     return `You are VAYURA, an air quality health advisor for India. ...

     CURRENT CONDITIONS:
     - AQI: ${input.aqi} (${input.category} on CPCB scale)
     - Dominant Pollutant: ${input.dominantPollutant}
     - Pollutant Details: ${JSON.stringify(input.pollutants)}
     - Location: ${input.city}
     - Time: ${input.localTime}
     - Data Type: ${input.dataType}

     HOUSEHOLD MEMBERS:
     ${input.householdMembers.map(m => `- ${m.name}: ${m.ageGroup}, conditions: ${m.healthConditions.join(', ') || 'none'}, outdoor worker: ${m.isOutdoorWorker}`).join('\n')}

     INSTRUCTIONS:
     1. Provide a summary (2-3 sentences) of current air quality conditions.
     2. For EACH household member, provide personalized advice considering their age and conditions.
     3. Rate overall risk level: LOW / MODERATE / HIGH / VERY_HIGH / SEVERE.
     4. Suggest specific actions (windows, masks, purifier, outdoor time).
     5. If AQI > 200 and there are vulnerable members (infant, elderly, asthma, COPD), emphasize urgency.
     6. Use Indian context (mention N95 masks, not generic "masks"; mention common Indian activities).

     RESPONSE FORMAT (strict JSON):
     ${JSON.stringify(ADVISORY_RESPONSE_SCHEMA)}`;
   }
   ```
5. **Build activity planner prompt:**
   ```ts
   export function buildActivityPlannerPrompt(input: ActivityPlannerInput): string {
     return `Given the following air quality forecast and activity request...
     Activity: ${input.activity} (e.g., "morning jog", "children's outdoor play")
     Forecast: ${JSON.stringify(input.forecast)}
     ...
     Recommend the best time window in the next 24 hours.`;
   }
   ```

**Evening: Output Validation**

6. **Define Zod schemas for all Gemini outputs** (`apps/web/src/lib/gemini/schemas.ts`):
   ```ts
   import { z } from 'zod';

   export const HealthAdvisorySchema = z.object({
     summary: z.string().min(20).max(500),
     riskLevel: z.enum(['LOW', 'MODERATE', 'HIGH', 'VERY_HIGH', 'SEVERE']),
     memberAdvisories: z.array(z.object({
       memberName: z.string(),
       riskLevel: z.enum(['LOW', 'MODERATE', 'HIGH', 'VERY_HIGH', 'SEVERE']),
       advice: z.string().min(10).max(300),
       precautions: z.array(z.string()),
     })),
     actions: z.array(z.object({
       action: z.string(),
       priority: z.enum(['IMMEDIATE', 'RECOMMENDED', 'OPTIONAL']),
       reason: z.string(),
     })),
     windowsAdvice: z.enum(['OPEN', 'CLOSE', 'PARTIAL']),
     maskAdvice: z.string().optional(),
     outdoorAdvice: z.string(),
   });

   export const ActivityPlannerSchema = z.object({
     recommendation: z.enum(['GO', 'CAUTION', 'AVOID']),
     bestWindow: z.object({
       startHour: z.number().min(0).max(23),
       endHour: z.number().min(0).max(23),
       expectedAQI: z.number(),
       confidence: z.enum(['HIGH', 'MEDIUM', 'LOW']),
     }).nullable(),
     reasoning: z.string(),
     alternatives: z.array(z.string()),
   });
   ```
7. **Implement output validation pipeline** (`apps/web/src/lib/gemini/validate.ts`):
   ```ts
   export async function generateAndValidate<T>(
     prompt: string,
     schema: z.ZodSchema<T>,
     maxRetries: number = 2
   ): Promise<T> {
     for (let attempt = 0; attempt <= maxRetries; attempt++) {
       const raw = await generateWithGemini(prompt);
       const parsed = schema.safeParse(JSON.parse(raw));
       if (parsed.success) return parsed.data;
       // On validation failure: retry with error feedback appended to prompt
       console.warn(`Gemini output validation failed (attempt ${attempt}):`, parsed.error);
     }
     throw new GeminiValidationError('Output validation failed after retries');
   }
   ```

**Day 13 Deliverables:**
- [x] Gemini SDK (`@google/genai`) configured with server-side singleton
- [x] Health advisory prompt builder (AQI + household context)
- [x] Activity planner prompt builder (AQI forecast + activity type)
- [x] Zod schemas for all Gemini output types
- [x] Output validation pipeline with retry logic

---

### Day 14 — Health Advisory API Endpoint

**Morning: API Endpoint**

1. **Build `/api/health/advisory` endpoint** (`apps/web/src/app/api/health/advisory/route.ts`):
   ```ts
   export async function POST(request: NextRequest) {
     // 1. Authenticate user (NextAuth session)
     // 2. Parse request body: { lat, lon, householdMemberIds? }
     // 3. Fetch current AQI (from cache or fresh)
     // 4. Fetch household members from Supabase
     // 5. Build prompt with AQI + household context
     // 6. Check advisory cache (Redis)
     // 7. If cache miss: call Gemini, validate output
     // 8. Cache advisory (30min TTL, keyed by aqi_bucket + profile_hash)
     // 9. Return validated advisory
   }
   ```
2. **Implement advisory cache key strategy:**
   ```ts
   function buildAdvisoryCacheKey(aqiBucket: number, profileHash: string): string {
     // Bucket AQI into ranges to increase cache hit rate:
     // 0-50 → bucket 0, 51-100 → bucket 1, 101-200 → bucket 2, etc.
     return `advisory:${aqiBucket}:${profileHash}`;
   }

   function hashHouseholdProfile(members: HouseholdMember[]): string {
     // Deterministic hash of sorted member age groups + conditions
     const key = members
       .map(m => `${m.ageGroup}:${m.healthConditions.sort().join(',')}:${m.isOutdoorWorker}`)
       .sort()
       .join('|');
     return createHash('sha256').update(key).digest('hex').slice(0, 12);
   }
   ```

**Afternoon: Fallback Templates**

3. **Implement deterministic fallback advisories** (`apps/web/src/lib/gemini/fallbacks.ts`):
   ```ts
   // Used when: Gemini API is down, rate limited, or returns invalid output
   export function getFallbackAdvisory(aqi: number, members: HouseholdMember[]): HealthAdvisory {
     const category = getAQICategory(aqi);
     const hasVulnerable = members.some(m =>
       m.ageGroup === 'infant' || m.ageGroup === 'elderly' ||
       m.healthConditions.includes('asthma') || m.healthConditions.includes('copd')
     );

     return {
       summary: `The air quality is ${category.label.toLowerCase()} with an AQI of ${aqi}. ${category.healthImplication}`,
       riskLevel: mapAQIToRiskLevel(aqi),
       memberAdvisories: members.map(m => ({
         memberName: m.name,
         riskLevel: calculateMemberRisk(aqi, m),
         advice: getTemplateAdvice(aqi, m),
         precautions: getTemplatePrecautions(aqi, m),
       })),
       actions: getTemplateActions(aqi, hasVulnerable),
       windowsAdvice: aqi > 200 ? 'CLOSE' : aqi > 100 ? 'PARTIAL' : 'OPEN',
       outdoorAdvice: getTemplateOutdoorAdvice(aqi, hasVulnerable),
       _generatedBy: 'template',  // Flag to indicate this is not AI-generated
     };
   }
   ```

**Evening: Security**

4. **Implement prompt injection protection:**
   ```ts
   function sanitizeUserInput(input: string): string {
     // Remove common injection patterns
     return input
       .replace(/ignore previous instructions/gi, '')
       .replace(/you are now/gi, '')
       .replace(/system:/gi, '')
       .slice(0, 200); // Truncate excessively long inputs
   }
   ```
   - User-provided data (names, city names) are sanitized before prompt injection
   - Household member names are validated: alphanumeric + spaces only, max 50 chars
   - Health conditions come from a fixed enum — never user-provided strings in prompts

**Day 14 Deliverables:**
- [x] `/api/health/advisory` endpoint with auth, caching, and validation
- [x] Advisory caching: 30min TTL, keyed by AQI bucket + profile hash
- [x] Deterministic fallback templates for Gemini failures
- [x] Prompt injection protection for user-provided data

---

### Day 15 — Household Profile

**Morning: Backend**

1. **Build Household Profile API endpoints:**
   - `GET /api/household` — List all members for authenticated user
   - `POST /api/household` — Add a household member
   - `PUT /api/household/[id]` — Update a household member
   - `DELETE /api/household/[id]` — Remove a household member
   - All endpoints require NextAuth session
   - All operations go through Supabase with RLS (server-side client)

2. **Implement request validation** with Zod:
   ```ts
   const CreateMemberSchema = z.object({
     name: z.string().min(1).max(50).regex(/^[a-zA-Z\s]+$/),
     ageGroup: z.enum(['infant', 'child', 'adult', 'elderly']),
     healthConditions: z.array(z.enum([
       'asthma', 'copd', 'cardiac', 'pregnancy', 'diabetes',
       'allergic_rhinitis', 'lung_cancer_risk'
     ])).default([]),
     isOutdoorWorker: z.boolean().default(false),
   });
   ```

**Afternoon: Frontend**

3. **Build Household Profile UI** (`apps/web/src/app/household/page.tsx`):
   - List view: Cards for each family member showing name, age group, conditions
   - Add member: Modal/sheet with form fields
   - Edit member: Same form pre-filled
   - Delete member: Confirmation dialog
   - Empty state: "Add your family members to get personalized health advice"

4. **Health conditions selector component:**
   - Multi-select checkbox group with icons:
     - 🫁 Asthma
     - 🫁 COPD
     - ❤️ Cardiac conditions
     - 🤰 Pregnancy
     - 👶 Infant (auto-set from age group)
     - 👴 Elderly (auto-set from age group)
     - 🩺 Diabetes
     - 🤧 Allergic Rhinitis
   - Each condition has a brief tooltip explaining its air quality relevance

**Day 15 Deliverables:**
- [x] Household CRUD API (GET, POST, PUT, DELETE) with Supabase RLS
- [x] Household Profile UI with add/edit/remove flow
- [x] Health conditions multi-select with Indian-context condition list
- [x] Request validation with Zod schemas

---

### Day 16 — Health Advisory UI + Activity Planner

**Morning: Health Advisory UI**

1. **Build `HealthAdvisoryCard` component:**
   - **Summary section:** 2-3 sentence overview of current conditions
   - **Risk level badge:** Color-coded (GREEN → RED) risk level
   - **Member-specific advice:** Expandable accordion for each family member
     - Shows member name + personal risk level
     - Personalized advice text
     - List of recommended precautions with icons
   - **Actions section:** Priority-ordered list of recommended actions
     - Each action has an icon, text, and priority badge (IMMEDIATE / RECOMMENDED / OPTIONAL)
   - **Quick glance:** Windows (🪟 Open/Close), Mask (😷 Yes/No), Outdoors (🏃 Safe/Avoid)
   - **AI disclosure:** Small text at bottom: "Advisory generated by AI. Consult a doctor for medical advice."
   - **Template badge:** If generated by fallback template, show "Basic advisory" instead of "AI advisory"

**Afternoon: Activity Planner**

2. **Build Activity Planner API** (`/api/activity/plan`):
   ```ts
   export async function POST(request: NextRequest) {
     // 1. Authenticate user
     // 2. Parse: { activity: string, lat: number, lon: number, memberIds?: string[] }
     // 3. Fetch 48-hour forecast
     // 4. Build activity planner prompt with forecast + household context
     // 5. Call Gemini, validate with ActivityPlannerSchema
     // 6. Return recommendation
   }
   ```
3. **Build Activity Planner UI** (`apps/web/src/app/planner/page.tsx`):
   - **Activity selector:** Pre-defined options + custom:
     - 🏃 Morning jog / run
     - 🚴 Cycling
     - 🧒 Children's outdoor play
     - 🐕 Dog walking
     - 🏗️ Outdoor work
     - 🧘 Yoga in park
     - 📝 Custom activity
   - **Result display:**
     - GO ✅ / CAUTION ⚠️ / AVOID ❌ verdict
     - Best time window: "6:00 AM – 8:00 AM (AQI expected: ~85)"
     - Reasoning text
     - Alternative suggestions if AVOID
   - **Connect to household profile:** "Planning for: [dropdown of household members]"

**Day 16 Deliverables:**
- [x] `HealthAdvisoryCard` with summary, risk level, member advice, actions
- [x] Activity Planner API with Gemini integration
- [x] Activity Planner UI with activity selector and time window recommendations
- [x] Advisory connected to household profile data

---

### Day 17 — Testing, Cost Monitoring & Performance

**Morning: Comprehensive Gemini Tests**

1. **Unit tests** (`apps/web/src/lib/gemini/__tests__/`):
   - `prompts.test.ts`:
     - Prompt includes all required sections (AQI, household, instructions)
     - Prompt sanitizes user input (names with special characters)
     - Prompt handles empty household (no members)
     - Prompt handles all AQI categories (0, 50, 150, 250, 350, 450)
   - `validate.test.ts`:
     - Valid output passes schema
     - Invalid output triggers retry
     - Max retries exhausted → throws `GeminiValidationError`
   - `fallbacks.test.ts`:
     - Fallback generates valid advisory for all AQI levels
     - Fallback handles all member types (infant, elderly, asthma, etc.)
     - Fallback output passes same Zod schema as Gemini output

2. **Integration tests** (with mocked Gemini):
   ```ts
   // Mock Gemini responses using vi.mock
   vi.mock('@google/genai', () => ({
     GoogleGenAI: vi.fn().mockImplementation(() => ({
       models: {
         generateContent: vi.fn().mockResolvedValue({
           text: JSON.stringify(mockValidAdvisory),
         }),
       },
     })),
   }));

   describe('POST /api/health/advisory', () => {
     it('returns personalized advisory for household with vulnerable members', async () => { /* ... */ });
     it('returns cached advisory on second request with same AQI bucket', async () => { /* ... */ });
     it('falls back to template when Gemini is unavailable', async () => { /* ... */ });
     it('returns 401 for unauthenticated requests', async () => { /* ... */ });
   });
   ```

**Afternoon: E2E Tests**

3. **Playwright E2E tests** (`apps/web/e2e/health-advisory.spec.ts`):
   ```ts
   test.describe('Health Advisory Journey', () => {
     test('displays advisory for authenticated user with household', async ({ page }) => {
       // 1. Sign in
       // 2. Navigate to dashboard
       // 3. Verify advisory card appears with risk level
       // 4. Expand member-specific advice
       // 5. Verify actions list
     });

     test('activity planner recommends best time window', async ({ page }) => {
       // 1. Navigate to planner
       // 2. Select "Morning jog"
       // 3. Verify recommendation (GO/CAUTION/AVOID)
       // 4. Verify best time window displayed
     });
   });
   ```

**Evening: Cost Monitoring & Performance**

4. **Gemini API cost monitoring:**
   - Log every Gemini call: `{ model, inputTokens, outputTokens, latencyMs, cacheHit }`
   - Create daily cost estimate based on token usage
   - Set up Sentry alerts for:
     - Single request > 2000 output tokens (unexpected)
     - Daily token usage > 100,000 (budget alert)
     - Error rate > 10% (service degradation)

5. **Performance testing:**
   - Target: Advisory response time < 3 seconds (including Gemini call)
   - Measure: cache hit response time < 200ms
   - Measure: fallback template response time < 100ms
   - Load test with 10 concurrent advisory requests

**Day 17 Deliverables:**
- [x] Unit tests for prompts, validation, and fallbacks
- [x] Integration tests with mocked Gemini responses
- [x] E2E tests for health advisory and activity planner journeys
- [x] Cost monitoring with token usage logging and alerts
- [x] Performance verified: advisory < 3s, cache hit < 200ms

---

## Phase 4 — MVP Polish (Days 18–21)

> **Goal:** Production-ready MVP with polished auth, error handling, SEO, PWA, and comprehensive testing.

---

### Day 18 — Auth Flow & Error Handling

**Morning: Auth Flow Polish**

1. **Sign-in page** (`apps/web/src/app/auth/signin/page.tsx`):
   - Clean centered card design
   - "Sign in with Google" button (shadcn Button + Google icon)
   - Brief value prop: "Sign in to save your location and get personalized health advice for your family"
   - Terms of service + privacy policy links
   - Redirect to dashboard after sign-in

2. **Profile page** (`apps/web/src/app/profile/page.tsx`):
   - Display user name, email, avatar from Google
   - Default city setting (links to city search)
   - Preferred AQI standard toggle: CPCB / EPA
   - Sign-out button
   - Delete account button (with confirmation)

3. **Settings page** (`apps/web/src/app/settings/page.tsx`):
   - Notification preferences (future: push notifications)
   - Data source preference (auto / specific)
   - Theme toggle (light / dark / system) — wired to Tailwind `dark:` classes
   - Language placeholder (English only for MVP, Hindi post-MVP)

**Afternoon: Error Handling**

4. **Error boundary components:**
   - Global error boundary (`apps/web/src/app/error.tsx`):
     ```tsx
     'use client';
     export default function Error({ error, reset }: { error: Error; reset: () => void }) {
       // Log to Sentry
       // Show friendly error page with retry button
     }
     ```
   - Feature-level error boundaries for each major section
5. **Static error pages:**
   - `404.tsx` — "Page not found" with search bar + link to dashboard
   - Offline page — "You're offline" with cached data display option
   - Maintenance page — "We're improving VAYURA" (deployed via feature flag)

**Day 18 Deliverables:**
- [x] Sign-in page with Google OAuth
- [x] Profile page with preferences
- [x] Settings page (theme, AQI standard, data source)
- [x] Global + feature-level error boundaries
- [x] 404, offline, and maintenance pages

---

### Day 19 — SEO, PWA & Social Sharing

**Morning: SEO**

1. **Meta tags** (`apps/web/src/app/layout.tsx`):
   ```tsx
   export const metadata: Metadata = {
     title: 'VAYURA — Everyday Air Intelligence for India',
     description: 'Real-time air quality monitoring, personalized health advisories, and smart activity planning for Indian families.',
     keywords: ['air quality', 'AQI', 'India', 'health', 'pollution', 'CPCB'],
     openGraph: {
       title: 'VAYURA — Know Your Air',
       description: 'Real-time AQI monitoring with personalized health advice for your family.',
       images: ['/og-image.png'],
       locale: 'en_IN',
       type: 'website',
     },
     twitter: { card: 'summary_large_image', /* ... */ },
   };
   ```
2. **Structured data** (JSON-LD):
   ```json
   {
     "@context": "https://schema.org",
     "@type": "WebApplication",
     "name": "VAYURA",
     "description": "Air quality intelligence platform for India",
     "applicationCategory": "HealthApplication",
     "operatingSystem": "Web",
     "offers": { "@type": "Offer", "price": "0", "priceCurrency": "INR" }
   }
   ```
3. **Dynamic OG images** per city:
   - Use `next/og` (Vercel OG) to generate dynamic images showing current AQI for a city
   - Route: `/api/og?city=Delhi&aqi=156&category=Moderate`

**Afternoon: PWA**

4. **Web app manifest** (`public/manifest.json`):
   ```json
   {
     "name": "VAYURA — Everyday Air Intelligence",
     "short_name": "VAYURA",
     "description": "Real-time air quality monitoring for Indian families",
     "start_url": "/",
     "display": "standalone",
     "background_color": "#ffffff",
     "theme_color": "#009966",
     "icons": [
       { "src": "/icons/icon-192.png", "sizes": "192x192", "type": "image/png" },
       { "src": "/icons/icon-512.png", "sizes": "512x512", "type": "image/png" }
     ]
   }
   ```
5. **Install prompt:** Detect `beforeinstallprompt` event, show custom banner: "Install VAYURA for quick air quality checks"
6. **Offline page:** Registered in Service Worker as offline fallback

**Evening: Social Sharing**

7. **Share functionality:**
   - "Share AQI" button on dashboard
   - Generates shareable card image (using HTML Canvas or server-side rendering):
     - City name, AQI value, category, timestamp
     - VAYURA branding
     - QR code linking to VAYURA for that city
   - Share via Web Share API (mobile) or copy-to-clipboard (desktop)
   - Share targets: WhatsApp, Twitter, Instagram Stories

**Day 19 Deliverables:**
- [x] SEO: meta tags, OpenGraph, structured data, dynamic OG images
- [x] PWA: manifest, install prompt, offline fallback
- [x] Social sharing: AQI card generation + Web Share API

---

### Day 20 — Comprehensive Testing & Audits

**Morning: Full E2E Test Suite**

1. **Write Playwright E2E tests for all MVP features:**
   ```
   e2e/
   ├── dashboard.spec.ts         # F1: AQI dashboard journey
   ├── forecast.spec.ts          # F2: Forecast display
   ├── health-advisory.spec.ts   # F3: Health advisory journey
   ├── household.spec.ts         # F4: Household profile CRUD
   ├── activity-planner.spec.ts  # F5: Activity planner journey
   ├── auth.spec.ts              # Auth: sign in, sign out, profile
   ├── offline.spec.ts           # Offline: banner, cached data
   ├── accessibility.spec.ts     # A11y: keyboard nav, screen reader
   └── mobile.spec.ts            # Mobile: responsive, pull-to-refresh
   ```

**Afternoon: Audits**

2. **Accessibility audit:**
   - Run axe-core programmatically against all pages
   - Verify WCAG 2.1 AA compliance
   - Test with VoiceOver (macOS) or NVDA (Windows)
   - Verify keyboard-only navigation for all flows

3. **Performance audit (Lighthouse CI):**
   ```yaml
   # .github/workflows/lighthouse.yml
   - name: Lighthouse CI
     uses: treosh/lighthouse-ci-action@v11
     with:
       urls: |
         https://vayura.vercel.app/
         https://vayura.vercel.app/household
         https://vayura.vercel.app/planner
       budgetPath: .lighthouserc.json
   ```
   - Targets: Performance ≥90, Accessibility ≥95, Best Practices ≥90, SEO ≥90

4. **Security audit checklist:**
   - [ ] All API routes require authentication where needed
   - [ ] CSRF protection on mutation endpoints
   - [ ] Rate limiting on all API routes
   - [ ] Input validation with Zod on all endpoints
   - [ ] No secrets in client-side code
   - [ ] Supabase RLS policies verified
   - [ ] Content Security Policy headers
   - [ ] `X-Frame-Options: DENY` header
   - [ ] No PII in logs or Sentry breadcrumbs
   - [ ] Gemini prompts don't leak internal system details

**Day 20 Deliverables:**
- [x] Full E2E test suite for all MVP features
- [x] Accessibility audit passing WCAG 2.1 AA
- [x] Lighthouse CI: Performance ≥90, Accessibility ≥95
- [x] Security audit checklist completed

---

### Day 21 — MVP Launch 🚀

**Morning: Production Deployment**

1. **Final pre-deploy checks:**
   - [ ] All CI checks passing on `main`
   - [ ] All environment variables set in Vercel and Railway/Render
   - [ ] Database migrations applied to production Supabase
   - [ ] Redis instance provisioned in production
   - [ ] Sentry configured for production environment
   - [ ] Custom domain configured (if available)

2. **Deploy to production:**
   ```bash
   git checkout main
   git pull
   # Vercel auto-deploys on push to main
   # Railway/Render auto-deploys on push to main
   ```

3. **Post-deploy smoke tests:**
   - [ ] Homepage loads in < 3 seconds
   - [ ] AQI data loads for Delhi, Mumbai, Bangalore, Chennai, Kolkata
   - [ ] City search works
   - [ ] Sign-in with Google works
   - [ ] Household profile CRUD works
   - [ ] Health advisory generates successfully
   - [ ] Activity planner returns recommendations
   - [ ] Offline mode shows cached data
   - [ ] PWA install prompt appears on mobile
   - [ ] Share button generates card image

**Afternoon: Documentation & Demo**

4. **Update documentation:**
   - `README.md` — Project overview, setup instructions, architecture
   - `docs/API.md` — Complete API reference
   - `CONTRIBUTING.md` — Development workflow, code standards
   - `CHANGELOG.md` — v1.0.0 release notes

5. **Record demo:**
   - 3-5 minute screen recording showing full user journey:
     - Open VAYURA → see AQI for Delhi
     - Search for Mumbai → AQI updates
     - View forecast chart
     - Sign in → add household members
     - View personalized health advisory
     - Use activity planner for "morning jog"
     - Share AQI card

6. **Create release:**
   ```bash
   git tag -a v1.0.0 -m "MVP Release: Dashboard, Forecast, Health Advisory, Household Profile, Activity Planner"
   git push origin v1.0.0
   ```

### ✅ MVP COMPLETE — Day 21

| Feature | Status |
| :--- | :--- |
| F1 AQI Dashboard | ✅ Live |
| F2 AQI Forecast | ✅ Live |
| F3 Health Advisory | ✅ Live |
| F4 Household Profile | ✅ Live |
| F5 Activity Planner | ✅ Live |

---

## Phase 5 — Post-MVP Features (Days 22–35)

> **Goal:** Expand VAYURA with community features, alerts, analytics, and historical data.

---

### Week 4 (Days 22–28): Indoor Guide + Community Map

**Days 22–24: Indoor Air Quality Guide (F6)**

| Day | Tasks |
| :--- | :--- |
| 22 | Design indoor AQ data model. Build static content database (tips, recommendations per room type). Create `/api/indoor/guide` endpoint that uses Gemini to personalize indoor tips based on current outdoor AQI + household profile. |
| 23 | Build Indoor Guide UI: room-by-room recommendations (bedroom, kitchen, living room). Include cooking ventilation tips (Indian context: tandoor, gas stove, oil frying). Purifier placement suggestions. Plant recommendations. |
| 24 | Add interaction: "I just finished cooking" → real-time indoor AQ recovery timeline. Test with Playwright. Connect to household health conditions. |

**Days 25–28: Community Air Quality Map (F7)**

| Day | Tasks |
| :--- | :--- |
| 25 | Set up Leaflet.js with OpenStreetMap tiles. Create map component with India-centered default view. Display AQI stations as color-coded markers. Implement zoom-level clustering. |
| 26 | Build station detail popup: AQI value, pollutants, timestamp, trend arrow. Add "heat map" toggle showing AQI interpolation across the map. Implement map location search (fly to city). |
| 27 | Build community reporting: authenticated users can "flag" incorrect readings. Build `/api/community/reports` endpoints. Moderation queue (future admin panel). |
| 28 | Optimize map performance (marker virtualization for 500+ stations). Mobile map UX (bottom sheet for station details). E2E tests for map interactions. |

---

### Week 5 (Days 29–33): Alerts + Impact Calculator

**Days 29–31: School/Workplace Alerts (F8)**

| Day | Tasks |
| :--- | :--- |
| 29 | Design alerts data model (Supabase table: `alert_subscriptions`). Build alerts API: subscribe to AQI thresholds for specific locations. Implement email notification system (Resend or Postmark API). |
| 30 | Build Alerts UI: manage subscriptions (location, threshold, notification method). "Alert me when AQI exceeds [200] at [school name/address]." Quick presets: "School hours" (8 AM–3 PM), "Commute" (8–9 AM, 5–6 PM). |
| 31 | Implement push notifications (Web Push API + Service Worker). Build notification templates. Test alert trigger pipeline end-to-end. |

**Days 32–33: Environmental Impact Calculator (F9)**

| Day | Tasks |
| :--- | :--- |
| 32 | Build impact calculation engine: estimate health cost of air pollution exposure. Data model: cumulative exposure tracking. Formulas based on WHO/IHME Global Burden of Disease methodology. API: `/api/impact/calculate`. |
| 33 | Build Impact Calculator UI: "Your estimated PM2.5 exposure this month: X µg/m³·hours." Comparison: "That's equivalent to smoking Y cigarettes" (Berkeley Earth methodology). Trend chart: monthly exposure over time. Personalized risk reduction tips. |

---

### Week 6 (Days 34–35): Historical Trends + Final Polish

**Days 34–35: Historical Trends (F10) + Submission**

| Day | Tasks |
| :--- | :--- |
| 34 | Build historical data aggregation: store daily AQI summaries in Supabase. Build `/api/trends/historical` endpoint. Build Historical Trends UI: 7-day, 30-day, 90-day AQI charts (Recharts). Add comparison: "This week vs. last week" and "This Diwali vs. last Diwali." |
| 35 | Final polish pass across all features. Run full E2E test suite. Performance audit (Lighthouse ≥ 90 on all post-MVP pages). Update documentation. Prepare competition submission materials. Create submission demo video (5 min). **v2.0.0 release.** |

---

## Milestone Checklist

```
- [ ] Day 3:  Infrastructure deployed and verified
              → Vercel live, Railway/Render live, CI green, Sentry receiving events
- [ ] Day 7:  AQI API returning correct data
              → /api/aqi/current and /api/aqi/forecast returning validated CPCB AQI
- [ ] Day 12: Dashboard live with real data
              → AQI hero, pollutant breakdown, forecast chart, offline mode
- [ ] Day 17: Gemini-powered advisories working
              → Health advisory, activity planner, fallback templates, cost monitoring
- [ ] Day 21: MVP complete and deployed ✅
              → All P1 features live, E2E tests passing, Lighthouse ≥ 90
- [ ] Day 28: Community features live
              → Indoor guide, community map with Leaflet.js
- [ ] Day 33: Alerts and analytics live
              → School/workplace alerts, impact calculator
- [ ] Day 35: Post-MVP features complete
              → Historical trends, final polish, competition submission ready
```

---

## Dependencies & Blockers

### External API Keys (Obtain Before Day 5)

| Service | Key Type | Required By | How to Get | Cost |
| :--- | :--- | :--- | :--- | :--- |
| OpenWeatherMap | API Key | Day 5 | [openweathermap.org/api](https://openweathermap.org/api) | Free tier: 60 calls/min (verify) |
| AQICN | Token | Day 5 | [aqicn.org/data-platform/token/](https://aqicn.org/data-platform/token/) | Free |
| Open-Meteo | None | Day 5 | No key needed | Free |
| Google Gemini | API Key | Day 13 | [ai.google.dev](https://ai.google.dev) | Free tier available (verify limits) |

> [!IMPORTANT]
> Verify current pricing and rate limits for OpenWeatherMap and Gemini API before development begins. Free tier limits may change.

### Infrastructure (Obtain Before Day 2)

| Service | Required By | How to Get |
| :--- | :--- | :--- |
| Supabase Project | Day 2 | [supabase.com](https://supabase.com) — create new project, region: Mumbai |
| Upstash Redis | Day 2 | [upstash.com](https://upstash.com) — create Redis database |
| Google OAuth Credentials | Day 2 | [Google Cloud Console](https://console.cloud.google.com/apis/credentials) — OAuth 2.0 Client ID |
| Vercel Account | Day 3 | [vercel.com](https://vercel.com) — connect GitHub repo |
| Railway/Render Account | Day 3 | [railway.app](https://railway.app) or [render.com](https://render.com) |
| Sentry Account | Day 3 | [sentry.io](https://sentry.io) — create Next.js project |
| Domain Name | Day 20 | Optional for MVP; needed for branded production URL |

### Development Prerequisites

| Prerequisite | Version | Purpose |
| :--- | :--- | :--- |
| Node.js | ≥ 20.x LTS | Runtime |
| npm | ≥ 10.x | Package manager (or pnpm via Turborepo) |
| Git | ≥ 2.40 | Source control |
| VS Code | Latest | IDE (recommended extensions: ESLint, Prettier, Tailwind CSS IntelliSense) |

---

## Definition of Done per Feature

Every feature must meet ALL of the following criteria before it is considered "done":

### Code Quality
- [ ] Feature code complete with **TypeScript strict mode** (no `any`, no `@ts-ignore`)
- [ ] Code follows project ESLint + Prettier rules
- [ ] No console.log statements (use structured logging)
- [ ] Code reviewed (self-review for solo developer, PR review for team)

### Testing
- [ ] **Unit tests** passing with **≥80% coverage** on new code
- [ ] **Integration tests** passing for API endpoints
- [ ] **E2E test** written and passing for the user journey
- [ ] Edge cases tested: empty data, error states, boundary values

### Accessibility
- [ ] **axe-core** audit passing (zero critical/serious violations)
- [ ] **Keyboard navigation** works for all interactive elements
- [ ] **Screen reader** labels present on all non-text content
- [ ] **Color contrast** meets WCAG 2.1 AA (4.5:1 for normal text)

### Responsive Design
- [ ] Renders correctly at **375px** (iPhone SE)
- [ ] Renders correctly at **768px** (iPad)
- [ ] Renders correctly at **1440px** (Desktop)
- [ ] No horizontal overflow at any breakpoint
- [ ] Touch targets ≥ 44×44px on mobile

### User Experience
- [ ] **Loading states** implemented (skeleton / spinner)
- [ ] **Error states** implemented with retry option
- [ ] **Empty states** implemented with helpful CTA
- [ ] **Data labeled** with type badge: `OBSERVED` / `FORECAST` / `AI_GENERATED` / `TEMPLATE`
- [ ] **Offline behavior** gracefully handled (cached data or message)

### Production Readiness
- [ ] **Sentry** error reporting connected
- [ ] **Performance**: page loads in < 3s on 3G
- [ ] **No secrets** in client-side bundle
- [ ] **Deployed** to staging/preview and manually verified

---

## Risk Register

| Risk | Likelihood | Impact | Mitigation |
| :--- | :--- | :--- | :--- |
| External AQI API goes down | Medium | High | Fallback chain (OWM → AQICN → Open-Meteo) + stale cache serving |
| Gemini API rate limited / unavailable | Medium | Medium | Deterministic fallback templates, advisory caching (30min) |
| Gemini returns invalid/harmful output | Low | High | Zod schema validation, retry with error feedback, never display raw output |
| Supabase free tier limits exceeded | Low | Medium | Monitor usage, optimize queries, upgrade plan if needed |
| Upstash Redis free tier limits exceeded | Low | Low | Monitor usage, geo-grid caching reduces calls, upgrade plan if needed |
| Slow API responses (>5s) | Medium | Medium | Cache aggressively, timeout at 5s, show stale data with warning |
| OpenWeatherMap changes API or pricing | Low | High | Adapter pattern allows swapping data sources without frontend changes |
| Poor AQI data for smaller cities | High | Medium | Fallback to nearest available station, show distance warning |
| Mobile performance issues | Medium | Medium | Lazy load charts, limit DOM nodes, use `React.memo` on expensive components |
| Competition deadline pressure | High | High | Strict daily deliverables, MVP-first mindset, cut scope not quality |

---

## Daily Standup Template

Use this template for daily progress tracking:

```markdown
## Day [X] Standup — [Date]

### ✅ Completed Yesterday
- ...

### 🎯 Today's Plan
- ...

### 🚧 Blockers
- ...

### 📊 Metrics
- Tests passing: X/Y
- Coverage: X%
- Lighthouse: X
- Open issues: X
```

---

## Sprint Velocity Tracking

| Day | Planned Tasks | Completed | Notes |
| :--- | :--- | :--- | :--- |
| 1 | Monorepo + tooling + first test | | |
| 2 | Database + auth + API skeleton | | |
| 3 | CI/CD + monitoring + first deploy | | |
| 4 | CPCB/EPA AQI engine + tests | | |
| 5 | External API adapters + fallbacks | | |
| 6 | Normalization + caching + current API | | |
| 7 | Forecast API + rate limiting + docs | | |
| 8 | Layout + location + state management | | |
| 9 | AQI dashboard components | | |
| 10 | Forecast charts + trends | | |
| 11 | Offline + loading/error states | | |
| 12 | Responsive + a11y + E2E tests | | |
| 13 | Gemini SDK + prompts + validation | | |
| 14 | Health advisory API + fallbacks | | |
| 15 | Household profile CRUD + UI | | |
| 16 | Advisory UI + activity planner | | |
| 17 | Gemini tests + cost monitoring | | |
| 18 | Auth polish + error handling | | |
| 19 | SEO + PWA + social sharing | | |
| 20 | Full E2E suite + audits | | |
| 21 | **MVP LAUNCH** 🚀 | | |
| 22–24 | Indoor air quality guide (F6) | | |
| 25–28 | Community map (F7) | | |
| 29–31 | School/workplace alerts (F8) | | |
| 32–33 | Impact calculator (F9) | | |
| 34–35 | Historical trends (F10) + submission | | |

---

*This roadmap is a living document. Update the sprint velocity table daily and adjust plans as needed. The daily deliverables are commitments — if a day's work takes longer, the next day absorbs the overflow, but the MVP deadline (Day 21) does not move.*
