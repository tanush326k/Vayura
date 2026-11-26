# VAYURA

**Know your air. Understand your environment. Protect your people.**  
*Everyday Air Intelligence.*

Vayura is an India-first **GenAI Environmental Intelligence Platform** that unites atmospheric composition data, meteorology, CPCB-scale AQI analysis, and Google Gemini reasoning into a calm, location-first environmental observatory and household decision companion.

**[Explore Live Observatory](https://vayura-46fd.onrender.com/)** · [The Problem](#the-environmental-problem) · [Capabilities](#what-vayura-does) · [Architecture](#system-architecture) · [Intelligence Pipeline](#how-environmental-data-becomes-actionable-intelligence) · [Tech Stack](#technology-stack) · [Privacy & Security](#privacy-security-and-responsible-ai) · [Verification](#testing-and-engineering-quality) · [Setup](#installation-and-deployment)

---

## Live Observatory & Screenshot Gallery

**Live Deployment:** [https://vayura-46fd.onrender.com/](https://vayura-46fd.onrender.com/) *(Render free-tier instances may take 20–50 seconds to wake from cold start on the first request.)*

<p align="center">
  <img src="docs/screenshots/01-observatory-hero.png" alt="Vayura Observatory Homepage — Live New Delhi CAMS Atmospheric Preview" width="100%" />
</p>
<p align="center">
  <sub><strong>Observatory Homepage (<code>/</code>)</strong> — Midnight-pine editorial hero paired with the live Copernicus CAMS atmospheric preview for New Delhi (Model AQI 302 Very Poor, 20.6°C, 57% RH, 40 m mixing layer).</sub>
</p>

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/screenshots/02-dashboard-aqi-weather.png" alt="Vayura Air Intelligence Dashboard Top Fold" width="100%" />
      <p><strong>Air Intelligence Observatory (<code>/dashboard</code>)</strong><br /><sub>Location switcher, CPCB-scale assessment (302 Very Poor, PM2.5 primary driver), US EPA &amp; European AQI context, UV index, and surface dust.</sub></p>
    </td>
    <td width="50%" valign="top">
      <img src="docs/screenshots/03-trend-and-pollutants.png" alt="Vayura 24-Hour Trajectory and Pollutant Breakdown" width="100%" />
      <p><strong>24-Hour Trajectory &amp; Pollutant Species</strong><br /><sub>Trailing 24-hour PM2.5 model curve with summary delta metrics and per-pollutant sub-index contributions (<code>PM2.5</code>, <code>O₃</code>, <code>PM10</code>).</sub></p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/screenshots/03-forecast-trend.png" alt="Vayura 48-Hour Forward Outlook and Household Studio Entry" width="100%" />
      <p><strong>48-Hour Forward Outlook</strong><br /><sub>Hourly PM2.5 projection plotted against CPCB thresholds alongside interactive 3-hour window snapshots and the Household Protection Studio.</sub></p>
    </td>
    <td width="50%" valign="top">
      <img src="docs/screenshots/05-gemini-assistant.png" alt="Vayura Gemini Environmental Companion Streaming Response" width="100%" />
      <p><strong>Gemini Environmental Companion (<code>/assistant</code>)</strong><br /><sub>Streaming <code>gemini-3-flash-preview</code> response explaining winter temperature inversions while grounded in live New Delhi telemetry.</sub></p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/screenshots/06-knowledge-centre.png" alt="Vayura Environmental Knowledge Centre" width="100%" />
      <p><strong>Environmental Knowledge Centre (<code>/knowledge</code>)</strong><br /><sub>28 India-focused briefings spanning air pollution, atmospheric physics, weather systems, environmental statutes, and protective action.</sub></p>
    </td>
    <td width="50%" valign="top" align="center">
      <img src="docs/screenshots/07-dashboard-mobile.png" alt="Vayura Mobile Observatory View" width="240" />
      <p align="left"><strong>Mobile Observatory (<code>390×844</code>)</strong><br /><sub>Responsive single-column layout preserving city selection and CPCB AQI diagnostics on mobile viewports.</sub></p>
    </td>
  </tr>
</table>

> **Capture Scope Note:** All images above are unmodified captures from `https://vayura-46fd.onrender.com/`. On the live Render instance, submitting **Generate Gemini Plan** inside the Household Protection Studio returned `"Could not verify privacy session. Please refresh and try again."`, so generated household plan output was excluded from this gallery rather than displaying a session-error state.

---

## The Environmental Problem

Across urban India, winter smog episodes and persistent particulate spikes make air quality an everyday health and household planning challenge. Existing air tools frequently stop at surface telemetry:

- **A raw AQI number does not explain risk:** Knowing that air quality is *Poor* or *Very Poor* does not clarify which pollutant is driving exposure, whether low wind and a shallow planetary boundary layer are trapping emissions near ground level, or when afternoon mixing may clear stagnant air.
- **Weather and air chemistry live in silos:** Families should not have to cross-reference meteorological bulletins with pollutant tables to plan morning commutes, outdoor exercise, or window ventilation windows.
- **Generic advisories ignore real homes:** Blanket warnings fail to account for cross-ventilation geometry, HEPA purifiers, LPG/biomass cooking patterns, pets, children, older adults, or respiratory sensitivities.
- **Environmental governance stays disconnected:** India's clean-air institutions and statutes (CPCB, State Pollution Control Boards, NCAP, the Air Act 1981) feel distant from everyday street-level readings.

Vayura is built on a straightforward premise: **displaying AQI alone is insufficient.** Environmental intelligence means turning raw atmospheric signals into calm understanding, personal context, and practical daily protection.

---

## What Vayura Does

### Environmental Observatory (`/`, `/dashboard`)
- **CPCB-Scale AQI & Pollutant Breakdown:** Deterministically computes Indian National Air Quality Index sub-indices across `PM2.5`, `PM10`, `NO₂`, `SO₂`, `CO`, and `O₃`, identifying the dominant pollutant while displaying `US AQI`, `EU AQI`, UV index, and dust levels.
- **Weather & Atmospheric Stability Context:** Pairs current temperature, feels-like temperature, humidity, wind speed/direction, surface pressure, visibility, and WMO weather codes with **boundary-layer mixing height** to show dispersion vs. stagnation conditions.
- **24-Hour Trends & 48-Hour Forecasts:** Visualizes trailing hourly changes alongside hourly multi-day forecasts (`/api/forecast`) so households can identify cleaner hours ahead.
- **Zero-Blocker Location Search:** Switch across curated Indian hubs, search global cities via Open-Meteo Geocoding (`/api/geocode`), or use browser geolocation without requiring station API keys.

### Household Protection Studio (`HouseholdAdvisory`)
- **Local-First Household Profiling:** Configure home type, window cross-ventilation access, ventilation hour presets, HEPA purifier count and usage pattern, cooking method, indoor plants, daily routines, and family sensitivity flags—saved locally in browser **IndexedDB** (`vayura-household`).
- **Consent-Gated Protection Plans:** Requires explicit consent verification before requesting a structured JSON household plan (`POST /api/gemini/plan`), returning tiered priorities (`High Priority`, `Recommended`, `Daily Practice`), expandable rationales, and interactive action checklists.
- **Deterministic Fallback Protection:** If `GEMINI_API_KEY` is omitted or upstream quota is saturated, deterministic rule-based protection guidance activates transparently (`isFallback: true`).

### Gemini Environmental Companion (`/assistant`, `GeminiDrawer`)
- **Progressive SSE Streaming:** Streams grounded answers directly from `/api/gemini/ask` (`streamGenerateContent?alt=sse`) and renders formatted Markdown cleanly in either the full workspace or slide-over drawer.
- **Contextual & Web-Grounded Answers:** Toggle active city telemetry or Knowledge Centre article context sharing, enable optional Google Search web grounding (`enableGrounding`), copy formatted responses, or retry seamlessly.

### Environmental Knowledge Centre (`/knowledge`, `/knowledge/[slug]`)
- **28 Guides Across 5 Categories:** Curated modules covering **Air Pollution & Pollutants**, **Atmospheric Phenomena**, **Weather & Climate Science**, **Indian Environmental Laws & Governance**, and **Environmental Action & Protection**, enhanced with custom visual explainers and direct *"Ask Gemini"* topic triggers.

---

## System Architecture

Vayura enforces clean separation between deterministic environmental telemetry on the server, cryptographic privacy/consent controls, and advisory GenAI synthesis:

<p align="center">
  <img src="docs/architecture/vayura-architecture.svg" alt="Vayura Environmental Intelligence Architecture" width="100%" />
</p>

---

## How Environmental Data Becomes Actionable Intelligence

Every screen adheres to explicit epistemic boundaries so users always know the origin and reliability of what they see:

1. **Atmospheric Ingestion:** `/api/air-quality`, `/api/weather`, `/api/forecast`, and `/api/geocode` retrieve atmospheric composition (Copernicus CAMS), meteorology, boundary-layer height, and coordinates from Open-Meteo with server-side TTL caching (`cache-manager.ts`).
2. **Deterministic CPCB Calculation:** Server adapters convert units (`CO` from `µg/m³` to `mg/m³`) and compute CPCB-scale sub-indices in pure TypeScript (`src/lib/aqi/cpcb.ts`). **Gemini never computes AQI values.**
3. **Transparent Labeling (`ESTIMATED` vs. `FORECAST`):** Gridded CAMS snapshots are labeled `ESTIMATED` and multi-day outlooks `FORECAST`—never misrepresented as physical regulatory ground-station observations.
4. **Consented Personalization:** Only when a user explicitly grants consent (`POST /api/consent/register`) and initiates planning does their browser submit bounded household parameters to `/api/gemini/plan`.
5. **Guided Decision & Literacy:** Outputs feed interactive household checklists alongside linked explainers in the 28-guide Knowledge Centre.

---

## Technology Stack

| Layer | Implementation in Repository |
|---|---|
| **Framework & UI** | Next.js `16.4.6` (App Router), React `19`, Tailwind CSS `3.4.14`, `lucide-react`, `clsx`, `tailwind-merge` |
| **Language & Validation** | TypeScript `5.6.3` (`strict`), Zod `^3.23.8` (`strict()` request and structured AI output schemas) |
| **Generative AI** | Google Gemini REST API (`generateContent` & `streamGenerateContent?alt=sse`), server-side cascade (`gemini-3-flash-preview` / `gemini-flash-lite-latest`), optional `GEMINI_MODEL` override |
| **Environmental Providers** | Open-Meteo Air Quality (CAMS), Open-Meteo Weather Forecast, Open-Meteo Geocoding, optional `data.gov.in` adapter (`src/lib/providers/data-gov.ts`) |
| **Storage & Caching** | Browser IndexedDB (`vayura-household`), browser `sessionStorage` cache (3m TTL), in-memory server TTL cache (`Map`), HMAC-SHA256 signed cookies |
| **Testing & Deployment** | Vitest `^2.1.9` (`@vitest/coverage-v8`), Node.js runtime Blueprint via [`render.yaml`](render.yaml) |

---

## Privacy, Security, and Responsible AI

- **Server-Only Secrets:** `GEMINI_API_KEY`, `CONSENT_TOKEN_SECRET`, and optional `DATA_GOV_IN_API_KEY` remain strictly on the server—never bundled in `NEXT_PUBLIC_*` variables or exposed to client errors.
- **Cryptographic Consent Tokens:** `POST /api/consent/register` and `POST /api/consent/revoke` verify request `Origin` against `APP_ORIGIN` / `RENDER_EXTERNAL_URL` and manage an `HMAC-SHA256` signed `HttpOnly` `SameSite=Strict` cookie (`vayura_consent`, 30-day TTL, requiring a 32+ byte secret).
- **Bounded Inputs & Rate Limiting:** All AI payloads undergo strict Zod validation (`AskRequestSchema`, `PlanRequestSchema`) and pass through a per-process sliding-window IP rate limiter (`rateLimiter.ts`, default `5` requests/minute).
- **Honest Scope Notes:** Because the rate limiter, TTL cache, and consent token design are stateless/single-process without an external database, cache/rate state resets on instance restarts and copied consent tokens remain cryptographically valid until expiry.
- **Health & Environmental Disclaimer:** Vayura is an awareness and decision-support observatory—not a medical diagnostic tool or replacement for official CPCB, State Pollution Control Board, or IMD public advisories. Modeled CAMS grid estimates can differ from hyper-local roadside CAAQMS stations.

---

## Testing and Engineering Quality

Based on **previously verified runs** on the completed application codebase (not re-executed during this documentation update):

- **TypeScript:** `npx tsc --noEmit` passed cleanly (exit `0`).
- **Automated Tests:** `npm test` passed **181 tests across 18 Vitest suites** covering CPCB breakpoints, normalization, API routes, Open-Meteo and `data.gov.in` adapters, consent cryptography, household profiles, rate limiting, strict schemas, and deterministic fallbacks.
- **Production Build:** `npm run build` compiled cleanly (`42` static/SSG routes + `8` dynamic API routes).
- **Reliability Engineering:** Dashboard telemetry hooks (`useAirQuality`, `useWeather`, `useForecast`) run concurrently with client session caching, `AbortController` race cancellation, transient `502`/`504` backoff retry, and IPv4-first DNS ordering for Node.js Open-Meteo reliability.

---

## Installation and Deployment

```bash
git clone https://github.com/tanush326k/Vayura.git
cd Vayura
npm install
cp .env.example .env.local
```

Generate a 64-character hex secret for `CONSENT_TOKEN_SECRET`, then populate `.env.local` (never commit `.env.local`):

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

```env
CONSENT_TOKEN_SECRET=<your-64-char-hex-secret>
APP_ORIGIN=http://localhost:3000
GEMINI_API_KEY=<your-google-gemini-api-key>
```

Run locally (`http://localhost:3000`) or verify:

```bash
npm run dev        # Development server
npm run typecheck  # TypeScript check
npm test           # Vitest suite
npm run build      # Production build
npm run start      # Production server
```

**Render Blueprint ([`render.yaml`](render.yaml)):** Deploys directly as a Node web service (`npm install && npm run build` / `npm run start`, health check `/`) with `CONSENT_TOKEN_SECRET`, `APP_ORIGIN`, and `GEMINI_API_KEY` set as Render secrets (`RENDER_EXTERNAL_URL` is recognized automatically).

---

## Future Vision & Closing

Potential future directions compatible with Vayura's existing architecture include optional hybrid integration with physical regulatory CAAQMS monitors (`MEASURED` alongside `ESTIMATED`), multilingual Indian regional translations for the Knowledge Centre and household protocols, shared distributed rate-limiting/caching infrastructure, and community-level exposure insights.

### Credits & License

- **Environmental Data:** [Open-Meteo](https://open-meteo.com/) and Copernicus Atmosphere Monitoring Service (CAMS).
- **AI Reasoning:** Google Gemini API.
- **AQI Reference Standard:** Central Pollution Control Board (CPCB), India National Air Quality Index.
- **License:** No `LICENSE` file is currently present in this repository; reuse permissions remain undefined until maintainers add an explicit license.
