# VAYURA — System Architecture Specification

> **Version:** 1.0.0
> **Last Updated:** 2026-11-23
> **Status:** Living Document — updated with each architectural decision

---

## Table of Contents

1. [Architecture Overview](#1-architecture-overview)
2. [Frontend Architecture](#2-frontend-architecture)
3. [Backend Architecture](#3-backend-architecture)
4. [Data Architecture](#4-data-architecture)
5. [API Design](#5-api-design)
6. [Caching Strategy](#6-caching-strategy)
7. [External API Integration Layer](#7-external-api-integration-layer)
8. [Infrastructure & Deployment](#8-infrastructure--deployment)
9. [Scalability Considerations](#9-scalability-considerations)
10. [Proposed Project Folder Structure](#10-proposed-project-folder-structure)

---

## 1. Architecture Overview

### 1.1 High-Level Architecture

VAYURA follows a **three-tier architecture** pattern: a Next.js client layer (SSR + CSR hybrid), a Backend-for-Frontend (BFF) layer implemented as Next.js API Route Handlers, and a services tier comprising an Express.js microservice for heavy compute / scheduled tasks plus external data-source APIs.

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                              CLIENT TIER                                    │
│                                                                             │
│  ┌────────────────────────────────────────────────────────────────────────┐  │
│  │                   Next.js 14+ App Router (Vercel)                     │  │
│  │                                                                        │  │
│  │  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌───────────────────────┐  │  │
│  │  │  SSR     │  │  CSR     │  │  Service  │  │  Zustand Stores       │  │  │
│  │  │  Pages   │  │  Interac-│  │  Worker   │  │  ┌─────────────────┐  │  │  │
│  │  │  (RSC)   │  │  tive    │  │  (Offline │  │  │ userStore       │  │  │  │
│  │  │          │  │  Islands │  │  Cache)   │  │  │ aqiStore        │  │  │  │
│  │  │          │  │          │  │          │  │  │ locationStore   │  │  │  │
│  │  │          │  │          │  │          │  │  │ householdStore  │  │  │  │
│  │  └──────────┘  └──────────┘  └──────────┘  │  └─────────────────┘  │  │  │
│  │                                             └───────────────────────┘  │  │
│  └────────────────────────────┬───────────────────────────────────────────┘  │
│                               │ HTTPS                                       │
└───────────────────────────────┼─────────────────────────────────────────────┘
                                │
┌───────────────────────────────┼─────────────────────────────────────────────┐
│                         BFF TIER (Vercel Serverless)                        │
│                               │                                             │
│  ┌────────────────────────────▼───────────────────────────────────────────┐  │
│  │              Next.js API Route Handlers (/api/*)                       │  │
│  │                                                                        │  │
│  │  ┌────────────┐  ┌────────────┐  ┌────────────┐  ┌────────────────┐   │  │
│  │  │ /api/aqi/* │  │ /api/      │  │ /api/      │  │ /api/auth/*    │   │  │
│  │  │            │  │ health/*   │  │ household/*│  │ (Supabase Auth)     │   │  │
│  │  └──────┬─────┘  └──────┬─────┘  └──────┬─────┘  └────────────────┘   │  │
│  │         │               │               │                              │  │
│  │  ┌──────▼───────────────▼───────────────▼──────────────────────────┐   │  │
│  │  │               Middleware Pipeline                                │   │  │
│  │  │  Auth → Rate Limit → Validate → Cache Check → Handler → Log    │   │  │
│  │  └──────────────────────┬──────────────────────────────────────────┘   │  │
│  └─────────────────────────┼─────────────────────────────────────────────┘  │
│                            │                                                │
└────────────────────────────┼────────────────────────────────────────────────┘
                             │
┌────────────────────────────┼────────────────────────────────────────────────┐
│                      SERVICES TIER                                          │
│                            │                                                │
│  ┌─────────────────────────▼────────────┐  ┌─────────────────────────────┐  │
│  │      Data Sources (External APIs)     │  │  Express.js Microservice    │  │
│  │                                       │  │  (Railway / Render)         │  │
│  │  ┌─────────────┐  ┌────────────────┐  │  │                             │  │
│  │  │ OpenWeather  │  │ AQICN / WAQI   │  │  │  ┌───────────────────────┐ │  │
│  │  │ Map API      │  │ API            │  │  │  │ Cron Scheduler        │ │  │
│  │  └─────────────┘  └────────────────┘  │  │  │ (node-cron, 15-min)   │ │  │
│  │  ┌─────────────┐  ┌────────────────┐  │  │  ├───────────────────────┤ │  │
│  │  │ OpenMeteo    │  │ CPCB Open Data │  │  │  │ CPCB Data Fetcher     │ │  │
│  │  │ API          │  │ Portal         │  │  │  │ Batch AQI Calculator  │ │  │
│  │  └─────────────┘  └────────────────┘  │  │  │ Community Aggregator  │ │  │
│  └───────────────────────────────────────┘  │  │ Historical Processor  │ │  │
│                                              │  └───────────────────────┘ │  │
│  ┌───────────────────────────────────────┐  │                             │  │
│  │        Persistence Layer              │  └─────────────────────────────┘  │
│  │                                       │                                   │
│  │  ┌───────────────┐  ┌──────────────┐  │  ┌──────────────────────────┐    │
│  │  │  PostgreSQL   │  │   Redis      │  │  │  Google Gemini 2.0 Flash │    │
│  │  │  (Supabase)   │  │   (Upstash)  │  │  │  (@google/genai SDK)    │    │
│  │  │               │  │              │  │  │  (Server-side only)      │    │
│  │  └───────────────┘  └──────────────┘  │  └──────────────────────────┘    │
│  └───────────────────────────────────────┘                                   │
└──────────────────────────────────────────────────────────────────────────────┘
```

### 1.2 Request Flow — Typical User Interaction

The following sequence illustrates a user opening the VAYURA dashboard and viewing current AQI for their location:

```
User (Browser)          Vercel CDN / Edge         Next.js BFF            Upstash Redis          Supabase PG          External API
     │                        │                       │                      │                      │                     │
     │── GET /dashboard ─────►│                       │                      │                      │                     │
     │                        │── SSR (RSC) ─────────►│                      │                      │                     │
     │                        │                       │── GET session ───────┼─────────────────────►│                     │
     │                        │                       │◄─ user + prefs ──────┼──────────────────────│                     │
     │                        │                       │                      │                      │                     │
     │                        │◄─ HTML shell + ───────│                      │                      │                     │
     │                        │   streamed RSC        │                      │                      │                     │
     │◄─ rendered page ───────│                       │                      │                      │                     │
     │                        │                       │                      │                      │                     │
     │── XHR /api/aqi/current?lat=X&lng=Y ──────────►│                      │                      │                     │
     │                        │                       │── HGET aqi:current   │                      │                     │
     │                        │                       │   :{grid_cell} ─────►│                      │                     │
     │                        │                       │                      │                      │                     │
     │                        │              ┌────────┤  CACHE HIT?          │                      │                     │
     │                        │              │ YES    │◄─ cached data ───────│                      │                     │
     │                        │              │        │                      │                      │                     │
     │                        │              │ NO     │── fetch ─────────────┼──────────────────────┼────────────────────►│
     │                        │              │        │◄─ raw data ──────────┼──────────────────────┼─────────────────────│
     │                        │              │        │── normalize + ───────┼──────────────────────┼─                    │
     │                        │              │        │   calculate NAQI     │                      │                     │
     │                        │              │        │── HSET + EXPIRE ────►│                      │                     │
     │                        │              │        │── INSERT aqi_cache ──┼─────────────────────►│                     │
     │                        │              └───────►│                      │                      │                     │
     │◄─ { aqi, pollutants, advisory_teaser } ───────│                      │                      │                     │
     │                        │                       │                      │                      │                     │
     │── XHR /api/health/advisory ──────────────────►│                      │                      │                     │
     │                        │                       │── check advisory     │                      │                     │
     │                        │                       │   cache ────────────►│                      │                     │
     │                        │                       │                      │                      │                     │
     │                        │              ┌────────┤  CACHE HIT?          │                      │                     │
     │                        │              │ YES    │◄─ cached advisory ───│                      │                     │
     │                        │              │ NO     │── Gemini 2.0 Flash ──┼──────────────────────┼─────► Google AI     │
     │                        │              │        │◄─ advisory text ─────┼──────────────────────┼──────               │
     │                        │              │        │── cache advisory ───►│                      │                     │
     │                        │              └───────►│                      │                      │                     │
     │◄─ { advisory, actions, severity } ────────────│                      │                      │                     │
     │                        │                       │                      │                      │                     │
```

### 1.3 Key Architectural Principles

| Principle | Implementation |
|---|---|
| **India-first** | CPCB National AQI as primary standard; support for Indian languages; CPCB station network as ground truth |
| **Offline-resilient** | Service Worker caches last-known AQI; IndexedDB stores household profiles; app remains usable with stale data |
| **Privacy-by-default** | Health data stays on-device in Zustand/IndexedDB; only anonymized aggregates sent to server |
| **Deterministic over generative** | AQI calculations, breakpoint mapping, and health thresholds use fixed formulas; GenAI used only for natural-language advisory text |
| **Graceful degradation** | Multi-source fallback for every data point; every GenAI feature has a deterministic fallback |
| **Cost-conscious** | Aggressive caching to minimize API calls; Gemini advisory caching; serverless scaling to zero |

---

## 2. Frontend Architecture

### 2.1 Next.js App Router Structure

The application uses the Next.js 14+ App Router with **route groups** (parenthesized folders) for logical layout separation without affecting URL paths.

```
src/app/
├── (auth)/                         # Auth route group — minimal layout (no sidebar/nav)
│   ├── layout.tsx                  # Centered card layout
│   ├── login/
│   │   └── page.tsx                # Login page (Google OAuth + magic link)
│   ├── register/
│   │   └── page.tsx                # Onboarding (location, household)
│   └── verify/
│       └── page.tsx                # Magic link verification
│
├── (dashboard)/                    # Main app route group — full layout
│   ├── layout.tsx                  # Sidebar + header + mobile nav
│   ├── page.tsx                    # Dashboard home (current AQI overview)
│   ├── forecast/
│   │   └── page.tsx                # 48-hr AQI forecast with charts
│   ├── household/
│   │   └── page.tsx                # Household profile management
│   ├── advisory/
│   │   └── page.tsx                # Detailed health advisory
│   ├── activity/
│   │   └── page.tsx                # Activity planner
│   ├── map/
│   │   └── page.tsx                # AQI heatmap (Leaflet + OSM)
│   ├── history/
│   │   └── page.tsx                # Historical AQI trends
│   ├── community/
│   │   └── page.tsx                # Community observations
│   ├── alerts/
│   │   └── page.tsx                # Notification preferences
│   └── settings/
│       └── page.tsx                # User settings
│
├── api/                            # BFF API route handlers
│   ├── aqi/
│   │   ├── current/route.ts        # GET  — current AQI
│   │   ├── forecast/route.ts       # GET  — forecast
│   │   └── history/route.ts        # GET  — historical
│   ├── health/
│   │   └── advisory/route.ts       # POST — Gemini advisory
│   ├── household/
│   │   └── route.ts                # GET / POST / PUT / DELETE
│   ├── activity/
│   │   └── plan/route.ts           # POST — activity recommendation
│   ├── community/
│   │   └── observations/route.ts   # GET / POST
│   └── auth/
│       └── [...nextauth]/route.ts  # Supabase Auth catch-all
│
├── layout.tsx                      # Root layout (html, body, providers)
├── loading.tsx                     # Global loading skeleton
├── error.tsx                       # Global error boundary
├── not-found.tsx                   # 404 page
└── manifest.ts                     # PWA manifest
```

### 2.2 Component Hierarchy

```
Root Layout (Providers: QueryClientProvider, Zustand, ThemeProvider, SessionProvider)
│
├── (auth) Layout
│   └── Page (Login / Register / Verify)
│       └── AuthCard
│           ├── OAuthButton (Google)
│           └── MagicLinkForm
│
├── (dashboard) Layout
│   ├── Sidebar
│   │   ├── NavLinks
│   │   ├── LocationSelector
│   │   └── UserMenu
│   ├── MobileBottomNav
│   ├── Header
│   │   ├── SearchBar
│   │   ├── NotificationBell
│   │   └── AQIBadgeMini
│   │
│   └── Page Content (varies per route)
│       │
│       ├── Dashboard Page
│       │   ├── AQIHeroCard            # Large AQI gauge + color
│       │   ├── PollutantBreakdown      # Individual PM2.5, PM10, O3, etc.
│       │   ├── HealthQuickAdvisory     # 1-line Gemini summary
│       │   ├── HouseholdStatusRibbon   # At-risk member alerts
│       │   ├── ForecastMiniChart       # Next 12hr spark-line (Recharts)
│       │   └── NearbyStationsCard      # Closest CPCB stations
│       │
│       ├── Map Page
│       │   ├── AQIMap (Leaflet)
│       │   │   ├── AQITileLayer
│       │   │   ├── StationMarkers
│       │   │   └── HeatmapOverlay
│       │   └── MapControls
│       │
│       ├── Household Page
│       │   ├── MemberList
│       │   ├── AddMemberDialog
│       │   └── MemberCard
│       │       ├── HealthConditionTags
│       │       └── SensitivityLevel
│       │
│       └── ... (other pages follow similar nesting)
│
└── UI Primitives (shadcn/ui)
    ├── Button, Card, Dialog, Input, Select, Badge, Tooltip
    ├── Skeleton (loading states)
    └── Sheet (mobile drawers)
```

### 2.3 State Management — Zustand Stores

Each store is a thin, focused slice. Persistence uses `zustand/middleware` with IndexedDB for offline support.

```typescript
// stores/userStore.ts
interface UserState {
  user: User | null;
  preferences: UserPreferences;
  isAuthenticated: boolean;
  setUser: (user: User) => void;
  updatePreferences: (prefs: Partial<UserPreferences>) => void;
  logout: () => void;
}

// stores/aqiStore.ts
interface AQIState {
  currentAQI: AQIReading | null;
  forecast: AQIForecastPoint[];
  lastUpdated: Date | null;
  dataSource: 'cpcb' | 'openweather' | 'aqicn' | 'openmeteo' | 'cache';
  isStale: boolean;
  setCurrentAQI: (reading: AQIReading) => void;
  setForecast: (forecast: AQIForecastPoint[]) => void;
  markStale: () => void;
}

// stores/locationStore.ts
interface LocationState {
  currentLocation: GeoLocation | null;
  savedLocations: GeoLocation[];
  nearestStations: CPCBStation[];
  gridCell: string | null; // e.g., "28.61_77.23"
  setLocation: (loc: GeoLocation) => void;
  addSavedLocation: (loc: GeoLocation) => void;
  removeSavedLocation: (id: string) => void;
}

// stores/householdStore.ts  — persisted to IndexedDB
interface HouseholdState {
  members: HouseholdMember[];
  addMember: (member: HouseholdMember) => void;
  updateMember: (id: string, updates: Partial<HouseholdMember>) => void;
  removeMember: (id: string) => void;
  getMostSensitive: () => HouseholdMember | null;
}
```

> [!NOTE]
> Household health data is intentionally **kept client-side** (IndexedDB via Zustand `persist` middleware) for privacy. When the server needs to generate a health advisory, only an anonymized `healthProfileHash` is sent — never raw health conditions.

### 2.4 Data Fetching Patterns — React Query (TanStack Query v5)

Each data type has tuned staleness and refetch intervals:

```typescript
// hooks/useCurrentAQI.ts
export function useCurrentAQI(lat: number, lng: number) {
  return useQuery({
    queryKey: ['aqi', 'current', toGridCell(lat, lng)],
    queryFn: () => fetchCurrentAQI(lat, lng),
    staleTime: 10 * 60 * 1000,         // 10 min — data is "fresh" for 10 min
    gcTime: 30 * 60 * 1000,            // 30 min — keep in garbage-collection cache
    refetchInterval: 15 * 60 * 1000,   // 15 min — auto-poll
    refetchOnWindowFocus: true,
    placeholderData: keepPreviousData,  // stale-while-revalidate feel
    retry: 3,
    retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 30000),
  });
}

// hooks/useAQIForecast.ts
export function useAQIForecast(lat: number, lng: number, hours = 48) {
  return useQuery({
    queryKey: ['aqi', 'forecast', toGridCell(lat, lng), hours],
    queryFn: () => fetchAQIForecast(lat, lng, hours),
    staleTime: 30 * 60 * 1000,         // 30 min
    gcTime: 2 * 60 * 60 * 1000,        // 2 hr
    refetchInterval: 60 * 60 * 1000,   // 1 hr
  });
}

// hooks/useHealthAdvisory.ts
export function useHealthAdvisory(aqiBucket: string, profileHash: string) {
  return useQuery({
    queryKey: ['advisory', aqiBucket, profileHash],
    queryFn: () => fetchAdvisory(aqiBucket, profileHash),
    staleTime: 20 * 60 * 1000,         // 20 min
    gcTime: 60 * 60 * 1000,            // 1 hr
    refetchInterval: false,            // no auto-poll — triggered by AQI change
    enabled: !!aqiBucket && !!profileHash,
  });
}
```

**Query Key Hierarchy:**
```
['aqi', 'current', gridCell]
['aqi', 'forecast', gridCell, hours]
['aqi', 'history', gridCell, days]
['advisory', aqiBucket, profileHash]
['household']
['community', 'observations', gridCell]
['user', 'preferences']
```

### 2.5 Offline Support

| Layer | Technology | What It Caches | Storage Limit |
|---|---|---|---|
| Service Worker | Workbox (via `next-pwa`) | App shell, static assets, last AQI response | ~50 MB |
| IndexedDB | Zustand `persist` middleware + idb-keyval | Household profiles, user preferences, saved locations | ~50 MB |
| React Query `gcTime` | In-memory | Most recent query results | RAM-bound |

**Service Worker Strategy:**

```
App Shell ─────────────── CacheFirst (versioned precache)
Static Assets ─────────── CacheFirst (hashed filenames)
API /api/aqi/current ──── NetworkFirst, fallback to cache
API /api/aqi/forecast ─── StaleWhileRevalidate
API /api/health/advisory ─ NetworkFirst, fallback to cached + stale banner
Google Fonts ──────────── CacheFirst (long TTL)
Map Tiles ─────────────── CacheFirst (bounded LRU, max 500 tiles ≈ 25 MB)
```

### 2.6 Responsive Design Breakpoints

| Token | Min Width | Target |
|---|---|---|
| `sm` | 320px | Small phones |
| `md` | 768px | Tablets, large phones landscape |
| `lg` | 1024px | Laptops, small desktops |
| `xl` | 1280px | Desktops |
| `2xl` | 1536px | Large desktops |

Tailwind configuration uses these defaults. All components are **mobile-first** — base styles target `320px+`, then progressively enhance.

**Layout Adaptations:**

| Component | Mobile (< 768px) | Tablet (768–1024px) | Desktop (> 1024px) |
|---|---|---|---|
| Navigation | Bottom tab bar | Collapsible sidebar | Persistent sidebar |
| AQI Hero | Full-width card | 2-column grid | 3-column grid |
| Map | Full-screen overlay | Side panel + map | Split 40/60 panel |
| Charts | Stacked, swipeable | 2-column grid | Inline in dashboard |
| Household Members | Vertical list | 2-column card grid | Horizontal ribbon |

### 2.7 Performance Budget

| Metric | Target | Measurement |
|---|---|---|
| **Largest Contentful Paint (LCP)** | < 2.5s | Vercel Analytics + Lighthouse CI |
| **First Input Delay (FID)** | < 100ms | Vercel Analytics |
| **Cumulative Layout Shift (CLS)** | < 0.1 | Vercel Analytics + Lighthouse CI |
| **Time to First Byte (TTFB)** | < 800ms | Vercel Edge, SSR streaming |
| **Total JS Bundle (initial)** | < 200 KB (gzipped) | `next build` analyzer |
| **First Load JS** | < 100 KB (gzipped) | Per-route budget |
| **Lighthouse Performance Score** | ≥ 90 | Lighthouse CI in GitHub Actions |

**Optimizations:**

- **React Server Components (RSC):** Dashboard shell, layout, and static sections rendered on server — zero client JS.
- **Dynamic imports:** `next/dynamic` for Leaflet map, Recharts, and community features — loaded only when route is visited.
- **Image optimization:** `next/image` with AVIF/WebP, responsive `srcSet`.
- **Font optimization:** `next/font/google` with `Inter` and optional Devanagari subset for Hindi support.
- **Route prefetching:** `<Link prefetch>` for high-probability navigation paths (dashboard → forecast, dashboard → advisory).

---

## 3. Backend Architecture

### 3.1 Next.js API Routes — BFF Layer

All BFF endpoints live under `src/app/api/` and run as **Vercel Serverless Functions** (Node.js runtime, 10s default timeout, configurable to 60s on Pro plan).

#### 3.1.1 Endpoint Catalog

| Method | Route | Auth Required | Rate Limit | Description |
|---|---|---|---|---|
| `GET` | `/api/aqi/current` | No | 20/min (anon), 60/min (auth) | Current AQI for coordinates |
| `GET` | `/api/aqi/forecast` | No | 20/min (anon), 60/min (auth) | Hourly AQI forecast |
| `GET` | `/api/aqi/history` | Yes | 60/min | Historical AQI data |
| `POST` | `/api/health/advisory` | Yes | 30/min | Gemini-powered health advisory |
| `GET` | `/api/household` | Yes | 60/min | List household members |
| `POST` | `/api/household` | Yes | 20/min | Add household member |
| `PUT` | `/api/household/:id` | Yes | 20/min | Update household member |
| `DELETE` | `/api/household/:id` | Yes | 20/min | Remove household member |
| `POST` | `/api/activity/plan` | Yes | 20/min | Activity recommendation |
| `GET` | `/api/community/observations` | No | 20/min (anon), 60/min (auth) | Nearby observations |
| `POST` | `/api/community/observations` | Yes | 10/min | Submit observation |
| `GET` | `/api/stations/nearby` | No | 20/min | Nearest CPCB stations |
| `ALL` | `/api/auth/*` | — | 10/min | Supabase Auth handlers |

#### 3.1.2 BFF Middleware Pipeline

Each API route handler passes through a composable middleware chain:

```typescript
// lib/api/middleware.ts

export function withMiddleware(...middlewares: Middleware[]) {
  return async (req: NextRequest): Promise<NextResponse> => {
    let context: RequestContext = { req, startTime: Date.now() };

    for (const mw of middlewares) {
      const result = await mw(context);
      if (result instanceof NextResponse) return result; // short-circuit
      context = { ...context, ...result };
    }

    return context.response!;
  };
}

// Usage in route handler:
export const GET = withMiddleware(
  corsMiddleware,
  rateLimitMiddleware({ max: 60, window: '1m' }),
  authMiddleware({ required: false }),
  validateQueryMiddleware(CurrentAQIQuerySchema),
  cacheCheckMiddleware({ prefix: 'aqi:current', ttl: 900 }),
  currentAQIHandler,
  responseLogMiddleware,
);
```

**Middleware Components:**

| Middleware | Purpose | Failure Response |
|---|---|---|
| `corsMiddleware` | Set CORS headers for allowed origins | 403 for disallowed origins |
| `rateLimitMiddleware` | Upstash Redis sliding window counter | 429 `{ error: "Rate limit exceeded", code: "RATE_LIMIT", retryAfter: N }` |
| `authMiddleware` | Validate Supabase Auth session JWT | 401 `{ error: "Unauthorized", code: "AUTH_REQUIRED" }` |
| `validateQueryMiddleware` | Zod schema validation of query/body | 400 `{ error: "Validation failed", code: "VALIDATION_ERROR", details: zodErrors }` |
| `cacheCheckMiddleware` | Check Upstash Redis for cached response | (pass-through on miss) |
| `responseLogMiddleware` | Structured logging, latency measurement | (never fails) |

#### 3.1.3 BFF Route Handler — `/api/aqi/current`

```typescript
// Pseudo-implementation showing the pattern

async function currentAQIHandler(ctx: RequestContext): Promise<NextResponse> {
  const { lat, lng } = ctx.validatedQuery as { lat: number; lng: number };
  const gridCell = toGridCell(lat, lng); // snap to 0.01° grid

  // 1. Check Redis cache (already done by cacheCheckMiddleware, but
  //    demonstrates the manual path for clarity)
  const cached = await redis.get(`aqi:current:${gridCell}`);
  if (cached) {
    return NextResponse.json(JSON.parse(cached), {
      headers: { 'X-Cache': 'HIT', 'X-Data-Age': ageHeader(cached) }
    });
  }

  // 2. Fetch from external APIs via adapter layer
  const rawData = await aqiDataService.fetchCurrent(lat, lng);

  // 3. Calculate Indian National AQI (NAQI) using deterministic engine
  const naqi = calculateNAQI(rawData.pollutants);

  // 4. Calculate US EPA AQI for comparison
  const epaAQI = calculateEPAAQI(rawData.pollutants);

  // 5. Compose response
  const response: CurrentAQIResponse = {
    aqi: naqi.value,
    aqiCategory: naqi.category,
    aqiColor: naqi.color,
    dominantPollutant: naqi.dominantPollutant,
    pollutants: rawData.pollutants,
    epaAQI: epaAQI.value,
    station: rawData.nearestStation,
    source: rawData.source,
    timestamp: rawData.timestamp,
    gridCell,
  };

  // 6. Cache in Redis
  await redis.setex(`aqi:current:${gridCell}`, 900, JSON.stringify(response));

  // 7. Async: persist to PostgreSQL for historical tracking (fire-and-forget)
  void persistAQIReading(response);

  return NextResponse.json(response, {
    headers: { 'X-Cache': 'MISS', 'X-Data-Source': rawData.source }
  });
}
```

### 3.2 Express.js Microservice (Worker)

The Express microservice runs as an **always-on process** on Railway or Render, handling tasks that are unsuitable for serverless:

```
┌─────────────────────────────────────────────────────────────────┐
│                   Express Worker Service                        │
│                   Port: 3001 (internal)                         │
│                                                                 │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │                    Cron Scheduler                          │  │
│  │                    (node-cron)                             │  │
│  │                                                           │  │
│  │  ┌──────────────────┐  ┌────────────────────────────┐     │  │
│  │  │ Every 15 min     │  │ Every 1 hour               │     │  │
│  │  │ ─────────────    │  │ ──────────────             │     │  │
│  │  │ • CPCB data      │  │ • Forecast refresh for     │     │  │
│  │  │   fetch          │  │   popular locations        │     │  │
│  │  │ • AQI calc for   │  │ • Stale cache cleanup      │     │  │
│  │  │   all monitored  │  │                            │     │  │
│  │  │   grid cells     │  │                            │     │  │
│  │  │ • Cache warming  │  │                            │     │  │
│  │  │   for top-50     │  │                            │     │  │
│  │  │   cities         │  │                            │     │  │
│  │  └──────────────────┘  └────────────────────────────┘     │  │
│  │                                                           │  │
│  │  ┌──────────────────┐  ┌────────────────────────────┐     │  │
│  │  │ Every 6 hours    │  │ Every 24 hours             │     │  │
│  │  │ ─────────────    │  │ ──────────────             │     │  │
│  │  │ • Community      │  │ • Historical data rollup   │     │  │
│  │  │   observation    │  │   (hourly → daily avg)     │     │  │
│  │  │   aggregation    │  │ • Old cache purge          │     │  │
│  │  │ • Anomaly        │  │ • Station health check     │     │  │
│  │  │   detection      │  │                            │     │  │
│  │  └──────────────────┘  └────────────────────────────┘     │  │
│  └───────────────────────────────────────────────────────────┘  │
│                                                                 │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │                   Service Modules                         │  │
│  │                                                           │  │
│  │  ┌────────────────┐  ┌─────────────────┐                  │  │
│  │  │ CPCBFetcher    │  │ BatchAQICalc    │                  │  │
│  │  │  Scrapes CPCB  │  │  Runs NAQI for  │                  │  │
│  │  │  open data     │  │  all grid cells │                  │  │
│  │  │  portal        │  │  in batch       │                  │  │
│  │  └────────────────┘  └─────────────────┘                  │  │
│  │  ┌────────────────┐  ┌─────────────────┐                  │  │
│  │  │ CommunityAgg   │  │ HistoryRollup   │                  │  │
│  │  │  Aggregates    │  │  Compresses raw  │                  │  │
│  │  │  votes, flags  │  │  readings into   │                  │  │
│  │  │  spam          │  │  hourly/daily    │                  │  │
│  │  └────────────────┘  └─────────────────┘                  │  │
│  └───────────────────────────────────────────────────────────┘  │
│                                                                 │
│  ┌───────────────────────────────────────────────────────────┐  │
│  │                   Health / Admin API                       │  │
│  │  GET  /health           → { status, uptime, lastCron }    │  │
│  │  GET  /metrics          → Prometheus-format metrics       │  │
│  │  POST /admin/cache/warm → Force cache warming             │  │
│  │  POST /admin/cron/run   → Trigger manual cron job         │  │
│  └───────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
```

**Worker communicates with the same Supabase PostgreSQL and Upstash Redis instances** as the BFF layer. No direct HTTP calls flow between the BFF and the Worker in normal operation — they share state through the database and cache.

### 3.3 GenAI Integration — Google Gemini 2.0 Flash

> [!IMPORTANT]
> Gemini is invoked **server-side only** — never from the client. The `@google/genai` SDK is imported exclusively in API route handlers and the Express worker.

**Gemini Usage Points:**

| Feature | Prompt Pattern | Deterministic Fallback |
|---|---|---|
| Health Advisory (F3) | System prompt with AQI data + household sensitivity level → structured health advice | Pre-written advisory templates per AQI category × sensitivity level |
| Activity Planning (F5) | AQI forecast + user preferences → activity window recommendations | Rule-based: if AQI < threshold → "safe window" |
| Comparative Insight (F7) | Historical data comparison → natural language summary | Template: "AQI is X% {better/worse} than {period}" |
| Community Summary (F11) | Aggregate community observations → neighborhood summary | Simple vote-weighted aggregation display |

**Prompt Engineering Pattern:**

```typescript
// lib/genai/advisory.ts

const ADVISORY_SYSTEM_PROMPT = `You are VAYURA, an air quality health advisor for India.
Given the current AQI reading and a user's health sensitivity profile,
provide a concise, actionable health advisory.

Rules:
- Use the Indian National AQI standard (CPCB categories).
- Be specific: mention the dominant pollutant and its health effects.
- Provide exactly 3 actionable recommendations.
- If AQI > 200, strongly recommend staying indoors.
- For sensitive groups (children, elderly, respiratory conditions),
  lower all thresholds by one category.
- Respond in JSON format matching the AdvisoryResponse schema.
- Never provide medical diagnoses or contradict doctor's advice.
- Keep language simple, suitable for a general audience.

CPCB AQI Categories:
  0-50: Good (Green)
  51-100: Satisfactory (Light Green)
  101-200: Moderate (Yellow)
  201-300: Poor (Orange)
  301-400: Very Poor (Red)
  401-500: Severe (Dark Red / Maroon)`;

interface AdvisoryRequest {
  aqi: number;
  category: string;
  dominantPollutant: string;
  pollutants: PollutantReadings;
  sensitivityLevel: 'low' | 'medium' | 'high' | 'very_high';
  timeOfDay: 'morning' | 'afternoon' | 'evening' | 'night';
}

async function generateAdvisory(input: AdvisoryRequest): Promise<AdvisoryResponse> {
  const cacheKey = `advisory:${hashProfile(input.sensitivityLevel)}:${aqiBucket(input.aqi)}`;

  // Check cache first
  const cached = await redis.get(cacheKey);
  if (cached) return JSON.parse(cached);

  try {
    const model = genai.getGenerativeModel({ model: 'gemini-2.0-flash' });

    const result = await model.generateContent({
      contents: [{
        role: 'user',
        parts: [{ text: JSON.stringify(input) }]
      }],
      systemInstruction: ADVISORY_SYSTEM_PROMPT,
      generationConfig: {
        responseMimeType: 'application/json',
        temperature: 0.3,       // Low temperature for consistent medical advice
        maxOutputTokens: 512,
      },
    });

    const advisory = JSON.parse(result.response.text()) as AdvisoryResponse;

    // Validate with Zod before returning
    AdvisoryResponseSchema.parse(advisory);

    // Cache for 30 minutes
    await redis.setex(cacheKey, 1800, JSON.stringify(advisory));

    return advisory;
  } catch (error) {
    // Deterministic fallback
    return getDeterministicAdvisory(input.aqi, input.sensitivityLevel);
  }
}
```

---

## 4. Data Architecture

### 4.1 PostgreSQL Schema (Supabase)

```sql
-- ══════════════════════════════════════════════════════════════
-- USERS & AUTHENTICATION
-- ══════════════════════════════════════════════════════════════

CREATE TABLE users (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email           TEXT UNIQUE NOT NULL,
  name            TEXT,
  avatar_url      TEXT,
  location_lat    DOUBLE PRECISION,
  location_lng    DOUBLE PRECISION,
  city            TEXT,
  state           TEXT,
  preferred_aqi_standard  TEXT DEFAULT 'naqi'
                  CHECK (preferred_aqi_standard IN ('naqi', 'epa')),
  language        TEXT DEFAULT 'en'
                  CHECK (language IN ('en', 'hi', 'ta', 'te', 'bn', 'mr', 'kn')),
  created_at      TIMESTAMPTZ DEFAULT now(),
  updated_at      TIMESTAMPTZ DEFAULT now()
);

-- RLS: users can only read/write their own row
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
CREATE POLICY users_self ON users
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- ══════════════════════════════════════════════════════════════
-- HOUSEHOLD MEMBERS
-- ══════════════════════════════════════════════════════════════

CREATE TABLE household_members (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name              TEXT NOT NULL,
  age_group         TEXT NOT NULL
                    CHECK (age_group IN ('infant', 'child', 'teen', 'adult', 'senior')),
  health_conditions TEXT[] DEFAULT '{}',
                    -- e.g., {'asthma', 'copd', 'heart_disease', 'diabetes', 'pregnancy'}
  sensitivity_level TEXT GENERATED ALWAYS AS (
    CASE
      WHEN 'infant' = age_group OR 'senior' = age_group
           OR array_length(health_conditions, 1) > 0
        THEN 'very_high'
      WHEN 'child' = age_group
        THEN 'high'
      WHEN 'teen' = age_group
        THEN 'medium'
      ELSE 'low'
    END
  ) STORED,
  created_at        TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_household_user ON household_members(user_id);

ALTER TABLE household_members ENABLE ROW LEVEL SECURITY;
CREATE POLICY household_self ON household_members
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- ══════════════════════════════════════════════════════════════
-- AQI CACHE / HISTORICAL READINGS
-- ══════════════════════════════════════════════════════════════

CREATE TABLE aqi_readings (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lat             DOUBLE PRECISION NOT NULL,
  lng             DOUBLE PRECISION NOT NULL,
  grid_cell       TEXT NOT NULL,            -- e.g., "28.61_77.23"
  timestamp       TIMESTAMPTZ NOT NULL,
  aqi_national    INTEGER,                  -- CPCB National AQI (0-500)
  aqi_epa         INTEGER,                  -- US EPA AQI
  dominant_pollutant TEXT,
  pollutants      JSONB NOT NULL,
  -- pollutants schema:
  -- {
  --   "pm25": { "value": 85.3, "unit": "µg/m³", "subIndex": 156 },
  --   "pm10": { "value": 142.0, "unit": "µg/m³", "subIndex": 110 },
  --   "o3":   { "value": 45.2, "unit": "µg/m³", "subIndex": 36 },
  --   "no2":  { "value": 38.1, "unit": "µg/m³", "subIndex": 48 },
  --   "so2":  { "value": 12.5, "unit": "µg/m³", "subIndex": 15 },
  --   "co":   { "value": 1.2,  "unit": "mg/m³", "subIndex": 55 },
  --   "nh3":  { "value": 22.0, "unit": "µg/m³", "subIndex": 11 },
  --   "pb":   { "value": 0.3,  "unit": "µg/m³", "subIndex": 30 }
  -- }
  source          TEXT NOT NULL
                  CHECK (source IN ('cpcb', 'openweather', 'aqicn', 'openmeteo', 'interpolated')),
  data_type       TEXT DEFAULT 'actual'
                  CHECK (data_type IN ('actual', 'forecast', 'interpolated')),
  station_id      TEXT,
  station_name    TEXT,
  created_at      TIMESTAMPTZ DEFAULT now()
);

-- Composite index for the most common query pattern
CREATE INDEX idx_aqi_grid_time ON aqi_readings(grid_cell, timestamp DESC);
CREATE INDEX idx_aqi_source_time ON aqi_readings(source, timestamp DESC);

-- Partition by month for efficient historical queries and cleanup
-- (Supabase supports declarative partitioning via SQL)
-- CREATE TABLE aqi_readings PARTITION BY RANGE (timestamp);

-- ══════════════════════════════════════════════════════════════
-- COMMUNITY OBSERVATIONS
-- ══════════════════════════════════════════════════════════════

CREATE TABLE community_observations (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  lat               DOUBLE PRECISION NOT NULL,
  lng               DOUBLE PRECISION NOT NULL,
  grid_cell         TEXT NOT NULL,
  observation_type  TEXT NOT NULL
                    CHECK (observation_type IN (
                      'smoke', 'dust', 'haze', 'clear_sky', 'construction',
                      'traffic_jam', 'industrial', 'burning', 'fog', 'other'
                    )),
  description       TEXT,
  photo_url         TEXT,
  votes_up          INTEGER DEFAULT 0,
  votes_down        INTEGER DEFAULT 0,
  is_verified       BOOLEAN DEFAULT false,
  expires_at        TIMESTAMPTZ DEFAULT (now() + INTERVAL '24 hours'),
  created_at        TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_community_grid ON community_observations(grid_cell, created_at DESC);
CREATE INDEX idx_community_active ON community_observations(expires_at)
  WHERE expires_at > now();

-- ══════════════════════════════════════════════════════════════
-- ADVISORY CACHE
-- ══════════════════════════════════════════════════════════════

CREATE TABLE advisory_cache (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  aqi_range           TEXT NOT NULL,            -- e.g., "201-300"
  health_profile_hash TEXT NOT NULL,            -- SHA-256 of sorted conditions
  advisory_text       JSONB NOT NULL,           -- full structured advisory
  generated_at        TIMESTAMPTZ DEFAULT now(),
  expires_at          TIMESTAMPTZ NOT NULL
);

CREATE UNIQUE INDEX idx_advisory_lookup
  ON advisory_cache(aqi_range, health_profile_hash)
  WHERE expires_at > now();

-- ══════════════════════════════════════════════════════════════
-- NOTIFICATION SUBSCRIPTIONS
-- ══════════════════════════════════════════════════════════════

CREATE TABLE notification_subscriptions (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  grid_cell       TEXT NOT NULL,
  location_label  TEXT,                       -- "Home", "Office", etc.
  threshold_aqi   INTEGER NOT NULL DEFAULT 200,
  channels        TEXT[] DEFAULT '{push}',    -- 'push', 'email', 'sms'
  is_active       BOOLEAN DEFAULT true,
  created_at      TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_notif_active ON notification_subscriptions(grid_cell, is_active)
  WHERE is_active = true;
```

### 4.2 Redis Cache Structure (Upstash)

```
┌───────────────────────────────────────────────────────────────────────────┐
│  Upstash Redis — Key Structure & TTLs                                    │
├─────────────────────────────────────────┬──────────┬──────────────────────┤
│ Key Pattern                             │ TTL      │ Value Type           │
├─────────────────────────────────────────┼──────────┼──────────────────────┤
│ aqi:current:{grid_cell}                 │ 15 min   │ JSON string          │
│   e.g., aqi:current:28.61_77.23         │ (900s)   │ CurrentAQIResponse   │
├─────────────────────────────────────────┼──────────┼──────────────────────┤
│ aqi:forecast:{grid_cell}                │ 1 hour   │ JSON string          │
│   e.g., aqi:forecast:28.61_77.23        │ (3600s)  │ ForecastResponse     │
├─────────────────────────────────────────┼──────────┼──────────────────────┤
│ aqi:history:{grid_cell}:{days}          │ 24 hours │ JSON string          │
│   e.g., aqi:history:28.61_77.23:30      │ (86400s) │ HistoryResponse      │
├─────────────────────────────────────────┼──────────┼──────────────────────┤
│ advisory:{profile_hash}:{aqi_bucket}    │ 30 min   │ JSON string          │
│   e.g., advisory:a3f8c2:201-300         │ (1800s)  │ AdvisoryResponse     │
├─────────────────────────────────────────┼──────────┼──────────────────────┤
│ rate_limit:{identifier}:{window}        │ 1 min    │ Integer (counter)    │
│   e.g., rate_limit:user_abc123:60s      │ (60s)    │                      │
├─────────────────────────────────────────┼──────────┼──────────────────────┤
│ session:{session_id}                    │ 24 hours │ JSON string          │
│                                         │ (86400s) │ SessionData          │
├─────────────────────────────────────────┼──────────┼──────────────────────┤
│ stations:nearby:{grid_cell}             │ 6 hours  │ JSON string          │
│   e.g., stations:nearby:28.61_77.23     │ (21600s) │ StationListResponse  │
├─────────────────────────────────────────┼──────────┼──────────────────────┤
│ community:agg:{grid_cell}               │ 1 hour   │ JSON string          │
│   e.g., community:agg:28.61_77.23       │ (3600s)  │ CommunityAggregate   │
├─────────────────────────────────────────┼──────────┼──────────────────────┤
│ popular:locations                       │ 12 hours │ JSON string (sorted  │
│                                         │ (43200s) │ set of grid_cells)   │
└─────────────────────────────────────────┴──────────┴──────────────────────┘
```

### 4.3 Core TypeScript Interfaces

```typescript
// packages/types/src/aqi.ts

/** Geographic location */
interface GeoLocation {
  lat: number;      // Latitude (-90 to 90)
  lng: number;      // Longitude (-180 to 180)
  city?: string;
  state?: string;
  country?: string; // ISO 3166-1 alpha-2, default "IN"
}

/** Grid cell identifier — snapped to 0.01° resolution */
type GridCell = string; // Format: "{lat_2dp}_{lng_2dp}" e.g., "28.61_77.23"

/** Individual pollutant reading */
interface PollutantReading {
  value: number;      // Concentration in standard units
  unit: string;       // "µg/m³" or "mg/m³"
  subIndex: number;   // Individual AQI sub-index (0-500)
  averaging: string;  // "24h" | "8h" | "1h" — averaging period
}

/** Full pollutant readings from a station or API */
interface PollutantReadings {
  pm25: PollutantReading;   // PM2.5 — 24h avg
  pm10: PollutantReading;   // PM10  — 24h avg
  o3: PollutantReading;     // Ozone — 8h avg
  no2: PollutantReading;    // NO₂   — 24h avg
  so2: PollutantReading;    // SO₂   — 24h avg
  co: PollutantReading;     // CO    — 8h avg (mg/m³)
  nh3?: PollutantReading;   // NH₃   — 24h avg (India-specific)
  pb?: PollutantReading;    // Lead  — 24h avg (India-specific)
}

/** CPCB AQI category */
type NAQICategory =
  | 'good'            // 0-50
  | 'satisfactory'    // 51-100
  | 'moderate'        // 101-200
  | 'poor'            // 201-300
  | 'very_poor'       // 301-400
  | 'severe';         // 401-500

/** Color associated with each category */
type AQIColor = '#009966' | '#58B453' | '#CAAE2E' | '#F29C33' | '#E93F33' | '#AF2D24';

/** Computed AQI result */
interface AQIResult {
  value: number;             // 0-500
  category: NAQICategory;
  color: AQIColor;
  dominantPollutant: keyof PollutantReadings;
  subIndices: Record<string, number>;
}

/** Current AQI API response */
interface CurrentAQIResponse {
  aqi: number;
  aqiCategory: NAQICategory;
  aqiColor: AQIColor;
  dominantPollutant: string;
  pollutants: PollutantReadings;
  epaAQI: number;
  station: {
    id: string;
    name: string;
    distance_km: number;
  } | null;
  source: 'cpcb' | 'openweather' | 'aqicn' | 'openmeteo';
  timestamp: string;         // ISO 8601
  gridCell: GridCell;
}

/** Forecast data point */
interface AQIForecastPoint {
  timestamp: string;         // ISO 8601
  aqi: number;
  category: NAQICategory;
  color: AQIColor;
  dominantPollutant: string;
  pm25: number;
  pm10: number;
  o3: number;
  confidence: number;        // 0-1 confidence score
}

/** Forecast API response */
interface ForecastResponse {
  gridCell: GridCell;
  hours: number;
  points: AQIForecastPoint[];
  source: string;
  generatedAt: string;
}

/** History API response */
interface HistoryResponse {
  gridCell: GridCell;
  days: number;
  readings: {
    date: string;            // YYYY-MM-DD
    avgAQI: number;
    minAQI: number;
    maxAQI: number;
    dominantPollutant: string;
    avgPollutants: PollutantReadings;
  }[];
  trend: 'improving' | 'stable' | 'worsening';
  percentChange: number;
}

// packages/types/src/household.ts

/** Age group for sensitivity classification */
type AgeGroup = 'infant' | 'child' | 'teen' | 'adult' | 'senior';

/** Known health conditions relevant to air quality */
type HealthCondition =
  | 'asthma'
  | 'copd'
  | 'heart_disease'
  | 'diabetes'
  | 'pregnancy'
  | 'allergies'
  | 'bronchitis'
  | 'lung_cancer'
  | 'none';

/** Sensitivity level (auto-computed) */
type SensitivityLevel = 'low' | 'medium' | 'high' | 'very_high';

/** Household member */
interface HouseholdMember {
  id: string;
  name: string;
  ageGroup: AgeGroup;
  healthConditions: HealthCondition[];
  sensitivityLevel: SensitivityLevel;
}

// packages/types/src/advisory.ts

/** Gemini-generated health advisory */
interface AdvisoryResponse {
  summary: string;                // 1-2 sentence overview
  severity: 'low' | 'moderate' | 'high' | 'critical';
  recommendations: {
    action: string;               // e.g., "Keep windows closed"
    priority: 'must' | 'should' | 'could';
    icon: string;                 // Icon identifier
  }[];
  outdoorGuidance: {
    safe: boolean;
    maxDurationMinutes: number | null;
    bestTimeWindow: string | null; // e.g., "6:00 AM – 8:00 AM"
  };
  sensitiveGroupWarning: string | null;
  generatedAt: string;
  expiresAt: string;
  source: 'gemini' | 'deterministic';
}

// packages/types/src/community.ts

/** Community observation types */
type ObservationType =
  | 'smoke' | 'dust' | 'haze' | 'clear_sky' | 'construction'
  | 'traffic_jam' | 'industrial' | 'burning' | 'fog' | 'other';

/** Community observation */
interface CommunityObservation {
  id: string;
  userId: string;
  userName: string;
  lat: number;
  lng: number;
  gridCell: GridCell;
  observationType: ObservationType;
  description: string | null;
  photoUrl: string | null;
  votesUp: number;
  votesDown: number;
  isVerified: boolean;
  createdAt: string;
  expiresAt: string;
}

// packages/types/src/api.ts

/** Standard API error response */
interface APIErrorResponse {
  error: string;
  code: string;
  details?: Record<string, unknown>;
  requestId?: string;
}

/** Paginated list response (cursor-based) */
interface PaginatedResponse<T> {
  data: T[];
  cursor: string | null;    // null if no more pages
  hasMore: boolean;
  total?: number;
}
```

---

## 5. API Design

### 5.1 RESTful Conventions

| Convention | Rule |
|---|---|
| **Base URL** | `/api/v1/` (versioned prefix) |
| **Resource naming** | Plural nouns: `/api/v1/households`, `/api/v1/observations` |
| **HTTP methods** | `GET` (read), `POST` (create), `PUT` (full update), `PATCH` (partial), `DELETE` (remove) |
| **Status codes** | `200` OK, `201` Created, `204` No Content, `400` Bad Request, `401` Unauthorized, `403` Forbidden, `404` Not Found, `429` Rate Limited, `500` Internal Error, `502` Upstream Error, `503` Service Unavailable |
| **Content type** | `application/json` for all request and response bodies |
| **Date format** | ISO 8601 (`2026-11-23T12:00:00Z`) |
| **Coordinates** | Decimal degrees, WGS 84, `lat` before `lng` |

### 5.2 Request / Response Schemas

#### `GET /api/v1/aqi/current?lat=28.6139&lng=77.2090`

**Query Parameters (Zod Schema):**
```typescript
const CurrentAQIQuerySchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
  standard: z.enum(['naqi', 'epa']).optional().default('naqi'),
});
```

**Response `200`:** `CurrentAQIResponse` (defined above)

#### `GET /api/v1/aqi/forecast?lat=28.6139&lng=77.2090&hours=48`

**Query Parameters:**
```typescript
const ForecastQuerySchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
  hours: z.coerce.number().int().min(1).max(72).optional().default(48),
});
```

**Response `200`:** `ForecastResponse`

#### `GET /api/v1/aqi/history?lat=28.6139&lng=77.2090&days=30`

**Query Parameters:**
```typescript
const HistoryQuerySchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
  days: z.coerce.number().int().min(1).max(365).optional().default(30),
});
```

**Response `200`:** `HistoryResponse`

#### `POST /api/v1/health/advisory`

**Request Body:**
```typescript
const AdvisoryRequestSchema = z.object({
  aqi: z.number().int().min(0).max(500),
  category: z.enum(['good', 'satisfactory', 'moderate', 'poor', 'very_poor', 'severe']),
  dominantPollutant: z.string(),
  pollutants: PollutantReadingsSchema,
  sensitivityLevel: z.enum(['low', 'medium', 'high', 'very_high']),
  timeOfDay: z.enum(['morning', 'afternoon', 'evening', 'night']),
});
```

**Response `200`:** `AdvisoryResponse`

#### `POST /api/v1/household`

**Request Body:**
```typescript
const CreateMemberSchema = z.object({
  name: z.string().min(1).max(100),
  ageGroup: z.enum(['infant', 'child', 'teen', 'adult', 'senior']),
  healthConditions: z.array(
    z.enum(['asthma', 'copd', 'heart_disease', 'diabetes', 'pregnancy',
            'allergies', 'bronchitis', 'lung_cancer', 'none'])
  ).max(10),
});
```

**Response `201`:** `{ data: HouseholdMember }`

### 5.3 Error Response Format

All errors follow a consistent structure:

```typescript
// Every error response
interface APIErrorResponse {
  error: string;        // Human-readable message
  code: string;         // Machine-readable error code
  details?: object;     // Additional context (validation errors, etc.)
  requestId?: string;   // Correlation ID for debugging
}
```

**Error Code Catalog:**

| HTTP Status | Code | Error | When |
|---|---|---|---|
| 400 | `VALIDATION_ERROR` | "Validation failed" | Zod schema validation failure |
| 400 | `INVALID_COORDINATES` | "Coordinates out of range" | lat/lng outside valid bounds |
| 401 | `AUTH_REQUIRED` | "Authentication required" | Missing or expired session |
| 403 | `FORBIDDEN` | "Access denied" | RLS violation or unauthorized action |
| 404 | `NOT_FOUND` | "Resource not found" | Requested entity does not exist |
| 409 | `CONFLICT` | "Resource already exists" | Duplicate creation attempt |
| 429 | `RATE_LIMIT` | "Rate limit exceeded" | Too many requests |
| 500 | `INTERNAL_ERROR` | "Internal server error" | Unhandled exception |
| 502 | `UPSTREAM_ERROR` | "Data source unavailable" | External API failure |
| 503 | `SERVICE_UNAVAILABLE` | "Service temporarily unavailable" | Maintenance / overload |

### 5.4 Pagination — Cursor-Based

List endpoints use **cursor-based pagination** (not offset) for stable pagination over changing data:

```typescript
// Query parameters for paginated endpoints
const PaginationQuerySchema = z.object({
  cursor: z.string().optional(),   // Opaque cursor from previous response
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
});

// Response wrapper
interface PaginatedResponse<T> {
  data: T[];
  cursor: string | null;    // null = no more pages
  hasMore: boolean;
  total?: number;            // Optional, expensive to compute
}
```

**Cursor encoding:** Base64-encoded `${timestamp}:${id}` — provides stable ordering even as new items are inserted.

### 5.5 Rate Limiting

Implemented via **Upstash Redis sliding window** (`@upstash/ratelimit`):

| Tier | Limit | Window | Identifier |
|---|---|---|---|
| Anonymous | 20 requests | 1 minute | IP address (via `x-forwarded-for`) |
| Authenticated | 60 requests | 1 minute | User ID |
| Advisory (GenAI) | 30 requests | 1 minute | User ID |
| Auth endpoints | 10 requests | 1 minute | IP address |
| Community POST | 10 requests | 1 minute | User ID |

**Rate limit headers** on every response:
```
X-RateLimit-Limit: 60
X-RateLimit-Remaining: 42
X-RateLimit-Reset: 1700741234
```

**429 response:**
```json
{
  "error": "Rate limit exceeded",
  "code": "RATE_LIMIT",
  "details": { "retryAfter": 23 }
}
```

### 5.6 API Versioning

- **Strategy:** URL prefix versioning — `/api/v1/`
- **Current:** v1 (MVP)
- **Policy:** Breaking changes require a version bump. Non-breaking additions (new optional fields, new endpoints) are added to the current version.
- **Deprecation:** Old versions supported for 6 months after successor launch, with `Sunset` header.

---

## 6. Caching Strategy

### 6.1 Multi-Layer Cache Architecture

```
Request ──► Browser Cache ──► Vercel CDN Edge ──► Redis (Upstash) ──► PostgreSQL ──► External API
               │                    │                   │                  │               │
            (SWR via             (ISR for             (Primary          (Persistent     (Source of
            React Query)          static pages)        hot cache)         store +         truth)
                                                                        cold cache)
```

### 6.2 Cache Layers Detailed

| Layer | Technology | What | TTL | Invalidation |
|---|---|---|---|---|
| **L1: Browser** | React Query `gcTime` | Query results in memory | Per-query (10-60 min) | Automatic on page unload; manual via `queryClient.invalidateQueries()` |
| **L2: Service Worker** | Workbox / Cache API | Last-known API responses | Until explicitly replaced | `NetworkFirst` strategy replaces on successful fetch |
| **L3: CDN Edge** | Vercel Edge Network | Static assets, ISR pages | Build hash (static) or ISR interval | Re-deploy (static), on-demand revalidation (ISR) |
| **L4: Redis** | Upstash Redis | Hot data: AQI, forecasts, advisories | Per-key (15 min – 24 hr) | TTL expiry; manual `DEL` on data refresh |
| **L5: PostgreSQL** | Supabase | All historical readings, user data | Persistent | Explicit `DELETE` / `UPDATE` |
| **L6: External API** | OpenWeatherMap, AQICN, etc. | Source data | N/A (rate-limited) | Polled every 15 min |

### 6.3 Stale Data Thresholds

| Data Type | Fresh | Stale (usable with warning) | Expired (must refetch) |
|---|---|---|---|
| Current AQI | 0-15 min | 15 min – 1 hr | > 1 hr |
| Forecast | 0-1 hr | 1-3 hr | > 3 hr |
| Health Advisory | 0-30 min | 30 min – 2 hr | > 2 hr |
| Historical Data | 0-24 hr | 24-72 hr | > 72 hr |
| Community Obs | 0-1 hr | 1-6 hr | > 24 hr (auto-expire) |
| Station List | 0-6 hr | 6-24 hr | > 24 hr |

**UI Treatment for Stale Data:**

- **Fresh:** Normal display, green timestamp dot.
- **Stale:** Yellow warning badge: "Data from X minutes ago — refreshing..."
- **Expired:** Red banner: "Unable to fetch latest data. Showing last known values."

### 6.4 Cache Warming

The Express worker pre-fetches data for popular locations on a schedule:

```typescript
// worker/src/jobs/cacheWarmer.ts

const TOP_CITIES: GeoLocation[] = [
  { lat: 28.6139, lng: 77.2090, city: 'Delhi' },
  { lat: 19.0760, lng: 72.8777, city: 'Mumbai' },
  { lat: 13.0827, lng: 80.2707, city: 'Chennai' },
  { lat: 12.9716, lng: 77.5946, city: 'Bengaluru' },
  { lat: 22.5726, lng: 88.3639, city: 'Kolkata' },
  { lat: 17.3850, lng: 78.4867, city: 'Hyderabad' },
  { lat: 23.0225, lng: 72.5714, city: 'Ahmedabad' },
  { lat: 18.5204, lng: 73.8567, city: 'Pune' },
  { lat: 26.8467, lng: 80.9462, city: 'Lucknow' },
  { lat: 26.9124, lng: 75.7873, city: 'Jaipur' },
  // ... top 50 Indian cities by CPCB station density
];

// Runs every 15 minutes via node-cron
async function warmCaches(): Promise<void> {
  for (const city of TOP_CITIES) {
    const gridCell = toGridCell(city.lat, city.lng);
    // Fetch and cache current AQI
    await aqiDataService.fetchAndCacheCurrent(city.lat, city.lng);
    // Fetch and cache 48-hour forecast
    await aqiDataService.fetchAndCacheForecast(city.lat, city.lng, 48);
    // Throttle to avoid rate limits on external APIs
    await sleep(500);
  }
}
```

---

## 7. External API Integration Layer

### 7.1 Adapter Pattern

Each external data source is behind a common `AQIDataAdapter` interface, allowing transparent switching and fallback.

```typescript
// packages/aqi-engine/src/adapters/types.ts

interface AQIDataAdapter {
  readonly name: string;
  readonly priority: number;        // Lower = higher priority

  /** Check if the adapter is currently healthy */
  isHealthy(): boolean;

  /** Fetch current pollutant readings for a location */
  fetchCurrent(lat: number, lng: number): Promise<RawAQIData>;

  /** Fetch hourly forecast */
  fetchForecast(lat: number, lng: number, hours: number): Promise<RawForecastData>;

  /** Fetch historical data */
  fetchHistory(lat: number, lng: number, days: number): Promise<RawHistoryData>;
}

/** Normalized raw data from any source */
interface RawAQIData {
  pollutants: Partial<PollutantReadings>;
  timestamp: string;
  source: string;
  stationId?: string;
  stationName?: string;
  stationDistance_km?: number;
  rawResponse?: unknown;      // Original API response for debugging
}
```

**Adapter Implementations:**

| Adapter | Priority | Provides | Rate Limit | Notes |
|---|---|---|---|---|
| `CPCBAdapter` | 1 (highest) | Current | Scraped/polled | Ground-truth CPCB station data |
| `AQICNAdapter` | 2 | Current, Forecast | 1000/day (free tier) | Good coverage of CPCB stations via WAQI |
| `OpenWeatherAdapter` | 3 | Current, Forecast, History | 1000/day (free tier) | Global coverage, includes weather |
| `OpenMeteoAdapter` | 4 (fallback) | Current, Forecast | Unlimited (fair use) | Free, no API key, lower accuracy for India |

### 7.2 Fallback Chain

```
┌──────────────────────────────────────────────────────────────────────┐
│                     Data Source Resolution                           │
│                                                                      │
│   Request: fetchCurrent(lat, lng)                                    │
│                                                                      │
│   ┌─────────┐   fail    ┌─────────┐   fail    ┌──────────────┐      │
│   │  CPCB   │──────────►│  AQICN  │──────────►│ OpenWeather  │      │
│   │ Adapter │           │ Adapter │           │   Adapter    │      │
│   └────┬────┘           └────┬────┘           └──────┬───────┘      │
│        │ success             │ success               │ success      │
│        ▼                     ▼                       ▼              │
│   ┌─────────────────────────────────────────────────────────────┐    │
│   │               Normalize to internal schema                  │    │
│   │            Calculate NAQI + EPA sub-indices                 │    │
│   └─────────────────────────────┬───────────────────────────────┘    │
│                                 │                                    │
│                       fail on all 3                                   │
│                                 │                                    │
│                                 ▼                                    │
│   ┌──────────────┐   miss    ┌──────────────────────┐               │
│   │ OpenMeteo    │──────────►│  Redis/PG Stale      │               │
│   │ (Free        │           │  Cache Fallback      │               │
│   │  Fallback)   │           │  (with stale banner) │               │
│   └──────┬───────┘           └──────────┬───────────┘               │
│          │ success                      │ found                     │
│          ▼                              ▼                           │
│   ┌─────────────────────────────────────────────────────────────┐    │
│   │                  Return to caller                           │    │
│   │            (with X-Data-Source header)                       │    │
│   └─────────────────────────────────────────────────────────────┘    │
│                                                                      │
│                       miss on stale cache                            │
│                              │                                       │
│                              ▼                                       │
│   ┌─────────────────────────────────────────────────────────────┐    │
│   │      Return 503 { error: "No data available",              │    │
│   │                   code: "DATA_UNAVAILABLE" }                │    │
│   └─────────────────────────────────────────────────────────────┘    │
└──────────────────────────────────────────────────────────────────────┘
```

### 7.3 Circuit Breaker Pattern

Each adapter has an independent circuit breaker to prevent cascading failures:

```typescript
// lib/api/circuitBreaker.ts

interface CircuitBreakerConfig {
  failureThreshold: number;    // Consecutive failures before OPEN
  successThreshold: number;    // Successes in HALF_OPEN before CLOSED
  timeout: number;             // ms to wait in OPEN before HALF_OPEN
}

type CircuitState = 'CLOSED' | 'OPEN' | 'HALF_OPEN';

const DEFAULT_CONFIG: CircuitBreakerConfig = {
  failureThreshold: 5,       // 5 consecutive failures → OPEN
  successThreshold: 3,       // 3 successes in HALF_OPEN → CLOSED
  timeout: 60_000,           // 60s before retry
};
```

**State Transitions:**

```
CLOSED ──(5 failures)──► OPEN ──(60s elapsed)──► HALF_OPEN
  ▲                                                 │
  │                                                 │
  └────────────(3 successes)────────────────────────┘
                                                    │
                                       (1 failure)──► OPEN
```

**Per-Adapter Configuration:**

| Adapter | Failure Threshold | Timeout | Notes |
|---|---|---|---|
| CPCB | 3 | 120s | Aggressive re-open — CPCB data is highest priority |
| AQICN | 5 | 60s | Standard configuration |
| OpenWeatherMap | 5 | 60s | Standard configuration |
| OpenMeteo | 10 | 30s | Very tolerant — this is the last-resort free fallback |

### 7.4 Request Deduplication

Concurrent identical requests (same adapter, same grid cell, within a dedup window) are collapsed into a single upstream call:

```typescript
// lib/api/deduplicator.ts

class RequestDeduplicator {
  private inflight = new Map<string, Promise<unknown>>();

  async dedupe<T>(key: string, fetcher: () => Promise<T>): Promise<T> {
    if (this.inflight.has(key)) {
      return this.inflight.get(key) as Promise<T>;
    }

    const promise = fetcher().finally(() => {
      this.inflight.delete(key);
    });

    this.inflight.set(key, promise);
    return promise;
  }
}

// Usage:
const deduplicator = new RequestDeduplicator();

async function fetchCurrent(lat: number, lng: number): Promise<CurrentAQIResponse> {
  const gridCell = toGridCell(lat, lng);
  return deduplicator.dedupe(`current:${gridCell}`, async () => {
    // Actual fetch logic
    return await adapterChain.fetchCurrent(lat, lng);
  });
}
```

### 7.5 Response Normalization

All adapters normalize their responses to the internal `RawAQIData` schema before AQI calculation. This decouples the AQI engine from individual API response formats.

```typescript
// adapters/openweather.ts — normalization example

function normalizeOpenWeatherResponse(raw: OWMPollutionResponse): RawAQIData {
  const components = raw.list[0].components;
  return {
    pollutants: {
      pm25: { value: components.pm2_5, unit: 'µg/m³', subIndex: 0, averaging: '24h' },
      pm10: { value: components.pm10, unit: 'µg/m³', subIndex: 0, averaging: '24h' },
      o3:   { value: components.o3,   unit: 'µg/m³', subIndex: 0, averaging: '8h' },
      no2:  { value: components.no2,  unit: 'µg/m³', subIndex: 0, averaging: '24h' },
      so2:  { value: components.so2,  unit: 'µg/m³', subIndex: 0, averaging: '24h' },
      co:   { value: components.co / 1000, unit: 'mg/m³', subIndex: 0, averaging: '8h' },
      nh3:  { value: components.nh3,  unit: 'µg/m³', subIndex: 0, averaging: '24h' },
    },
    timestamp: new Date(raw.list[0].dt * 1000).toISOString(),
    source: 'openweather',
  };
  // Note: subIndex values are set to 0 here — the AQI engine calculates them
}
```

---

## 8. Infrastructure & Deployment

### 8.1 Deployment Architecture

```
┌──────────────────────────────────────────────────────────────────────────┐
│                           PRODUCTION                                     │
│                                                                          │
│  ┌────────────────────────────────────────────────────────┐              │
│  │                    Vercel                               │              │
│  │                                                        │              │
│  │  ┌──────────────────┐  ┌────────────────────────────┐  │              │
│  │  │ Edge Network     │  │  Serverless Functions       │  │              │
│  │  │ (CDN + Edge      │  │  (Node.js 20)              │  │              │
│  │  │  Middleware)      │  │                            │  │              │
│  │  │                  │  │  /api/aqi/*    → 10s timeout│  │              │
│  │  │  Static assets   │  │  /api/health/* → 30s timeout│  │              │
│  │  │  ISR pages       │  │  /api/auth/*  → 10s timeout│  │              │
│  │  │  Edge functions  │  │  /api/*       → 10s timeout│  │              │
│  │  └──────────────────┘  └────────────────────────────┘  │              │
│  │                                                        │              │
│  │  Environment Variables:                                │              │
│  │    SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_KEY             │
│  │    UPSTASH_REDIS_REST_URL, UPSTASH_REDIS_REST_TOKEN                  │
│  │    GOOGLE_GENAI_API_KEY                                │              │
│  │    OPENWEATHERMAP_API_KEY                              │              │
│  │    AQICN_API_TOKEN                                     │              │
│  │    NEXTAUTH_SECRET, NEXTAUTH_URL                       │              │
│  │    GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET              │              │
│  │    SENTRY_DSN                                          │              │
│  └────────────────────────────────────────────────────────┘              │
│                                                                          │
│  ┌────────────────────────────────────────────────────────┐              │
│  │              Railway / Render                           │              │
│  │                                                        │              │
│  │  ┌──────────────────────────────────────────────────┐  │              │
│  │  │  Express Worker Service                          │  │              │
│  │  │  (Always-on, Node.js 20)                        │  │              │
│  │  │                                                  │  │              │
│  │  │  Port: 3001 (internal health checks)             │  │              │
│  │  │  Memory: 512 MB                                  │  │              │
│  │  │  Auto-restart: enabled                           │  │              │
│  │  │  Health check: GET /health every 60s             │  │              │
│  │  └──────────────────────────────────────────────────┘  │              │
│  └────────────────────────────────────────────────────────┘              │
│                                                                          │
│  ┌────────────────────────────────────────────────────────┐              │
│  │                    Supabase                             │              │
│  │                                                        │              │
│  │  PostgreSQL 15 (ap-south-1 / Mumbai region)            │              │
│  │  ├── pgbouncer connection pooler (port 6543)           │              │
│  │  ├── Row Level Security on all user tables             │              │
│  │  ├── Realtime subscriptions (future: live AQI)         │              │
│  │  └── Daily automated backups                           │              │
│  └────────────────────────────────────────────────────────┘              │
│                                                                          │
│  ┌────────────────────────────────────────────────────────┐              │
│  │                    Upstash Redis                        │              │
│  │                                                        │              │
│  │  Serverless Redis (ap-south-1 / Mumbai region)         │              │
│  │  ├── REST API (compatible with serverless)             │              │
│  │  ├── Max memory: 256 MB (Free) / 1 GB (Pro)           │              │
│  │  ├── Eviction: volatile-lru                            │              │
│  │  └── TLS: enabled                                      │              │
│  └────────────────────────────────────────────────────────┘              │
│                                                                          │
│  ┌────────────────────────────────────────────────────────┐              │
│  │                    Monitoring                           │              │
│  │                                                        │              │
│  │  Sentry ──── Error tracking, performance monitoring    │              │
│  │  Vercel Analytics ──── Web Vitals, page performance    │              │
│  └────────────────────────────────────────────────────────┘              │
└──────────────────────────────────────────────────────────────────────────┘
```

### 8.2 CI/CD Pipeline — GitHub Actions

```yaml
# .github/workflows/ci.yml  (conceptual overview)

name: CI/CD Pipeline

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main]

jobs:
  # ─── Stage 1: Lint + Type Check ───────────────────────
  lint:
    runs-on: ubuntu-latest
    steps:
      - checkout
      - setup Node.js 20
      - pnpm install --frozen-lockfile
      - pnpm run lint              # ESLint
      - pnpm run typecheck         # tsc --noEmit
      - pnpm run format:check      # Prettier

  # ─── Stage 2: Unit + Integration Tests ────────────────
  test:
    runs-on: ubuntu-latest
    needs: lint
    services:
      redis:
        image: redis:7-alpine
        ports: [6379:6379]
    steps:
      - checkout
      - setup Node.js 20
      - pnpm install --frozen-lockfile
      - pnpm run test:unit         # Vitest — unit tests
      - pnpm run test:integration  # Vitest + Supertest — API tests
      - upload coverage to Codecov

  # ─── Stage 3: E2E Tests ──────────────────────────────
  e2e:
    runs-on: ubuntu-latest
    needs: test
    steps:
      - checkout
      - setup Node.js 20
      - pnpm install --frozen-lockfile
      - npx playwright install --with-deps
      - pnpm run build
      - pnpm run test:e2e          # Playwright

  # ─── Stage 4: Build + Deploy ─────────────────────────
  deploy-preview:
    if: github.event_name == 'pull_request'
    needs: [test, e2e]
    runs-on: ubuntu-latest
    steps:
      - Vercel Preview Deployment (automatic via Vercel GitHub integration)

  deploy-production:
    if: github.ref == 'refs/heads/main'
    needs: [test, e2e]
    runs-on: ubuntu-latest
    steps:
      - Vercel Production Deployment
      - Railway Worker Deployment (via Railway CLI)
      - Sentry Release + Source Maps upload
      - Lighthouse CI audit (performance budget check)
```

**Pipeline Stages:**

```
PR Created
    │
    ▼
┌─────────┐    ┌──────────┐    ┌──────────┐    ┌──────────────┐
│  Lint   │───►│  Unit    │───►│   E2E   │───►│   Preview    │
│  Type   │    │  Tests   │    │  Tests   │    │   Deploy     │
│  Check  │    │ (Vitest) │    │(Playwright│    │  (Vercel)    │
└─────────┘    └──────────┘    └──────────┘    └──────────────┘
                                                     │
                                              PR Merged to main
                                                     │
                                                     ▼
                                              ┌──────────────┐
                                              │  Production  │
                                              │   Deploy     │
                                              │ Vercel +     │
                                              │ Railway      │
                                              └──────┬───────┘
                                                     │
                                              ┌──────▼───────┐
                                              │ Lighthouse   │
                                              │ CI Audit     │
                                              │ Sentry       │
                                              │ Release      │
                                              └──────────────┘
```

### 8.3 Environment Configuration

| Variable | Required By | Sensitive | Notes |
|---|---|---|---|
| `SUPABASE_URL` | BFF + Worker | No | Supabase project URL |
| `SUPABASE_ANON_KEY` | BFF | No | Public anon key (safe for client, but we keep it server-side) |
| `SUPABASE_SERVICE_ROLE_KEY` | Worker | **Yes** | Full admin access — never expose |
| `UPSTASH_REDIS_REST_URL` | BFF + Worker | No | Upstash REST endpoint |
| `UPSTASH_REDIS_REST_TOKEN` | BFF + Worker | **Yes** | Upstash auth token |
| `GOOGLE_GENAI_API_KEY` | BFF | **Yes** | Gemini 2.0 Flash API key |
| `OPENWEATHERMAP_API_KEY` | BFF + Worker | **Yes** | OWM API key |
| `AQICN_API_TOKEN` | BFF + Worker | **Yes** | WAQI / AQICN token |
| `NEXTAUTH_SECRET` | BFF | **Yes** | JWT signing secret |
| `NEXTAUTH_URL` | BFF | No | Canonical app URL |
| `GOOGLE_CLIENT_ID` | BFF | No | Google OAuth client |
| `GOOGLE_CLIENT_SECRET` | BFF | **Yes** | Google OAuth secret |
| `SENTRY_DSN` | BFF + Worker | No | Sentry error reporting |
| `WORKER_API_SECRET` | Worker | **Yes** | Secret for admin endpoints on the worker |

---

## 9. Scalability Considerations

### 9.1 Geo-Grid System

All location-based queries are **snapped to a 0.01° grid** (approximately 1.1 km at Indian latitudes). This prevents cache fragmentation from slightly different coordinates and allows efficient spatial queries.

```typescript
// packages/aqi-engine/src/geo.ts

/**
 * Snap coordinates to a 0.01° grid cell.
 * At latitude 28.6° (Delhi), 0.01° ≈ 1.11 km (lat) × 0.98 km (lng).
 * This provides ~1 km² granularity — sufficient for urban AQI mapping.
 */
export function toGridCell(lat: number, lng: number): GridCell {
  const snappedLat = Math.round(lat * 100) / 100;
  const snappedLng = Math.round(lng * 100) / 100;
  return `${snappedLat.toFixed(2)}_${snappedLng.toFixed(2)}`;
}

/**
 * Parse a grid cell back to coordinates (center of cell).
 */
export function fromGridCell(cell: GridCell): { lat: number; lng: number } {
  const [lat, lng] = cell.split('_').map(Number);
  return { lat, lng };
}

/**
 * Find neighboring grid cells (8 surrounding + self = 9 cells).
 * Useful for nearby station lookups and community observation aggregation.
 */
export function getNeighborCells(cell: GridCell): GridCell[] {
  const { lat, lng } = fromGridCell(cell);
  const delta = 0.01;
  const cells: GridCell[] = [];
  for (let dLat = -delta; dLat <= delta; dLat += delta) {
    for (let dLng = -delta; dLng <= delta; dLng += delta) {
      cells.push(toGridCell(lat + dLat, lng + dLng));
    }
  }
  return cells;
}
```

**Coverage estimate for India:**

```
India bounding box: ~8°N to ~37°N, ~68°E to ~97°E
Grid cells: (37-8)/0.01 × (97-68)/0.01 = 2900 × 2900 = 8,410,000 total cells
Active (populated) cells: estimated ~50,000-200,000
Monitored (CPCB station) cells: ~800 (matching ~800 CPCB stations)
```

### 9.2 Database Indexing Strategy

```sql
-- Primary query patterns and their indexes:

-- 1. Current AQI lookup by grid cell (most frequent query)
CREATE INDEX idx_aqi_grid_time
  ON aqi_readings(grid_cell, timestamp DESC);

-- 2. Historical queries filtered by source
CREATE INDEX idx_aqi_source_time
  ON aqi_readings(source, timestamp DESC);

-- 3. User lookup by email (auth)
CREATE UNIQUE INDEX idx_users_email
  ON users(email);

-- 4. Household members for a user
CREATE INDEX idx_household_user
  ON household_members(user_id);

-- 5. Active community observations (not expired) in a grid area
CREATE INDEX idx_community_active_grid
  ON community_observations(grid_cell, created_at DESC)
  WHERE expires_at > now();

-- 6. Notification subscriptions for a grid cell (triggered by worker)
CREATE INDEX idx_notif_grid_active
  ON notification_subscriptions(grid_cell)
  WHERE is_active = true;

-- 7. Advisory cache lookup (unique composite)
CREATE UNIQUE INDEX idx_advisory_lookup
  ON advisory_cache(aqi_range, health_profile_hash)
  WHERE expires_at > now();
```

### 9.3 Connection Pooling

| Component | Connection Method | Pool Size | Notes |
|---|---|---|---|
| Vercel Serverless → Supabase | pgbouncer (port 6543) | Transaction mode, shared pool | Required for serverless — connection-per-request is unsustainable |
| Express Worker → Supabase | Direct connection (port 5432) | 10 connections (via `pg` pool) | Always-on process can hold persistent connections |
| Vercel Serverless → Upstash | REST API (HTTP) | Connectionless | Upstash REST is stateless, no pool needed |
| Express Worker → Upstash | `@upstash/redis` REST client | Connectionless | Same REST-based approach |

**Supabase pgbouncer configuration:**

```
# Connection string for serverless (BFF)
DATABASE_URL=postgresql://postgres:[password]@[project].supabase.co:6543/postgres?pgbouncer=true

# Connection string for always-on worker
DATABASE_URL_DIRECT=postgresql://postgres:[password]@[project].supabase.co:5432/postgres
```

### 9.4 Serverless Cold Start Mitigation

| Strategy | Implementation | Expected Impact |
|---|---|---|
| **Minimal function size** | Dynamic imports for Gemini SDK, database clients; tree-shaking | Reduce bundle → faster cold start |
| **Edge Runtime for lightweight routes** | Use `export const runtime = 'edge'` for `/api/aqi/current` cache-hit path | <50ms cold start (Edge is V8 isolates) |
| **Vercel Fluid Compute** | Configure `maxDuration` on functions; Vercel keeps warm based on traffic | Warm instances for popular endpoints |
| **Connection reuse** | Module-level `const redis = new Redis(...)` — Vercel reuses across invocations in same instance | Avoid re-connecting on warm starts |
| **Lazy initialization** | Gemini model, Supabase client initialized on first use, cached at module scope | Zero-cost if not used in a given request |

```typescript
// lib/supabase/server.ts — connection reuse pattern

import { createClient } from '@supabase/supabase-js';

let _supabase: ReturnType<typeof createClient> | null = null;

export function getSupabaseAdmin() {
  if (!_supabase) {
    _supabase = createClient(
      process.env.SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      { db: { schema: 'public' } }
    );
  }
  return _supabase;
}
```

### 9.5 Scaling Projections (MVP → Growth)

| Metric | MVP (Month 1-3) | Growth (Month 4-12) | Scale Concern |
|---|---|---|---|
| **DAU** | 100-1,000 | 10,000-100,000 | Vercel free tier → Pro plan |
| **API calls/day** | 5,000-50,000 | 500,000-5,000,000 | Redis cache reduces upstream calls by ~90% |
| **DB rows (aqi_readings)** | ~100K | ~10M | Partitioning by month; archival strategy |
| **Redis memory** | ~10 MB | ~200 MB | Upstash auto-scaling; LRU eviction for cold cells |
| **Gemini API calls/day** | ~1,000 | ~20,000 | Advisory caching reduces by ~80%; budget monitoring |
| **External API calls/day** | ~5,000 | ~20,000 | Cache warming covers top cities; long-tail on-demand |

---

## 10. Proposed Project Folder Structure

```
vayura/
├── apps/
│   ├── web/                            # Next.js 14+ application
│   │   ├── src/
│   │   │   ├── app/                    # App Router — pages, layouts, API routes
│   │   │   │   ├── (auth)/             # Auth route group (minimal layout)
│   │   │   │   │   ├── layout.tsx      # Centered card layout
│   │   │   │   │   ├── login/
│   │   │   │   │   │   └── page.tsx
│   │   │   │   │   ├── register/
│   │   │   │   │   │   └── page.tsx
│   │   │   │   │   └── verify/
│   │   │   │   │       └── page.tsx
│   │   │   │   ├── (dashboard)/        # Main app route group (full layout)
│   │   │   │   │   ├── layout.tsx      # Sidebar + header layout
│   │   │   │   │   ├── page.tsx        # Dashboard home
│   │   │   │   │   ├── forecast/
│   │   │   │   │   │   └── page.tsx
│   │   │   │   │   ├── household/
│   │   │   │   │   │   └── page.tsx
│   │   │   │   │   ├── advisory/
│   │   │   │   │   │   └── page.tsx
│   │   │   │   │   ├── activity/
│   │   │   │   │   │   └── page.tsx
│   │   │   │   │   ├── map/
│   │   │   │   │   │   └── page.tsx
│   │   │   │   │   ├── history/
│   │   │   │   │   │   └── page.tsx
│   │   │   │   │   ├── community/
│   │   │   │   │   │   └── page.tsx
│   │   │   │   │   ├── alerts/
│   │   │   │   │   │   └── page.tsx
│   │   │   │   │   └── settings/
│   │   │   │   │       └── page.tsx
│   │   │   │   ├── api/                # BFF API route handlers
│   │   │   │   │   ├── v1/
│   │   │   │   │   │   ├── aqi/
│   │   │   │   │   │   │   ├── current/
│   │   │   │   │   │   │   │   └── route.ts
│   │   │   │   │   │   │   ├── forecast/
│   │   │   │   │   │   │   │   └── route.ts
│   │   │   │   │   │   │   └── history/
│   │   │   │   │   │   │       └── route.ts
│   │   │   │   │   │   ├── health/
│   │   │   │   │   │   │   └── advisory/
│   │   │   │   │   │   │       └── route.ts
│   │   │   │   │   │   ├── household/
│   │   │   │   │   │   │   └── route.ts
│   │   │   │   │   │   ├── activity/
│   │   │   │   │   │   │   └── plan/
│   │   │   │   │   │   │       └── route.ts
│   │   │   │   │   │   ├── community/
│   │   │   │   │   │   │   └── observations/
│   │   │   │   │   │   │       └── route.ts
│   │   │   │   │   │   └── stations/
│   │   │   │   │   │       └── nearby/
│   │   │   │   │   │           └── route.ts
│   │   │   │   │   └── auth/
│   │   │   │   │       └── [...nextauth]/
│   │   │   │   │           └── route.ts
│   │   │   │   ├── layout.tsx          # Root layout
│   │   │   │   ├── loading.tsx         # Global loading
│   │   │   │   ├── error.tsx           # Global error boundary
│   │   │   │   ├── not-found.tsx       # 404
│   │   │   │   └── manifest.ts         # PWA manifest
│   │   │   │
│   │   │   ├── components/             # React components
│   │   │   │   ├── ui/                 # shadcn/ui primitives
│   │   │   │   │   ├── button.tsx
│   │   │   │   │   ├── card.tsx
│   │   │   │   │   ├── dialog.tsx
│   │   │   │   │   ├── input.tsx
│   │   │   │   │   ├── select.tsx
│   │   │   │   │   ├── badge.tsx
│   │   │   │   │   ├── skeleton.tsx
│   │   │   │   │   ├── tooltip.tsx
│   │   │   │   │   └── sheet.tsx
│   │   │   │   ├── aqi/                # AQI-specific components
│   │   │   │   │   ├── AQIHeroCard.tsx
│   │   │   │   │   ├── AQIGauge.tsx
│   │   │   │   │   ├── PollutantBreakdown.tsx
│   │   │   │   │   ├── AQIBadge.tsx
│   │   │   │   │   ├── AQITrendLine.tsx
│   │   │   │   │   └── StaleDataBanner.tsx
│   │   │   │   ├── household/          # Household management
│   │   │   │   │   ├── MemberList.tsx
│   │   │   │   │   ├── MemberCard.tsx
│   │   │   │   │   ├── AddMemberDialog.tsx
│   │   │   │   │   ├── HealthConditionTags.tsx
│   │   │   │   │   └── HouseholdStatusRibbon.tsx
│   │   │   │   ├── advisory/           # Health advisory
│   │   │   │   │   ├── AdvisoryCard.tsx
│   │   │   │   │   ├── RecommendationList.tsx
│   │   │   │   │   └── OutdoorGuidance.tsx
│   │   │   │   ├── map/                # Map components
│   │   │   │   │   ├── AQIMap.tsx
│   │   │   │   │   ├── StationMarker.tsx
│   │   │   │   │   ├── HeatmapOverlay.tsx
│   │   │   │   │   └── MapControls.tsx
│   │   │   │   ├── charts/             # Chart components (Recharts)
│   │   │   │   │   ├── ForecastChart.tsx
│   │   │   │   │   ├── HistoryChart.tsx
│   │   │   │   │   ├── PollutantRadar.tsx
│   │   │   │   │   └── MiniSparkline.tsx
│   │   │   │   ├── community/          # Community features
│   │   │   │   │   ├── ObservationFeed.tsx
│   │   │   │   │   ├── ObservationCard.tsx
│   │   │   │   │   └── SubmitObservationDialog.tsx
│   │   │   │   └── layout/             # Layout components
│   │   │   │       ├── Sidebar.tsx
│   │   │   │       ├── MobileBottomNav.tsx
│   │   │   │       ├── Header.tsx
│   │   │   │       └── LocationSelector.tsx
│   │   │   │
│   │   │   ├── lib/                    # Shared utilities & logic
│   │   │   │   ├── aqi/                # AQI calculation (re-exports from package)
│   │   │   │   │   └── index.ts
│   │   │   │   ├── api/                # API client functions
│   │   │   │   │   ├── client.ts       # Configured fetch wrapper
│   │   │   │   │   ├── aqi.ts          # AQI API calls
│   │   │   │   │   ├── advisory.ts     # Advisory API calls
│   │   │   │   │   ├── household.ts    # Household CRUD
│   │   │   │   │   └── community.ts    # Community API calls
│   │   │   │   ├── auth/               # Auth configuration
│   │   │   │   │   ├── config.ts       # Supabase Auth config
│   │   │   │   │   └── session.ts      # Session helpers
│   │   │   │   ├── cache/              # Cache utilities
│   │   │   │   │   ├── redis.ts        # Upstash Redis client
│   │   │   │   │   └── keys.ts         # Cache key builders
│   │   │   │   ├── genai/              # Gemini integration
│   │   │   │   │   ├── client.ts       # GenAI SDK setup
│   │   │   │   │   ├── advisory.ts     # Advisory prompt engineering
│   │   │   │   │   └── fallback.ts     # Deterministic fallbacks
│   │   │   │   ├── geo/                # Geo utilities
│   │   │   │   │   └── grid.ts         # Grid cell functions
│   │   │   │   ├── middleware/         # API middleware
│   │   │   │   │   ├── rateLimit.ts
│   │   │   │   │   ├── auth.ts
│   │   │   │   │   ├── validate.ts
│   │   │   │   │   └── cacheCheck.ts
│   │   │   │   ├── supabase/           # Supabase clients
│   │   │   │   │   ├── server.ts       # Server-side client
│   │   │   │   │   └── client.ts       # Browser client (anon key)
│   │   │   │   └── validators/         # Zod schemas
│   │   │   │       ├── aqi.ts
│   │   │   │       ├── household.ts
│   │   │   │       ├── community.ts
│   │   │   │       └── common.ts
│   │   │   │
│   │   │   ├── hooks/                  # Custom React hooks
│   │   │   │   ├── useCurrentAQI.ts
│   │   │   │   ├── useAQIForecast.ts
│   │   │   │   ├── useAQIHistory.ts
│   │   │   │   ├── useHealthAdvisory.ts
│   │   │   │   ├── useHousehold.ts
│   │   │   │   ├── useGeolocation.ts
│   │   │   │   └── useOfflineStatus.ts
│   │   │   │
│   │   │   ├── stores/                 # Zustand state stores
│   │   │   │   ├── userStore.ts
│   │   │   │   ├── aqiStore.ts
│   │   │   │   ├── locationStore.ts
│   │   │   │   └── householdStore.ts
│   │   │   │
│   │   │   ├── types/                  # App-specific TypeScript types
│   │   │   │   └── index.ts            # Re-exports from @vayura/types
│   │   │   │
│   │   │   └── styles/                 # Global styles
│   │   │       └── globals.css         # Tailwind directives + custom CSS
│   │   │
│   │   ├── public/                     # Static assets
│   │   │   ├── icons/                  # App icons, favicon
│   │   │   ├── images/                 # Static images
│   │   │   └── sw.js                   # Generated service worker
│   │   │
│   │   ├── tests/                      # Test files
│   │   │   ├── unit/                   # Vitest unit tests
│   │   │   │   ├── aqi-engine.test.ts
│   │   │   │   ├── grid.test.ts
│   │   │   │   ├── stores/
│   │   │   │   └── components/
│   │   │   ├── integration/            # API route tests (Supertest)
│   │   │   │   ├── aqi-current.test.ts
│   │   │   │   ├── advisory.test.ts
│   │   │   │   └── household.test.ts
│   │   │   └── e2e/                    # Playwright E2E tests
│   │   │       ├── dashboard.spec.ts
│   │   │       ├── household.spec.ts
│   │   │       └── advisory.spec.ts
│   │   │
│   │   ├── next.config.ts              # Next.js configuration
│   │   ├── tailwind.config.ts          # Tailwind configuration
│   │   ├── tsconfig.json
│   │   ├── vitest.config.ts
│   │   ├── playwright.config.ts
│   │   └── package.json
│   │
│   └── worker/                         # Express.js microservice
│       ├── src/
│       │   ├── index.ts                # Entry point, Express app setup
│       │   ├── config.ts               # Environment config
│       │   ├── jobs/                   # Cron job definitions
│       │   │   ├── scheduler.ts        # node-cron scheduler setup
│       │   │   ├── cpcbFetch.ts        # CPCB data fetching (every 15 min)
│       │   │   ├── cacheWarmer.ts      # Pre-fetch popular locations
│       │   │   ├── historyRollup.ts    # Aggregate hourly → daily
│       │   │   ├── communityAgg.ts     # Community observation aggregation
│       │   │   └── staleCleanup.ts     # Purge expired cache/data
│       │   ├── services/               # Business logic
│       │   │   ├── aqiCalculator.ts    # Batch AQI calculation
│       │   │   ├── notifier.ts         # Push notification dispatcher
│       │   │   └── anomalyDetector.ts  # Flag unusual AQI readings
│       │   ├── adapters/               # External API adapters
│       │   │   ├── types.ts            # AQIDataAdapter interface
│       │   │   ├── cpcb.ts             # CPCB Open Data adapter
│       │   │   ├── aqicn.ts            # AQICN / WAQI adapter
│       │   │   ├── openweather.ts      # OpenWeatherMap adapter
│       │   │   ├── openmeteo.ts        # OpenMeteo adapter (free fallback)
│       │   │   └── adapterChain.ts     # Fallback chain orchestrator
│       │   ├── middleware/             # Express middleware
│       │   │   ├── auth.ts             # Admin API auth (API secret)
│       │   │   └── logging.ts          # Structured logging
│       │   └── routes/                 # Express routes (health, admin)
│       │       ├── health.ts
│       │       └── admin.ts
│       ├── tests/
│       │   ├── jobs/
│       │   ├── services/
│       │   └── adapters/
│       ├── Dockerfile                  # Container for Railway/Render
│       ├── tsconfig.json
│       └── package.json
│
├── packages/                           # Shared packages (Turborepo workspaces)
│   ├── aqi-engine/                     # Core AQI calculation library
│   │   ├── src/
│   │   │   ├── index.ts                # Public API
│   │   │   ├── naqi.ts                 # Indian National AQI (CPCB standard)
│   │   │   ├── epa.ts                  # US EPA AQI calculation
│   │   │   ├── breakpoints.ts          # AQI breakpoint tables
│   │   │   ├── subindex.ts             # Sub-index calculation
│   │   │   └── categories.ts           # Category mapping & colors
│   │   ├── tests/
│   │   │   ├── naqi.test.ts
│   │   │   └── epa.test.ts
│   │   ├── tsconfig.json
│   │   └── package.json
│   │
│   ├── types/                          # Shared TypeScript type definitions
│   │   ├── src/
│   │   │   ├── index.ts
│   │   │   ├── aqi.ts
│   │   │   ├── household.ts
│   │   │   ├── advisory.ts
│   │   │   ├── community.ts
│   │   │   ├── api.ts
│   │   │   └── geo.ts
│   │   ├── tsconfig.json
│   │   └── package.json
│   │
│   └── validators/                     # Shared Zod validation schemas
│       ├── src/
│       │   ├── index.ts
│       │   ├── aqi.ts
│       │   ├── household.ts
│       │   ├── community.ts
│       │   └── common.ts
│       ├── tsconfig.json
│       └── package.json
│
├── docs/                               # Documentation
│   ├── PRD.md                          # Product Requirements Document
│   ├── SYSTEM_ARCHITECTURE.md          # This document
│   ├── FEATURES.md                     # Feature specifications
│   ├── AQI_CALCULATION_ENGINE.md       # AQI calculation deep-dive
│   ├── API_REFERENCE.md                # Full API reference
│   └── GENAI_STRATEGY.md              # GenAI integration guide
│
├── .github/                            # GitHub configuration
│   ├── workflows/
│   │   ├── ci.yml                      # CI pipeline
│   │   ├── deploy-preview.yml          # Preview deployment
│   │   └── deploy-production.yml       # Production deployment
│   ├── PULL_REQUEST_TEMPLATE.md
│   └── CODEOWNERS
│
├── .env.example                        # Environment variable template
├── .eslintrc.cjs                       # ESLint configuration
├── .prettierrc                         # Prettier configuration
├── turbo.json                          # Turborepo pipeline configuration
├── pnpm-workspace.yaml                 # pnpm workspace definition
├── package.json                        # Root workspace package.json
├── tsconfig.base.json                  # Base TypeScript configuration
└── README.md                           # Project README
```

### Turborepo Pipeline Configuration

```json
{
  "$schema": "https://turbo.build/schema.json",
  "globalDependencies": ["**/.env.*local"],
  "pipeline": {
    "build": {
      "dependsOn": ["^build"],
      "outputs": [".next/**", "!.next/cache/**", "dist/**"]
    },
    "lint": {},
    "typecheck": {
      "dependsOn": ["^build"]
    },
    "test:unit": {
      "dependsOn": ["^build"]
    },
    "test:integration": {
      "dependsOn": ["build"]
    },
    "test:e2e": {
      "dependsOn": ["build"]
    },
    "dev": {
      "cache": false,
      "persistent": true
    }
  }
}
```

---

## Appendix A: Security Considerations

| Area | Measure |
|---|---|
| **Authentication** | Supabase Auth.js v5 with JWT strategy; Google OAuth + email magic links; session tokens stored in HTTP-only cookies |
| **Authorization** | Supabase Row Level Security (RLS) on all user-data tables; server-side session validation on every API route |
| **Input Validation** | Zod schemas on every API endpoint; parameterized queries (Supabase client library handles this) |
| **API Keys** | All keys in environment variables; never sent to client; Vercel encrypts at rest |
| **CORS** | Restricted to production domain + localhost (dev); `credentials: 'include'` |
| **Rate Limiting** | Upstash Redis sliding window; per-user and per-IP; stricter on write endpoints |
| **Health Data Privacy** | Household health conditions stored client-side only (IndexedDB); only hashed profile sent to server |
| **Content Security Policy** | Strict CSP headers via Next.js middleware; script-src limited to 'self' + trusted CDNs |
| **Dependencies** | Dependabot enabled; `pnpm audit` in CI; Snyk integration for vulnerability scanning |

## Appendix B: Monitoring & Observability

| Concern | Tool | Configuration |
|---|---|---|
| **Error Tracking** | Sentry | Source maps uploaded on deploy; breadcrumbs for user actions; PII scrubbed |
| **Performance** | Vercel Analytics | Core Web Vitals (LCP, FID, CLS); per-route breakdown |
| **Uptime** | Vercel (auto) + UptimeRobot (worker) | 1-min checks on `/health` and `/api/v1/aqi/current?lat=28.61&lng=77.21` |
| **Logging** | Vercel Log Drains → (future: Datadog / Axiom) | Structured JSON logs; request ID correlation |
| **External API Health** | Custom dashboard (worker `/metrics`) | Circuit breaker state; response latencies; error rates per adapter |
| **Redis Monitoring** | Upstash Console | Memory usage; command stats; eviction rate |
| **Database** | Supabase Dashboard | Query performance; connection count; storage usage |

---

> **End of System Architecture Specification**
>
> This document is the single source of truth for VAYURA's technical architecture.
> All implementation should conform to the patterns, interfaces, and decisions
> described herein. Changes require a PR review with architectural approval.
