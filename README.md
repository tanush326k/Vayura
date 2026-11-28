# VAYURA — Everyday Air Intelligence

**Know your air. Understand your environment. Protect your people.**

Vayura is an **India-first, globally extensible GenAI Environmental Intelligence Platform** that turns atmospheric composition data, meteorology, Indian CPCB-scale AQI calculations, and Google Gemini reasoning into a calm environmental observatory and practical household decision companion.

**[Live Application](https://vayura-46fd.onrender.com)** · [Problem & Solution](#problem-and-solution) · [Features](#features) · [Scientific Transparency](#data-and-scientific-transparency) · [Architecture](#architecture-and-technology) · [Verification](#verification) · [Setup & Deployment](#deployment-and-setup)

---

## Live Application

**Deployed Observatory:** [https://vayura-46fd.onrender.com](https://vayura-46fd.onrender.com)  
*(Hosted on Render’s free tier; cold-started instances may take 20–50 seconds to respond on the first request.)*

<p align="center">
  <img src="docs/screenshots/01-observatory-hero.png" alt="Vayura Observatory Homepage — Live New Delhi CAMS Atmospheric Preview" width="100%" />
</p>
<p align="center">
  <sub><strong>Observatory Overview (<code>/</code>)</strong> — Editorial overview paired with a live Copernicus CAMS atmospheric preview for New Delhi.</sub>
</p>

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/screenshots/02-dashboard-aqi-weather.png" alt="Vayura Air Intelligence Dashboard" width="100%" />
      <p><strong>Air Intelligence Observatory (<code>/dashboard</code>)</strong><br /><sub>Location switcher, deterministic CPCB-scale AQI assessment, US &amp; European AQI context, UV index, and surface dust.</sub></p>
    </td>
    <td width="50%" valign="top">
      <img src="docs/screenshots/03-trend-and-pollutants.png" alt="Vayura 24-Hour Trajectory and Pollutant Breakdown" width="100%" />
      <p><strong>24-Hour Trajectory &amp; Pollutant Breakdown</strong><br /><sub>Trailing 24-hour particulate curve paired with per-pollutant CPCB sub-index contributions.</sub></p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/screenshots/03-forecast-trend.png" alt="Vayura 48-Hour Forward Outlook and Household Studio" width="100%" />
      <p><strong>48-Hour Forecast &amp; Household Studio</strong><br /><sub>Hourly projections plotted against CPCB visual reference lines alongside interactive 3-hour window snapshots.</sub></p>
    </td>
    <td width="50%" valign="top">
      <img src="docs/screenshots/05-gemini-assistant.png" alt="Vayura Gemini Environmental Assistant" width="100%" />
      <p><strong>Gemini Environmental Assistant (<code>/assistant</code>)</strong><br /><sub>Streaming environmental answers grounded in active city telemetry and optional Google Search context.</sub></p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/screenshots/06-knowledge-centre.png" alt="Vayura Environmental Knowledge Centre" width="100%" />
      <p><strong>Environmental Knowledge Centre (<code>/knowledge</code>)</strong><br /><sub>28 India-focused briefings spanning air pollution, atmospheric physics, weather systems, laws, and action.</sub></p>
    </td>
    <td width="50%" valign="top" align="center">
      <img src="docs/screenshots/07-dashboard-mobile.png" alt="Vayura Mobile Observatory View" width="240" />
      <p align="left"><strong>Responsive Mobile View (<code>390×844</code>)</strong><br /><sub>Accessible single-column layout preserving location switching and AQI diagnostics on small screens.</sub></p>
    </td>
  </tr>
</table>

<sub>Captures above are unmodified screenshots taken from the Render deployment (<code>https://vayura-46fd.onrender.com</code>).</sub>

---

## Problem and Solution

### The Problem
Air quality tools typically surface a standalone AQI number without context. That leaves everyday households facing three gaps:
1. **Fragmented signals:** Weather stability (wind dispersion, humidity, boundary-layer mixing height) and pollutant chemistry sit in separate places, making it hard to tell *why* pollution is rising or when outdoor air may clear.
2. **One-size-fits-all advisories:** Generic alerts ignore real household factors—window cross-ventilation, HEPA purifier access, cooking fuel and ventilation, indoor plants, children, older adults, or respiratory sensitivities.
3. **Low environmental literacy:** Key atmospheric concepts (temperature inversions, haze vs. fog) and Indian clean-air governance (Air Act 1981, EPA 1986, CPCB, NCAP) remain disconnected from daily decisions.

### Vayura’s Solution
Vayura unifies modeled atmospheric telemetry, meteorology, **deterministic CPCB-scale AQI interpretation**, local-first household profiling, **consent-gated Gemini planning**, and a **28-guide Knowledge Centre** in one cohesive platform—focused on urban India while supporting location lookup anywhere worldwide.

---

## Features

- **Environmental Observatory & Location Selection (`/`, `/dashboard`)**
  - Switch across `10` Indian city presets on the dashboard (`6` featured previews on the homepage), search global cities via Open-Meteo Geocoding (`/api/geocode`), enter custom coordinates, or detect location via browser GPS.
  - Persists last selected location in `localStorage` and supports shareable URL query coordinates (`?lat=...&lon=...&name=...`).
- **Deterministic AQI & Pollutant Breakdown**
  - Computes Indian National Air Quality Index (CPCB NAQI) sub-indices across `PM2.5`, `PM10`, `NO₂`, `SO₂`, `CO`, and `O₃`, identifying the dominant pollutant alongside 24-hour trailing trends and `US AQI`, `EU AQI`, UV index, and dust context.
- **Weather & Atmospheric Stability Context**
  - Combines temperature, feels-like temperature, humidity, wind speed/direction, surface pressure, visibility, and WMO weather conditions with **boundary-layer mixing height** diagnostics (`Shallow`, `Moderate`, or `Deep Mixing`) to explain pollutant trapping vs. dispersion.
- **48-Hour Forward Forecast**
  - Interactive hourly SVG charts for `PM2.5`, `PM10`, `O₃`, and `NO₂` plotted against 24h/8h CPCB visual reference lines, paired with 3-hour snapshot cards whose categories stay numerically consistent with displayed values and explicitly disclose 24–48h forecast uncertainty.
- **Household Studio & Consent-Gated Gemini Plans (`HouseholdAdvisory`)**
  - Modular UI architecture (`HouseholdAdvisory` coordinating `HouseholdProfileForm`, `HouseholdPlanResults`, and `HouseholdConsentModal`) for clear separation of responsibilities and maintainability.
  - Configures home type, cross-ventilation access, ventilation hours, HEPA purifier count/usage, cooking method, indoor plants, daily routines, and sensitivity flags locally in browser **IndexedDB** (`vayura-household`).
  - Returning users with locally remembered consent can attempt plan generation directly without an unnecessary consent re-prompt, while the server-issued signed `HttpOnly` consent cookie remains authoritative and missing or expired cookies trigger consent recovery (`POST /api/consent/register`).
  - Includes an accessible consent modal with semantic dialog labeling, `Escape` dismissal, focus handling/restoration, and `aria-hidden` decorative icons, returning structured JSON plans (`High Priority`, `Recommended`, `Daily Practice`), rationales, and interactive checklists.
- **Gemini Environmental Assistant (`/assistant`, `GeminiDrawer`)**
  - Full workspace and slide-over drawer supporting progressive Server-Sent Events (SSE) streaming (`POST /api/gemini/ask`), toggleable dashboard/Knowledge-article context sharing, optional Google Search grounding (`enableGrounding`), copy actions, and retries.
- **Environmental Knowledge Centre (`/knowledge`, `/knowledge/[slug]`)**
  - `28` statically pre-rendered guides organized across `5` categories (**Air Pollution & Pollutants**, **Atmospheric Phenomena**, **Weather & Climate Science**, **Indian Environmental Laws & Governance**, and **Environmental Action & Protection**), complete with search, category filters, custom visual explainers, and direct *Ask Gemini* prompts.
- **Privacy-Conscious Design & Fallbacks**
  - Server-only secret handling, strict Zod request/response validation, sliding-window IP rate limiting, and deterministic rule-based fallback plans (`isFallback: true`) if `GEMINI_API_KEY` is omitted or upstream Gemini requests fail.

---

## Data and Scientific Transparency

Vayura enforces strict epistemic boundaries across UI labels and API responses:

- **Modeled Estimates (`ESTIMATED`) vs. Forecasts (`FORECAST`):** Current conditions (`/api/air-quality`) and trailing 24h/8h averages use Open-Meteo Air Quality gridded output from **Copernicus Atmosphere Monitoring Service (CAMS / ECMWF)** and are labeled `ESTIMATED`. Multi-day hourly outlooks (`/api/forecast`) are labeled `FORECAST` with explicit 1-hour-model vs. 24h/8h CPCB threshold disclosures.
- **Deterministic CPCB Calculation:** Server normalization (`CO` converted from `µg/m³` to `mg/m³`) and Indian CPCB NAQI sub-index math run deterministically in TypeScript (`src/lib/aqi/`). **Gemini never computes AQI values.**
- **No Direct Regulatory Station Claims:** Active `/api/air-quality` routes rely on gridded CAMS model estimates and do not query live physical CPCB/CAAQMS ground monitoring stations (a standalone `data.gov.in` adapter exists in `src/lib/providers/data-gov.ts` but is not wired into live observatory routes). Modeled grid values may differ from hyper-local roadside monitors.
- **Not Medical Advice:** Vayura provides environmental awareness and precautionary household guidance only—never medical diagnoses, prescriptions, or substitutes for official CPCB, SPCB, or IMD advisories.

---

## Architecture and Technology

<p align="center">
  <img src="docs/architecture/vayura-architecture.svg" alt="Vayura Environmental Intelligence Architecture" width="100%" />
</p>

### Technology Stack (Verified from `package.json` and Source)

| Layer | Implementation |
|---|---|
| **Framework & UI** | Next.js `16.4.6` (App Router), React `^19.0.0`, Tailwind CSS `^3.4.14`, `lucide-react`, `clsx`, `tailwind-merge` |
| **Language & Validation** | TypeScript `^5.6.3` (`strict`), Zod `^3.23.8` (`strict()` request and structured Gemini plan schemas) |
| **Generative AI** | Google Gemini REST API (`generateContent` & `streamGenerateContent?alt=sse`), server-side model fallback cascade (`gemini-3-flash-preview` / `gemini-flash-lite-latest`, configurable via `GEMINI_MODEL`) |
| **Environmental Feeds** | Open-Meteo Air Quality (Copernicus CAMS), Open-Meteo Weather, and Open-Meteo Geocoding (`CC BY 4.0`) |
| **Client & Server State** | Browser IndexedDB (`vayura-household`, `vayura-consent`), `sessionStorage` 3-minute coordinate cache, in-memory server TTL cache (`cache-manager.ts`), `AbortController` hook cancellation |
| **Testing & Tooling** | Vitest `^2.1.9` (`@vitest/coverage-v8`), ESLint `^9.15.0` (`eslint-config-next`), Node.js runtime Blueprint (`render.yaml`) |

### Data Flow & Privacy Boundaries

1. **Telemetry Routes (`/api/air-quality`, `/api/weather`, `/api/forecast`, `/api/geocode`):** Validate coordinates/queries with Zod, serve cached Open-Meteo responses with IPv4-first DNS handling, classify upstream `429`/timeout errors consistently, and return explicit `ESTIMATED` or `FORECAST` envelopes.
2. **Consent & Household Planning (`/api/consent/register`, `/api/consent/revoke`, `/api/gemini/plan`):** Consent endpoints validate request `Origin` against `APP_ORIGIN` (or Render’s `RENDER_EXTERNAL_URL`) and manage an `HMAC-SHA256` signed `HttpOnly` `SameSite=Strict` cookie (`vayura_consent`, 30-day TTL, requiring a 32+ byte `CONSENT_TOKEN_SECRET`). `POST /api/gemini/plan` enforces that server cookie as the sole authorization authority—attempting direct reuse when local preference exists and recovering via the consent flow if the cookie is missing or expired—before passing Zod-validated household parameters to Gemini or the deterministic fallback engine.
3. **Assistant Route (`/api/gemini/ask`):** Enforces per-caller IP rate limiting (`rateLimiter.ts`, default `5` requests/minute) and bounds conversation/context payloads before streaming or returning Gemini replies.
4. **Honest Scope Limits:** Server caches, IP rate limits, and self-contained consent tokens are stateless per Node process (no external database): restarting the server clears in-memory cache/rate counters, and copied signed consent cookies remain valid until their 30-day expiry.

---

## Verification

Results from the **last verified release** (`ea2ea08`; not re-executed during this README-only update):

- **Automated Test Suite (`npm test`):** `252/252` tests passed across `27` Vitest files (including focused Household Studio component tests covering profile tabs, consent handling, plan results, and dialog accessibility alongside CPCB breakpoints, normalization, forecast presentation consistency, Open-Meteo routes, telemetry hooks, client session cache, Gemini client & fallback, consent cryptography, caller-key parsing, household storage, and UI accessibility).
- **TypeScript (`npx tsc --noEmit`):** Passed with `0` errors.
- **ESLint (`npm run lint`):** Passed with `0` errors and `2` existing unrelated `react-hooks/set-state-in-effect` warnings (`src/app/page.tsx`, `src/lib/aqi/useCachedCoordFetch.ts`).
- **Production Build (`npm run build`):** Passed cleanly (`42` static/SSG pages + `8` dynamic API routes).

---

## Deployment and Setup

### Local Setup

```bash
git clone https://github.com/tanush326k/Vayura.git
cd Vayura
npm install
cp .env.example .env.local
```

Generate a 64-character hex secret for `CONSENT_TOKEN_SECRET`:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Configure `.env.local` using `.env.example` as a template (**never commit `.env.local` or secret values**):

| Variable | Required | Purpose |
|---|---|---|
| `CONSENT_TOKEN_SECRET` | Yes | 32+ byte server secret for signing `vayura_consent` cookies |
| `APP_ORIGIN` | Yes (local) | Allowed origin(s), e.g., `http://localhost:3000` (comma-separated for multiple) |
| `GEMINI_API_KEY` | Recommended | Server-only Google Gemini API key (household planner falls back deterministically if omitted) |
| `GEMINI_MODEL` | No | Optional primary model override |

Run and verify locally (`http://localhost:3000`):

```bash
npm run dev        # Development server
npm run typecheck  # TypeScript check
npm run lint       # ESLint check
npm test           # Vitest suite
npm run build      # Production build
npm run start      # Production server
```

### Render Deployment ([render.yaml](render.yaml))

Deploys as a Node.js web service (`npm install && npm run build` -> `npm run start`, health check `/`). Configure `CONSENT_TOKEN_SECRET`, `GEMINI_API_KEY`, and `APP_ORIGIN` (matching `https://vayura-46fd.onrender.com`, or leave `APP_ORIGIN` unset so Render’s `RENDER_EXTERNAL_URL` is used) in Render environment settings (`sync: false`).

---

## Credits & License

- **Atmospheric & Weather Data:** [Open-Meteo](https://open-meteo.com/) & Copernicus Atmosphere Monitoring Service (CAMS) (`CC BY 4.0`).
- **Generative AI:** Google Gemini API.
- **AQI Reference Standard:** Central Pollution Control Board (CPCB), India National Air Quality Index.
- **License:** No `LICENSE` file is currently present in this repository; reuse permissions remain undefined until maintainers add an explicit license.
