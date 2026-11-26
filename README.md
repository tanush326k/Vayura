# VAYURA

**Know your air. Understand your environment. Protect your people.**  
*Everyday Air Intelligence.*

Vayura is an India-first **GenAI Environmental Intelligence Platform** that turns atmospheric telemetry, local weather physics, CPCB-scale AQI analysis, and Google Gemini reasoning into calm, actionable everyday protection.

Built with an atmospheric observatory aesthetic—**midnight pine**, **obsidian**, **mineral teal**, and **forest green**—Vayura bridges the gap between raw environmental numbers and real-world decisions for **families, commuters, educators, and environmentally conscious citizens**.

---

## Navigation

[The Problem](#the-problem--why-vayura-exists) · [Vision & Journey](#our-vision--journey) · [System Architecture](#the-vayura-intelligence-system) · [Intelligence Workflow](#data--intelligence--action) · [Feature Showcase](#feature-showcase) · [GenAI Workflow](#genai-workflow) · [Tech Stack](#technology-stack) · [Security & Privacy](#security--privacy) · [Performance & Engineering](#performance--engineering) · [Project Structure](#project-structure) · [Setup & Deployment](#installation--development) · [Data & Limitations](#data-sources--limitations) · [Verification](#testing--verification) · [Responsible Use](#responsible-use) · [Future Scope](#future-scope) · [Credits & License](#credits--license)

---

## The Problem — Why Vayura Exists

Across Indian cities, winter smog episodes and year-round particulate spikes turn air quality into an urgent daily concern. Yet most people are left navigating blind:

- **AQI alone is not understanding:** Seeing a single index number does not tell a household *why* PM2.5 is rising, whether an evening dip in boundary-layer mixing height is trapping exhaust fumes near street level, or when afternoon winds might help disperse stagnation.
- **Fragmented environmental signals:** Air pollutants, temperature inversions, wind speed, humidity, and upcoming 48-hour shifts live in separate places—forcing users to piece together risk manually.
- **Generic one-size-fits-all advice:** Standard "stay indoors" banners ignore reality. Households vary widely in ventilation access, cooking fuels, HEPA filtration, routines, children, older adults, pets, and respiratory sensitivities.
- **High barrier to scientific & civic literacy:** Atmospheric concepts and Indian clean-air governance (such as the Air Act 1981, Environment Protection Act 1986, CPCB, and NCAP) remain locked inside technical reports rather than connected to the air outside someone's window.

**Displaying AQI is only step zero.** The real challenge is transforming complex environmental data into clear local context, honest uncertainty, and grounded daily action.

---

## Our Vision & Journey

Vayura is engineered around a five-stage progression from raw atmosphere to practical agency:

```text
Environmental Data ──▶ Environmental Understanding ──▶ Personal Context ──▶ AI-Guided Decisions ──▶ Real-World Action
```

### Design & Product Philosophy

1. **Understand, not just display** — Pair CPCB-scale indices with dominant pollutants, 24-hour trajectories, boundary-layer stability, and plain-language interpretation.
2. **Personalize, not generalize** — Adapt practical steps to actual home geometry, ventilation windows, cooking methods, purifiers, and family vulnerability when consented.
3. **Educate, not overwhelm** — Connect live observatory readings directly to visual, peer-accessible climate and policy explainers.
4. **Act, not merely observe** — Turn risk windows into checkable household protocols instead of passive anxiety.
5. **Protect privacy** — Keep household profiles local to the user's browser and gate personalized AI planning behind explicit, signed, revocable consent.

---

## The Vayura Intelligence System

Vayura separates deterministic environmental computation from GenAI synthesis while keeping API keys and upstream requests strictly on the server:

```mermaid
flowchart TB
    subgraph UI["Client Observatory (Next.js App Router + React 19)"]
        Home["Homepage (/)"]
        Dash["Observatory Dashboard (/dashboard)"]
        Assist["AI Workspace & Drawer (/assistant, GeminiDrawer)"]
        Know["Knowledge Centre (/knowledge & 28 Guides)"]
        Loc["LocationSelector (Curated Cities, Search, GPS)"]
        IDB["Browser IndexedDB (Local Household Profile & Consent State)"]
    end

    subgraph API["Next.js Server Route Handlers (src/app/api)"]
        AQRoute["GET /api/air-quality"]
        WXRoute["GET /api/weather"]
        FCRoute["GET /api/forecast"]
        GeoRoute["GET /api/geocode"]
        ConsentRoute["POST /api/consent/register & revoke"]
        AskRoute["POST /api/gemini/ask (SSE / JSON)"]
        PlanRoute["POST /api/gemini/plan"]
    end

    subgraph Engine["Server Intelligence, Security & Caching"]
        CPCB["CPCB AQI Engine & Normalizer (ESTIMATED / FORECAST)"]
        Cache["In-Memory TTL Cache"]
        Sec["Origin Check, HMAC-SHA256 Cookie, Zod Strict Schemas & IP Rate Limiter"]
        Fallback["Deterministic Plan Fallback (No-Key / Quota Guard)"]
    end

    subgraph Upstream["External Providers"]
        OMAQ["Open-Meteo CAMS Air Quality API"]
        OMWX["Open-Meteo Weather Forecast API"]
        OMGeo["Open-Meteo Geocoding API"]
        Gemini["Google Gemini API (Server-side GEMINI_API_KEY)"]
    end

    Loc -->|"City search & coordinates"| GeoRoute & AQRoute & WXRoute & FCRoute
    Dash --> AQRoute & WXRoute & FCRoute
    Home --> AQRoute
    Assist --> AskRoute
    Dash -->|"Household planner"| PlanRoute
    Dash <-->|"Local profile & consent status"| IDB
    Dash -->|"Consent register / revoke"| ConsentRoute
    Know -->|"Ask with article context"| Assist

    AQRoute --> Cache --> OMAQ
    AQRoute --> CPCB
    WXRoute --> Cache --> OMWX
    FCRoute --> Cache --> OMWX & OMAQ
    GeoRoute --> Cache --> OMGeo

    ConsentRoute --> Sec
    AskRoute --> Sec --> Gemini
    PlanRoute --> Sec --> Gemini
    PlanRoute -.->|"When key omitted or busy"| Fallback
```

---

## Data → Intelligence → Action

Every user workflow follows strict epistemic boundaries: deterministic meteorology and CPCB mathematics come first; Gemini explains and personalizes *without* inventing sensor readings or calculating AQI.

```mermaid
flowchart LR
    S1["1. Environmental Data Acquisition (Open-Meteo CAMS & Weather)"] --> S2["2. Deterministic Processing (Unit Normalization & CPCB AQI Engine)"]
    S2 --> S3["3. Contextual Interpretation (ESTIMATED Current, FORECAST Horizon, Dispersion Metrics)"]
    S3 --> S4{"4. Consented Context?"}
    S4 -->|"General Question"| S5A["Gemini Assistant Stream (Optional Location / Article Context + Web Grounding)"]
    S4 -->|"Signed HttpOnly Consent + Local Household Profile"| S5B["Gemini Household Protection Planner (Structured Protocol or Deterministic Fallback)"]
    S5A --> S6["6. Informed User Decision & Trackable Daily Actions"]
    S5B --> S6
    S3 --> S7["7. Deeper Scientific & Legal Literacy (28-Guide Knowledge Centre)"]
    S7 --> S5A
```

> **Provenance Guarantee:** Current and trailing readings from Open-Meteo CAMS are explicitly tagged `ESTIMATED`, future hourly horizons are tagged `FORECAST`, and Gemini output is strictly advisory narrative—never presented as ground-station observation (`OBSERVED`) or an authoritative AQI computation.

---

## Feature Showcase

### 🌿 Environmental Observatory (`/`, `/dashboard`)
- **CPCB-Scale AQI Hero Card & Scale:** Computes Indian National Air Quality Index sub-indices across `PM2.5`, `PM10`, `NO₂`, `SO₂`, `CO` (auto-converted from `µg/m³` to `mg/m³`), and `O₃`, surfacing the dominant pollutant and severity band.
- **Pollutant Breakdown:** Per-pollutant concentration cards alongside modeled `US AQI`, `EU AQI`, UV index, and dust metrics.
- **Weather & Atmospheric Stability Context:** Temperature, feels-like temperature, humidity, wind speed/direction, surface pressure, visibility, cloud cover, WMO weather classification, and **planetary boundary layer mixing height** so dispersion vs. stagnation is immediately clear.
- **24-Hour Trends & 48-Hour Forecasts:** Trailing hourly trajectories paired with multi-day hourly forecast projections (`/api/forecast`) to plan cleaner outdoor windows.
- **Frictionless Location Selection:** Switch instantly between curated Indian urban hubs, search cities worldwide via Open-Meteo Geocoding (`/api/geocode`), or use browser geolocation—with zero station API key blockers.

### 🏡 Household Protection Studio (`HouseholdAdvisory`)
- **Deep Household Profiling:** Configure home type, cross-ventilation access, preferred ventilation hour presets/schedules, HEPA purifier count and usage pattern, cooking fuel/exhaust method, indoor plants, weekday/weekend routine, outdoor activity preference, and sensitivity flags (children, older adults, respiratory sensitivity, pets).
- **Consent-Aware Personalization:** Requests signed cookie verification (`vayura_consent`) before calling `/api/gemini/plan`, while keeping the profile itself stored locally in browser IndexedDB.
- **Actionable Checklist & Rationale:** Generates priority-tiered (`High Priority`, `Recommended`, `Daily Practice`) actions with expandable *"Why"* rationale, completion tracking, and direct follow-up handoff to Gemini.
- **Resilient Deterministic Fallback:** If `GEMINI_API_KEY` is unconfigured or rate/quota limits occur, deterministic rule-based protection guidance activates seamlessly with clear disclosure.

### ✨ Gemini Environmental Companion (`/assistant`, `GeminiDrawer`)
- **Progressive SSE Streaming:** Streams responses token-by-token via `streamGenerateContent?alt=sse` cleanly rendered through `MarkdownRenderer` (`POST /api/gemini/ask`), with automatic JSON fallback handling.
- **Slide-Over Drawer + Full Studio:** Summon `GeminiDrawer` from any dashboard card or Knowledge guide, or switch to the dedicated `/assistant` workspace.
- **Optional Context & Web Grounding:** Toggle active city/weather/pollutant context sharing, Knowledge article topic context, and Google Search grounding (`enableGrounding`) with clickable source citations.
- **Ergonomic Controls:** Copy-to-clipboard answers, quick topic starters, one-click retry (`retryLast`), conversation reset, and graceful unconfigured/busy messaging.

### 📚 Environmental Knowledge Centre (`/knowledge`, `/knowledge/[slug]`)
- **28 Original Guides Across 5 Categories:** Verified directly in [`src/lib/knowledge`](src/lib/knowledge/index.ts):
  1. **Air Pollution & Pollutants** — PM2.5, PM10, combustion gases, ozone, indoor sources, and AQI mathematics.
  2. **Atmospheric Phenomena** — Fog vs. mist vs. haze, winter smog, temperature inversions, boundary-layer height, humidity, wind, and rain washout.
  3. **Weather & Climate Science** — Weather vs. climate timescales, greenhouse warming, urban heat islands, and South Asian monsoon circulation.
  4. **Indian Environmental Laws & Governance** — Air Act 1981, Environment (Protection) Act 1986, CPCB, State Pollution Control Boards, NCAP, and public duties.
  5. **Environmental Action & Protection** — Exposure reduction, household air hygiene, crop/soil/water & ecosystem pollution context, waste-burning prevention, and sustainable urban habits.
- **Visual Explainers & AI Launchpad:** Custom visual diagrams (`KnowledgeVisuals`) and one-click *"Ask Gemini about this topic"* context injection.

---

## GenAI Workflow

Gemini is used purely for **contextual explanation, synthesis, and personalized planning**—never as a calculator for AQI sub-indices or a substitute for telemetry providers.

```mermaid
sequenceDiagram
    actor User
    participant UI as Observatory UI / GeminiDrawer
    participant AskClient as askClient.ts
    participant API as POST /api/gemini/ask
    participant Guard as Zod + IP Rate Limiter
    participant Gemini as Google Gemini API (v1beta)

    User->>UI: Submits environmental question
    UI->>UI: Optionally attaches city AQI/weather or article context
    UI->>AskClient: sendMessage(messages, context, enableGrounding, onDelta)
    AskClient->>API: POST JSON (messages max 16, stream: true)
    API->>Guard: Strict AskRequestSchema parse + sliding-window allow(ip)
    alt Invalid payload or rate limit exceeded
        Guard-->>AskClient: HTTP 400 / 429 structured JSON error
        AskClient-->>UI: Renders clear recovery prompt
    else Valid request & GEMINI_API_KEY present
        Guard->>Gemini: Server-side streamGenerateContent?alt=sse (model cascade)
        loop SSE Stream
            Gemini-->>API: Text delta & optional groundingMetadata chunks
            API-->>AskClient: SSE event delta / sources
            AskClient-->>UI: Incremental Markdown rendering
        end
    else Missing API key or upstream error
        API-->>AskClient: Honest UNCONFIGURED / UPSTREAM_BUSY status
        AskClient-->>UI: User-friendly error banner + retry action
    end
```

### Household Protection & Consent Workflow

```mermaid
flowchart LR
    P1["User toggles consent in Household Studio"] --> P2["POST /api/consent/register"]
    P2 --> P3{"Origin in APP_ORIGIN or RENDER_EXTERNAL_URL?"}
    P3 -->|"Yes"| P4["Issues HMAC-SHA256 HttpOnly SameSite=Strict cookie (30d TTL)"]
    P4 --> P5["HouseholdProfile saved in Browser IndexedDB"]
    P5 --> P6["POST /api/gemini/plan (cookie + strict Zod household payload)"]
    P6 --> P7{"Valid consent & within IP quota?"}
    P7 -->|"Yes & Gemini ready"| P8["Strict JSON Household Plan (Gemini)"]
    P7 -->|"Key missing / busy"| P9["Structured Deterministic Fallback Plan (isFallback: true)"]
    P4 -->|"User clicks Revoke"| P10["POST /api/consent/revoke clears cookie & local state"]
```

---

## Technology Stack

| Layer | Technologies Used in Repository |
|---|---|
| **Framework & Routing** | Next.js `16.4.6` (App Router, Route Handlers, SSR/SSG) |
| **Frontend & UI** | React `19`, Tailwind CSS `3.4.14`, `lucide-react` `^1.78.0`, `clsx`, `tailwind-merge` |
| **Language** | TypeScript `5.6.3` (`strict` mode) |
| **AI Reasoning** | Google Gemini REST API (`generateContent` & `streamGenerateContent?alt=sse`, cascading `gemini-3-flash-preview` / `gemini-flash-lite-latest` / `gemini-3.5-flash-lite` with optional `GEMINI_MODEL` override) |
| **Environmental Data** | Open-Meteo Air Quality (CAMS), Open-Meteo Weather Forecast, Open-Meteo Geocoding, optional `data.gov.in` adapter (`src/lib/providers/data-gov.ts`) |
| **Validation & Schemas** | Zod `^3.23.8` (`strict()` request and structured AI output schemas) |
| **Persistence** | Browser IndexedDB (`vayura-household` object store), `sessionStorage` client cache, in-memory server TTL cache (`Map`), HMAC-SHA256 signed cookies |
| **Testing** | Vitest `^2.1.9`, `@vitest/coverage-v8` |
| **Deployment** | Node.js runtime (`render.yaml` Blueprint for Render) |

---

## Security & Privacy

Vayura incorporates defense-in-depth controls designed for a stateless web observatory:

- **Server-Only Secret Isolation:** `GEMINI_API_KEY`, `CONSENT_TOKEN_SECRET`, and optional `DATA_GOV_IN_API_KEY` are accessed exclusively inside Node.js route handlers and `src/lib/*` server modules—never exposed in `NEXT_PUBLIC_*` variables, client bundles, or error payloads.
- **Explicit, Cryptographic Consent:** `POST /api/consent/register` signs a `vayura_consent` cookie (`HMAC-SHA256`, `HttpOnly`, `SameSite=Strict`, `Secure` in production, 30-day TTL) requiring at least 32 bytes in `CONSENT_TOKEN_SECRET`. `POST /api/consent/revoke` clears it on demand.
- **Origin Verification:** Consent mutation endpoints enforce request `Origin` matching against `APP_ORIGIN` (comma-separated allowlist) and `RENDER_EXTERNAL_URL`.
- **Local-First Household Privacy:** Household setup profiles (`src/lib/household/storage.ts`) remain in the user's browser via IndexedDB; profile payloads sent to `/api/gemini/plan` are strictly bounded to numeric/enum/boolean fields via `PlanRequestSchema.strict()`, with no free-text prompt-injection surface and zero server database persistence.
- **Sliding-Window IP Rate Limiting:** `src/lib/gemini/rateLimiter.ts` enforces per-caller sliding-window limits (default `5` requests per `60,000 ms`) across AI endpoints.

### Honest Security & Privacy Limitations

- **Single-Process State:** Both the TTL cache and IP rate limiter live in per-process memory, so counters and caches do not synchronize across horizontally scaled multi-instance containers or process restarts.
- **Stateless Token Revocation Scope:** `vayura_consent` is self-contained (payload + HMAC signature without a server revocation list); clearing the cookie removes it from the active browser session, though any previously copied raw token remains cryptographically valid until its 30-day expiry.
- **Proxy Header Trust:** Caller keys for rate limiting derive from `X-Forwarded-For`, whose trustworthiness depends on the upstream reverse proxy / platform (such as Render) normalizing headers.

---

## Performance & Engineering

- **Concurrent Telemetry Loading:** `/dashboard` drives independent hooks (`useAirQuality`, `useWeather`, `useForecast`) concurrently so air quality, meteorology, and forecasts hydrate without blocking each other.
- **Two-Layer Caching:** Client-side session caching (`clientSessionCache.ts`, 3-minute TTL keyed by rounded coordinates) minimizes redundant fetches when switching routes or revisiting locations, complemented by server-side TTL caching (`cache-manager.ts`).
- **Resilient Networking & Recovery:**
  - `useAirQuality` performs a single automatic backoff retry on transient `502`/`504` responses and cancels stale in-flight fetches with `AbortController` when switching cities.
  - `openmeteo.ts` configures `dns.setDefaultResultOrder("ipv4first")` to prevent IPv6 route stalls to Open-Meteo on Node.js runtimes, with explicit HTTP `10s` timeouts.
  - `gemini/client.ts` cascades across Gemini model candidates with `AbortController` timeouts (`20s` default) and activates deterministic planning fallback on upstream unavailability.
- **Progressive Streaming UI:** `/assistant` and `GeminiDrawer` stream SSE chunks directly to screen rather than buffering full multi-paragraph answers.
- **Modular Architecture:** Pure TypeScript domain modules (`src/lib/aqi/`, `src/lib/consent/`, `src/lib/gemini/`, `src/lib/providers/`) keep core math, schema validation, and providers cleanly decoupled from UI components.

---

## Project Structure

```text
Vayura/
├── .env.example                     # Safe environment variable template
├── .gitignore                       # Ignores .env*.local, .next, node_modules, coverage
├── next.config.mjs                  # Next.js configuration
├── package.json                     # Dependencies and npm scripts
├── render.yaml                      # Render Web Service Blueprint
├── tailwind.config.ts               # Atmospheric color palette & typography tokens
├── vitest.config.ts                 # Vitest unit/API test configuration
├── docs/                            # Milestone logs, audits, strategy & security specs
├── src/
│   ├── app/
│   │   ├── page.tsx                 # Landing observatory showcase (/)
│   │   ├── dashboard/page.tsx       # Live AQI, weather, forecast & planner (/dashboard)
│   │   ├── assistant/page.tsx       # Full-page Gemini AI workspace (/assistant)
│   │   ├── knowledge/               # 28-guide index & dynamic [slug] article pages
│   │   └── api/
│   │       ├── air-quality/         # Open-Meteo CAMS + trailing 24h + CPCB AQI
│   │       ├── weather/             # Current meteorology & boundary-layer height
│   │       ├── forecast/            # Hourly multi-day air-quality forecasts
│   │       ├── geocode/             # City search via Open-Meteo Geocoding
│   │       ├── consent/             # Signed HttpOnly cookie register & revoke
│   │       └── gemini/              # Streaming Q&A (/ask) & household plan (/plan)
│   ├── components/                  # Dashboard cards, ForecastSection, HouseholdAdvisory,
│   │                                # GeminiDrawer, MarkdownRenderer, KnowledgeVisuals
│   └── lib/
│       ├── aqi/                     # CPCB breakpoints, sub-index engine, hooks
│       ├── cache/                   # Server TTL cache & client session cache
│       ├── consent/                 # HMAC-SHA256 signing/verification & storage
│       ├── data/                    # Shared coordinates, Indian presets & types
│       ├── gemini/                  # Model cascade client, Zod schemas, rate limiter, fallback
│       ├── household/               # IndexedDB household profile persistence & schemas
│       ├── knowledge/               # 28 curated environmental articles & 5 categories
│       └── providers/               # Open-Meteo adapter & optional data.gov.in client
└── tests/
    └── unit/                        # 18 Vitest suites (API routes, AQI, Gemini, consent, providers)
```

---

## Installation & Development

### Requirements

- **Node.js** `20.x` LTS or newer
- **npm** (bundled with Node.js)

### 1. Clone & Install

```bash
git clone <your-repository-url>
cd Vayura
npm install
```

### 2. Configure Environment Variables

Create `.env.local` from [`.env.example`](.env.example):

```bash
cp .env.example .env.local
```

Generate a 64-character hex secret for `CONSENT_TOKEN_SECRET`:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Populate `.env.local` locally (never commit `.env.local`):

| Variable | Required | Scope | Purpose |
|---|---|---|---|
| `CONSENT_TOKEN_SECRET` | **Yes** | Server only | 32+ byte secret used for HMAC-SHA256 `vayura_consent` cookies |
| `APP_ORIGIN` | **Yes** (or Render URL) | Server only | Comma-separated allowed origin(s) for consent endpoints (e.g. `http://localhost:3000`) |
| `GEMINI_API_KEY` | Recommended | Server only | Google Gemini API key powering `/api/gemini/ask` and `/api/gemini/plan` (fallback activates if omitted) |
| `GEMINI_MODEL` | Optional | Server only | Optional model override; defaults to cascading `gemini-3-flash-preview` / `gemini-flash-lite-latest` |
| `DATA_GOV_IN_API_KEY` | Optional | Server only | Optional India Open Government Data API key |
| `DATA_GOV_IN_RESOURCE_ID` | Optional | Server only | Optional `data.gov.in` resource identifier |
| `RENDER_EXTERNAL_URL` | Auto (Render) | Server only | Automatically supplied on Render and accepted by consent origin validation |

### 3. Run Locally

```bash
npm run dev
```

Visit `http://localhost:3000`.

### 4. Available Scripts (`package.json`)

```bash
npm run typecheck      # Run TypeScript compiler check (tsc --noEmit)
npm test               # Execute all Vitest suites once
npm run test:watch     # Run Vitest in watch mode
npm run test:coverage  # Run Vitest with v8 coverage report
npm run build          # Create production Next.js build
npm run start          # Serve the production build
```

### Deploying to Render

Vayura ships with [`render.yaml`](render.yaml):

1. Connect the repository in Render as a **Blueprint** or **Node Web Service**.
2. Keep Build Command `npm install && npm run build`, Start Command `npm run start`, and Health Check Path `/`.
3. Add secret environment variables in the Render dashboard: `CONSENT_TOKEN_SECRET`, `APP_ORIGIN` (your `https://<service>.onrender.com` URL), and `GEMINI_API_KEY`.

---

## Data Sources & Limitations

| Telemetry Domain | Source | Nature & Label | Key Notes |
|---|---|---|---|
| **Current & Recent Air Quality** | Open-Meteo Air Quality (Copernicus CAMS) | `ESTIMATED` (Gridded atmospheric model) | Retrieves `PM2.5`, `PM10`, `CO`, `NO₂`, `SO₂`, `O₃`, dust, UV, US/EU AQI; converts CO `µg/m³` → `mg/m³` for CPCB calculations |
| **CPCB-Scale AQI** | Deterministic server calculation (`src/lib/aqi/cpcb.ts`) | Computed from `ESTIMATED` concentrations | Uses Indian National AQI breakpoints and minimum-pollutant validity rules |
| **Weather & Stability** | Open-Meteo Weather Forecast API | Meteorological model snapshot | Surface temperature, apparent temp, humidity, wind, pressure, visibility, cloud cover, WMO code, boundary-layer height |
| **Hourly Outlooks** | Open-Meteo AQ & Weather APIs | `FORECAST` | Hourly multi-day projections (48-hour dashboard view & extended window support) |
| **Location Search** | Open-Meteo Geocoding API | Place index lookup | Resolves global and Indian cities to coordinates |
| **Supplementary Hook** | `data.gov.in` (`src/lib/providers/data-gov.ts`) | Optional API adapter | Only active when optional `DATA_GOV_IN_*` credentials are provided |

**Model vs. Physical Ground Monitors:** Gridded CAMS atmospheric estimates provide reliable regional availability across cities without API-key failures, but hyper-local hotspots (heavy intersections, construction dust, local waste burning, industrial stacks) can deviate from official CAAQMS monitoring stations.

---

## Testing & Verification

The following results come from **previously completed verification runs** on the finished application codebase (not re-executed during this documentation update):

- **TypeScript Compilation:** `npx tsc --noEmit` previously passed with exit code `0`.
- **Automated Test Suite:** `npm test` previously passed **181 tests across 18 test files** (covering CPCB breakpoints, normalization, API routes, Open-Meteo & `data.gov.in` adapters, consent token crypto, household profiles, rate limiting, Gemini schemas, and deterministic fallbacks).
- **Production Build:** `npm run build` previously compiled cleanly (`42` static/SSG routes + `8` dynamic API routes).
- **Live Verification:** Live runtime checks against the running application were previously completed prior to repository documentation.

---

## Responsible Use

- **Decision Support Only:** Vayura is an environmental education and situational-awareness platform—**not** an official public emergency alert system or a medical tool.
- **No Medical Advice:** Neither deterministic household recommendations nor Gemini AI responses diagnose, treat, or replace guidance from qualified clinicians.
- **Follow Official Advisories:** Always prioritize official CPCB, State Pollution Control Board (SPCB), IMD, and local municipal advisories during severe pollution or weather events.
- **Safe Ventilation Awareness:** Ventilation suggestions must never encourage opening windows during high outdoor pollution episodes; Vayura pairs timing tips with ambient outdoor condition awareness.
- **Strict Epistemic Labeling:** Estimated model readings, future forecasts, and AI commentary are kept explicitly distinct throughout the interface and API responses.

---

## Future Scope

Potential directions consistent with Vayura's current architecture (not yet implemented):

- **Verified Multi-Source Station Fusion:** Integrating official physical CAAQMS monitoring feeds alongside CAMS models with clear `MEASURED` vs. `ESTIMATED` badges.
- **Regional Language Accessibility:** Translating Knowledge Centre guides, AQI interpretations, and household protocols into major Indian languages.
- **Shared Cloud Caching & Rate Limiting:** Migrating in-memory caches and rate limiters to shared distributed storage for horizontal multi-instance scaling.
- **Expanded Community & Citizen Modules:** Neighborhood comparison views and credible exposure-reduction impact methodologies built around validated environmental standards.

---

## Credits & License

### Acknowledgments & Data Attributions
- **Air Quality, Weather & Geocoding:** [Open-Meteo](https://open-meteo.com/) and the Copernicus Atmosphere Monitoring Service (CAMS).
- **Generative AI Reasoning:** Google Gemini API.
- **AQI Reference Standard:** Central Pollution Control Board (CPCB), India National Air Quality Index framework.

### License
This repository **does not currently include a `LICENSE` file**. Because no open-source license has been defined yet, reuse, modification, and redistribution permissions are not formally granted—all rights remain reserved by default until a license is added by the project maintainers.
