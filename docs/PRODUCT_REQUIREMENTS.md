# VAYURA — Product Requirements Document (PRD)

> **Version:** 1.0.0
> **Last Updated:** 2026-11-23
> **Status:** Active
> **Owner:** VAYURA Product Team

---

## Table of Contents

1. [Executive Summary](#1-executive-summary)
2. [Problem Statement](#2-problem-statement)
3. [User Personas](#3-user-personas)
4. [Feature Specifications](#4-feature-specifications)
5. [Non-Functional Requirements](#5-non-functional-requirements)
6. [Data Labeling Requirements](#6-data-labeling-requirements)
7. [Ethical Constraints](#7-ethical-constraints)
8. [Success Metrics](#8-success-metrics)
9. [Appendix](#9-appendix)

---

## 1. Executive Summary

### 1.1 Vision

**VAYURA** is an India-first, globally extensible environmental intelligence platform that transforms raw air quality data into clear, personalized, actionable guidance for everyday decisions. Named after the Vedic god of wind, Vayura exists to answer the question every family in Delhi NCR asks during winter: *"Is it safe to go outside today?"*

### 1.2 Tagline

> **Everyday Air Intelligence — Breathe Informed, Live Better.**

### 1.3 Competition Context

VAYURA is built for **Challenge 6: GenAI-Powered Assistant for Winter Smog**, targeting the acute environmental crisis of winter air pollution in North India. While existing apps (IQAir, AQI India, SAMEER) display raw AQI numbers, none provide:

- **Personalized health advisories** that account for a family's specific health profiles (a child with asthma needs different guidance than a healthy adult).
- **Decision-ready recommendations** ("Should my kids go to school today?" rather than "AQI is 312").
- **Household-level intelligence** that tracks multiple family members with differing sensitivities.
- **GenAI-powered contextual explanations** that translate environmental data into plain-language health guidance in English and Hindi.

### 1.4 Competitive Landscape

| Feature | IQAir | SAMEER (CPCB) | AQI India | VAYURA |
|---|---|---|---|---|
| Real-time AQI | ✅ | ✅ | ✅ | ✅ |
| Indian NAQI standard | ❌ (US EPA) | ✅ | ✅ | ✅ (primary) + US EPA toggle |
| Personalized health advice | ❌ | ❌ | ❌ | ✅ (Gemini-powered) |
| Household profiles | ❌ | ❌ | ❌ | ✅ |
| Activity planning | ❌ | ❌ | ❌ | ✅ |
| Forecast with trend | ✅ | ❌ | Partial | ✅ (48-hour) |
| Offline support | ❌ | ❌ | ❌ | ✅ (cached last-known) |
| Hindi language support | ❌ | Partial | Partial | ✅ (full) |
| Community crowdsourcing | ❌ | ❌ | ❌ | ✅ (Post-MVP) |

### 1.5 Target Audience

- **Primary:** Families with children and elderly members in Delhi NCR and other high-pollution North Indian cities (Delhi, Gurugram, Noida, Lucknow, Patna, Chandigarh).
- **Secondary:** Health-conscious professionals, fitness enthusiasts, school administrators.
- **Tertiary:** Community organizers, journalists, environmental NGOs.

### 1.6 Core Design Principles

1. **Actionable over Informational** — Every screen answers a decision question, not just displays a number.
2. **Family-first** — The unit of engagement is the household, not the individual.
3. **Deterministic Safety** — All AQI calculations are deterministic and auditable. GenAI never fabricates environmental data.
4. **Transparency** — Every data point is labeled by source and freshness. AI-generated content is clearly marked.
5. **Inclusive Access** — Works on low-end Android devices over 3G. Supports English and Hindi.

---

## 2. Problem Statement

### 2.1 The Crisis

Winter smog in North India is an annual public health emergency. Between October and February, a deadly combination of crop residue burning (stubble burning in Punjab and Haryana), vehicular emissions, industrial pollution, construction dust, and unfavorable meteorological conditions (temperature inversions, low wind speeds) creates a toxic blanket of polluted air over the Indo-Gangetic plain.

**Scale of the problem:**

- Delhi NCR's AQI regularly exceeds **400–500+** during peak winter months (November–January), categorized as **"Severe Plus"** / **"Emergency"** on the Indian NAQI scale.
- The WHO guideline for PM2.5 annual mean is **5 µg/m³**. Delhi's winter daily averages often exceed **300–500 µg/m³** — sixty to one hundred times the safe limit.
- An estimated **1.67 million deaths** in India were attributable to air pollution in 2019 (Lancet Planetary Health, 2020).
- Children are disproportionately affected: a Delhi child inhales the equivalent of **10 cigarettes per day** during peak smog (Center for Science and Environment estimates).

### 2.2 The Information Gap

Despite the severity of the crisis, families face a critical **intelligence gap**:

| Problem | Current State | Impact |
|---|---|---|
| **Raw numbers, no guidance** | Apps show "AQI 312" but don't explain what that means for a 6-year-old with asthma vs. a healthy 30-year-old | Parents make uninformed decisions about school, play, commute |
| **No personalization** | Generic "stay indoors" advice regardless of individual health conditions | Over-cautious parents keep healthy kids home; under-cautious parents send sensitive kids to school |
| **Stale data** | Government CPCB stations update irregularly; some show data hours old | Decisions based on outdated information |
| **No forecast intelligence** | Most apps show current AQI but not what it will be in 4 hours | Unable to plan outdoor activities for the best window |
| **Language barrier** | Most detailed health guidance is in English only | Hindi-speaking families (the majority) are underserved |
| **No household context** | Each family member must check individually | Fragmented decision-making within families |
| **No actionable thresholds** | "Moderate" or "Unhealthy" categories don't map to specific activities | "Can my asthmatic daughter walk to school?" remains unanswered |

### 2.3 Opportunity

VAYURA closes this intelligence gap by sitting *on top of* existing AQI data infrastructure and adding three layers of value:

```
┌─────────────────────────────────────────────────┐
│  Layer 3: GenAI Contextual Intelligence         │
│  (Gemini-powered personalized advisories)       │
├─────────────────────────────────────────────────┤
│  Layer 2: Family Decision Engine                │
│  (Profiles, activity planning, alert rules)     │
├─────────────────────────────────────────────────┤
│  Layer 1: Multi-Source AQI Aggregation          │
│  (CPCB, OpenWeather, AQICN, OpenMeteo)          │
└─────────────────────────────────────────────────┘
```

---

## 3. User Personas

### 3.1 Persona P1: Concerned Parent — Priya Sharma

| Attribute | Detail |
|---|---|
| **Age** | 34 |
| **Location** | Dwarka, New Delhi |
| **Occupation** | HR Manager at a Gurugram-based IT firm (hybrid work) |
| **Family** | Husband (36, healthy), Daughter Ananya (8, mild intermittent asthma), Son Arjun (5, healthy) |
| **Tech Savviness** | Moderate — uses WhatsApp, Swiggy, Google Maps daily; comfortable with apps but doesn't explore settings |
| **Phone** | Samsung Galaxy M34 (mid-range Android) |
| **Connectivity** | 4G at home, spotty 3G during commute |

**Pain Points:**
- Every winter morning is a stressful decision: *"Should I send the kids to school? Is it safe for Ananya's asthma?"*
- Checks 2–3 apps (SAMEER, IQAir) but gets conflicting numbers and no actionable advice.
- Doesn't understand the difference between PM2.5 and PM10, or what "AQI 180" actually means for her daughter.
- Has to call the school separately to check if they've declared an outdoor activity ban.
- Feels guilty both when she sends kids in bad air and when she keeps them home unnecessarily.

**Goals:**
- Get a clear, trustworthy daily recommendation: **"Today is safe for Ananya"** or **"Keep Ananya indoors — high PM2.5 risk."**
- Plan the best time window for outdoor play.
- Receive alerts when air quality deteriorates suddenly.
- Understand *why* the air is bad today (stubble burning? traffic? weather inversion?).

**Typical Day Scenario:**
```
6:30 AM — Priya wakes up, opens Vayura before getting out of bed.
         Sees: "Current AQI: 285 (Very Poor) — ⚠️ Not recommended for Ananya.
                Best window for outdoor play: 1–3 PM (forecast AQI ~180)."
         Decides: Send kids to school but tell Ananya's teacher no outdoor PT today.

7:15 AM — Gets push notification: "AQI dropped to 220. Update: Outdoor play
         still not recommended for Ananya, OK with mask for Arjun."

4:00 PM — Checks Vayura evening forecast before deciding on park visit.
         Sees: "Evening AQI forecast: 310 (Very Poor). Recommend indoor activities."
         Decides: Kids play inside. Runs the air purifier in the living room.
```

---

### 3.2 Persona P2: Health-Conscious Professional — Rahul Mehra

| Attribute | Detail |
|---|---|
| **Age** | 29 |
| **Location** | Sector 56, Gurugram, Haryana |
| **Occupation** | Product Manager at a fintech startup |
| **Health** | Healthy, avid runner (runs 5K daily), mild seasonal allergies |
| **Tech Savviness** | High — uses Strava, Zerodha, multiple productivity apps |
| **Phone** | iPhone 15 |
| **Connectivity** | 5G at home and office |

**Pain Points:**
- Wants to maintain his running routine through winter but knows outdoor exercise in high-AQI air can be more harmful than beneficial.
- Current AQI apps tell him the number but not *whether it's safe to run*.
- Doesn't know the physiological difference between running in AQI 100 vs. AQI 200 (ventilation rate during exercise multiplies exposure by 4–10x).
- Ends up skipping runs for weeks and losing fitness, or running in bad air and getting throat irritation.

**Goals:**
- Know the best time to run each day based on AQI forecast.
- Understand his cumulative pollution exposure from outdoor exercise.
- Get intensity-adjusted recommendations (light jog vs. sprint vs. don't run).
- Compare air quality across nearby parks and running routes.

**Typical Day Scenario:**
```
5:00 AM — Alarm rings. Rahul checks Vayura Activity Planner.
         Sees: "Running Outdoors — ❌ Not recommended right now (AQI: 340).
                Best window today: 2:00–3:30 PM (forecast AQI: 150, Moderate).
                Alternative: Indoor gym workout recommended."
         Decides: Hits the gym instead. Sets alert for 2 PM window.

2:00 PM — Gets notification: "AQI now 160 — Moderate. Light jog OK for 30 min.
         Avoid high-intensity running. Wear N95 if running near main roads."
         Decides: Does a 3K light jog in the park. Wears mask.
```

---

### 3.3 Persona P3: Community Organizer — Sunita Devi

| Attribute | Detail |
|---|---|
| **Age** | 45 |
| **Location** | Lajpat Nagar, South Delhi |
| **Occupation** | Homemaker, Secretary of her Resident Welfare Association (RWA) |
| **Health** | Generally healthy, husband (52) has COPD |
| **Tech Savviness** | Low-to-moderate — uses WhatsApp, YouTube. Needs Hindi interface. |
| **Phone** | Redmi Note 12 (budget Android) |
| **Connectivity** | 4G, occasional WiFi |

**Pain Points:**
- Wants to push for local action (construction dust control, traffic management, anti-burning campaigns) but lacks localized data to show authorities.
- Nearest CPCB station is 4 km away — doesn't reflect her neighborhood's specific conditions (near a construction site and a busy intersection).
- Needs simple, shareable data visualizations for WhatsApp group forwards and RWA meetings.
- Wants to report local pollution events (garbage burning, construction dust clouds) but has no structured way to do so.

**Goals:**
- See hyper-local air quality data for her specific neighborhood.
- Report and log local pollution events (garbage burning, construction dust).
- Share easy-to-understand air quality reports with her RWA WhatsApp group.
- Build an evidence base to present to the local MCD councilor.
- Get specific advice for managing her husband's COPD during smog episodes.

**Typical Day Scenario:**
```
8:00 AM — Notices heavy smog and construction dust from the Metro site nearby.
         Opens Vayura Community Map. Reports: "Heavy construction dust, Lajpat
         Nagar Central Market area." Takes a photo.

9:30 AM — Checks her neighborhood's community AQI page. Sees 3 other reports
         from neighbors confirming poor air quality. Nearest station shows
         AQI 280 but community estimate for her block is 320+.

6:00 PM — Downloads weekly AQI summary for Lajpat Nagar. Shares PDF to
         RWA WhatsApp group: "AQI exceeded 300 on 5 out of 7 days this week.
         We must act. Meeting Sunday to discuss demands to MCD."
```

---

### 3.4 Persona P4: School Administrator — Mr. Vikram Sharma

| Attribute | Detail |
|---|---|
| **Age** | 52 |
| **Location** | Vasant Kunj, New Delhi |
| **Occupation** | Principal, Delhi Public School (branch) — 1,200 students, grades K–12 |
| **Health** | Pre-diabetic, otherwise healthy |
| **Tech Savviness** | Low-to-moderate — uses email, school management system. Relies on staff for technology. |
| **Phone** | OnePlus Nord CE (mid-range Android) |
| **Connectivity** | School WiFi, 4G outside |

**Pain Points:**
- Must make daily decisions about outdoor activities (assembly, PT period, sports) for 1,200 students, some with respiratory conditions.
- Currently relies on manually checking CPCB app + news reports each morning — no automated system.
- Parents call/WhatsApp constantly asking about outdoor activity decisions, overwhelming the front office.
- CBSE/DoE guidelines say "no outdoor activities if AQI > 200" but enforcement is ad-hoc and inconsistent.
- Needs to demonstrate to parents and regulatory authorities that he is following a systematic, defensible process.

**Goals:**
- Automated alerts when AQI crosses critical thresholds (200, 300, 400) with pre-drafted parent communications.
- A defensible, logged decision history ("On Nov 15, AQI was 310 at 8 AM. We cancelled outdoor assembly per our air quality policy.").
- Integration with school calendar — automatic flagging of outdoor events (sports day, annual day) with AQI risk assessment.
- Simple parent-facing portal showing today's AQI and the school's outdoor activity decision.

**Typical Day Scenario:**
```
6:00 AM — Vayura sends automated alert: "AQI at 7 AM forecast: 350 (Severe).
         Recommendation: Cancel all outdoor activities. Draft parent notice attached."

7:00 AM — Mr. Sharma reviews the alert, confirms the decision in-app.
         System auto-posts to parent portal: "Due to severe air quality (AQI 350),
         all outdoor activities cancelled today. PT classes moved indoors."

11:00 AM — Vayura sends update: "AQI improved to 180 (Moderate). Post-lunch
          outdoor recess may be possible for healthy students. Not recommended
          for students with respiratory conditions."
         Mr. Sharma approves limited outdoor recess for senior students.
```

---

## 4. Feature Specifications

### Feature Priority Summary

| ID | Feature | Priority | MVP? | GenAI? |
|---|---|---|---|---|
| F1 | Real-time AQI Dashboard | P1 | ✅ | No |
| F2 | 48-hour AQI Forecast | P1 | ✅ | No |
| F3 | Health Advisory Engine | P1 | ✅ | ✅ Yes |
| F4 | Household Profile | P1 | ✅ | No |
| F5 | Activity Planner | P1 | ✅ | ✅ Yes |
| F6 | Indoor Air Quality Guide | P2 | ❌ | ✅ Yes |
| F7 | Community Air Map | P2 | ❌ | No |
| F8 | School/Workplace Alerts | P2 | ❌ | ✅ Partial |
| F9 | Environmental Impact Calculator | P2 | ❌ | ✅ Partial |
| F10 | Historical AQI Trends | P2 | ❌ | No |
| F11 | Multi-city Comparison | P3 | ❌ | No |
| F12 | Commute Exposure Estimator | P3 | ❌ | ✅ Partial |
| F13 | Air Purifier ROI Calculator | P3 | ❌ | ✅ Partial |

---

### F1. Real-time AQI Dashboard

| Attribute | Detail |
|---|---|
| **Feature ID** | F1 |
| **Priority** | P1 — MVP (Week 1–3) |
| **Personas Served** | P1, P2, P3, P4 (all) |

#### User Problem

Users need to see the current air quality at their location in a format that is immediately understandable. Existing apps show raw AQI numbers without context. Users don't know what "AQI 285" means for their health, what pollutants are driving it, or how fresh the data is.

#### User Journey

```
1. User opens Vayura (or returns to app)
2. App detects user location via browser Geolocation API (or uses saved location)
3. Dashboard renders immediately with cached last-known AQI (if available)
4. Fresh data loads in background → updates dashboard
5. User sees:
   a. Large AQI number with NAQI category and color band
   b. Primary pollutant indicator (e.g., "Driven by PM2.5")
   c. 6 pollutant sub-index cards (PM2.5, PM10, SO2, NO2, CO, O3)
   d. Data source label (OBSERVED / ESTIMATED) with timestamp
   e. Quick health summary strip (e.g., "Unhealthy for Sensitive Groups")
6. User taps a pollutant card → sees detailed breakdown:
   a. Raw concentration (µg/m³ or mg/m³)
   b. Sub-index value
   c. NAQI breakpoint range it falls in
   d. 24-hour trend sparkline
7. User can toggle between NAQI (Indian) and US EPA AQI views
8. Pull-to-refresh triggers fresh data fetch
```

#### Required Data

| Data Point | Source (Primary) | Source (Fallback) | Refresh Interval |
|---|---|---|---|
| Current AQI + pollutant concentrations | OpenWeatherMap Air Pollution API | AQICN / WAQI API | 15 minutes |
| Station-level CPCB data | AQICN API (wraps CPCB) | CPCB Open Data Portal (scraping) | 30 minutes |
| Weather context (temp, humidity, wind) | OpenWeatherMap Current Weather API | OpenMeteo API | 30 minutes |
| User location | Browser Geolocation API | Saved user preference | On demand |

#### Backend Responsibilities

**API Endpoints:**

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/aqi/current?lat={lat}&lon={lon}` | Returns current AQI with pollutant breakdown |
| `GET` | `/api/aqi/current?city={city_code}` | Returns current AQI for a named city |
| `GET` | `/api/aqi/pollutant/{pollutant_id}?lat={lat}&lon={lon}` | Returns detailed pollutant data with 24h trend |

**Calculations (Deterministic):**

The backend MUST calculate Indian NAQI from raw pollutant concentrations using the CPCB breakpoint table. See [Section 9.1 — AQI Calculation Formula](#91-indian-naqi-calculation) for the complete algorithm.

**Caching Strategy:**

- Cache AQI response in Redis (Upstash) with key `aqi:current:{lat_rounded}:{lon_rounded}` and TTL of 15 minutes.
- Round coordinates to 2 decimal places for cache key normalization (effectively ~1.1 km grid).
- If cache hit and data is < 15 min old, return cached. Otherwise, fetch fresh from upstream APIs.

**Data Aggregation:**

- Fetch from OpenWeatherMap first. If response is valid, use as primary.
- Concurrently fetch from AQICN for the nearest CPCB station. If AQICN data is from a station < 5 km away and is more recent, prefer the AQICN data for that specific pollutant.
- If OpenWeatherMap fails, use AQICN as sole source.
- If both fail, check for OpenMeteo weather data (AQI is unavailable from OpenMeteo — only weather context).
- If all sources fail, return cached data with a `stale: true` flag and the age of the cache.

**Validation:**

- Reject any AQI sub-index > 500 or < 0 as invalid.
- Reject PM2.5 concentrations > 1000 µg/m³ as sensor error (flag for review).
- Reject any data with a timestamp older than 6 hours as stale.
- If fewer than 3 pollutants have valid data, mark overall AQI as `ESTIMATED` rather than `OBSERVED`.

#### Frontend Responsibilities

**Components:**

| Component | Purpose |
|---|---|
| `<AqiDashboard />` | Main container — orchestrates data fetching and layout |
| `<AqiHero />` | Large AQI number display with color band and category label |
| `<PollutantGrid />` | 6-card grid showing sub-index for each pollutant |
| `<PollutantDetailSheet />` | Bottom sheet with detailed breakdown for a tapped pollutant |
| `<DataSourceBadge />` | Shows OBSERVED/ESTIMATED label with timestamp |
| `<AqiStandardToggle />` | Toggle between Indian NAQI and US EPA AQI |
| `<WeatherStrip />` | Compact weather context bar (temp, humidity, wind) |

**States:**

| State | Behavior |
|---|---|
| `loading` (first visit, no cache) | Skeleton screen with pulsing placeholders |
| `loading` (has cache) | Show cached data immediately, spinner on refresh indicator |
| `success` | Full dashboard with fresh data |
| `stale` | Show data with amber "Data from X minutes ago" banner |
| `error` | Show last cached data (if any) with red error banner + retry button |
| `no-location` | Prompt for location access or manual city selection |

**Color System (NAQI):**

| AQI Range | Category | Color (Hex) | Text Color |
|---|---|---|---|
| 0–50 | Good | `#009966` | White |
| 51–100 | Satisfactory | `#58A633` | White |
| 101–200 | Moderate | `#FFDE33` | Black |
| 201–300 | Poor | `#FF9933` | Black |
| 301–400 | Very Poor | `#CC0033` | White |
| 401–500 | Severe | `#660099` | White |

#### GenAI Involvement

**None.** The AQI dashboard is entirely deterministic. Gemini does NOT generate, interpret, or modify any AQI numbers or pollutant concentrations. The dashboard is a pure data display feature.

#### Deterministic Calculations

All AQI calculations follow the Indian NAQI standard. See [Appendix 9.1](#91-indian-naqi-calculation) for the complete breakpoint table and interpolation formula.

**Core formula for each pollutant sub-index:**

```
I_p = ((I_HI - I_LO) / (BP_HI - BP_LO)) * (C_p - BP_LO) + I_LO
```

Where:
- `I_p` = Sub-index for pollutant p
- `C_p` = Actual ambient concentration of pollutant p
- `BP_HI` = Breakpoint concentration ≥ C_p
- `BP_LO` = Breakpoint concentration ≤ C_p
- `I_HI` = AQI value corresponding to BP_HI
- `I_LO` = AQI value corresponding to BP_LO

**Overall AQI = max(I_PM2.5, I_PM10, I_SO2, I_NO2, I_CO, I_O3)**

The pollutant with the highest sub-index is the "primary pollutant" or "dominant pollutant."

#### Failure Conditions

| Failure | Detection | User Impact | Mitigation |
|---|---|---|---|
| OpenWeatherMap API down | HTTP 5xx or timeout > 5s | No fresh data | Fallback to AQICN; show cached data with staleness badge |
| AQICN API down | HTTP 5xx or timeout > 5s | Missing station-level data | Use OpenWeatherMap alone; note reduced accuracy |
| All APIs down | All fetches fail | No fresh data at all | Show last cached data with red "Data may be outdated" banner; show age |
| Location permission denied | Geolocation API error | Cannot determine user location | Show city selector modal; default to Delhi |
| Redis cache unavailable | Connection error | Slower responses, no staleness protection | Bypass cache; direct API fetch on every request; in-memory fallback with 5-min TTL |
| Invalid/out-of-range pollutant data | Validation checks | Potential incorrect AQI | Drop the invalid pollutant; recalculate AQI from remaining valid pollutants; flag as `ESTIMATED` |

#### Testing Requirements

**Unit Tests (Vitest):**
- AQI sub-index calculation for each pollutant across all breakpoint ranges (minimum 6 tests × 6 pollutants = 36 tests).
- Edge cases: concentration exactly on a breakpoint boundary, concentration = 0, concentration exceeding the highest breakpoint.
- Data source priority logic: test fallback cascading.
- Cache key normalization (coordinate rounding).
- Validation logic (reject out-of-range values).

**Integration Tests (Supertest):**
- `/api/aqi/current` with valid coordinates returns correctly structured response.
- `/api/aqi/current` with invalid coordinates returns 400.
- Cached response is returned when upstream API is mocked to fail.
- Stale flag is set correctly when cached data exceeds age threshold.

**E2E Tests (Playwright):**
- Dashboard loads and displays AQI within 3 seconds.
- Pollutant card tap opens detail sheet.
- NAQI/EPA toggle switches values correctly.
- Pull-to-refresh triggers data update.
- Location permission denial shows city selector.

#### Acceptance Criteria

- [ ] Dashboard displays current AQI with correct NAQI category and color within 2 seconds of page load.
- [ ] All 6 pollutant sub-indices are displayed with correct values matching the CPCB breakpoint formula.
- [ ] Data source label (OBSERVED/ESTIMATED) is visible and accurate.
- [ ] Timestamp shows last-updated time in user-readable format ("Updated 3 minutes ago").
- [ ] AQI standard toggle switches between NAQI and US EPA AQI correctly.
- [ ] Cached data is shown immediately on return visits while fresh data loads.
- [ ] Dashboard works on a Samsung Galaxy M14 (budget Android) over 3G within 4 seconds.
- [ ] Screen reader correctly announces AQI value, category, and health implication.

---

### F2. 48-hour AQI Forecast

| Attribute | Detail |
|---|---|
| **Feature ID** | F2 |
| **Priority** | P1 — MVP (Week 1–3) |
| **Personas Served** | P1 (planning), P2 (exercise timing), P4 (school scheduling) |

#### User Problem

Users can see current AQI but cannot plan ahead. A parent needs to know if afternoon AQI will be better for outdoor play. A runner needs to know the best time window for exercise. A school needs to decide about tomorrow's sports day.

#### User Journey

```
1. User navigates to "Forecast" tab (or scrolls down on dashboard)
2. Sees 48-hour AQI forecast displayed as:
   a. Hourly bar chart for the next 24 hours (color-coded by NAQI category)
   b. Summary cards for 6-hour blocks (Morning, Afternoon, Evening, Night × 2 days)
   c. "Best Window" highlight — the period with lowest forecast AQI
3. User taps a time block → sees forecast pollutant breakdown for that period
4. "Best window for outdoor activity" is prominently highlighted
5. Forecast confidence indicator shows HIGH / MEDIUM / LOW based on:
   a. How far in the future (< 6h = HIGH, 6–24h = MEDIUM, 24–48h = LOW)
   b. How stable recent readings have been
6. All forecast data is clearly labeled "FORECAST" with distinct visual treatment
```

#### Required Data

| Data Point | Source (Primary) | Source (Fallback) | Refresh Interval |
|---|---|---|---|
| Hourly AQI forecast | OpenWeatherMap Air Pollution Forecast API | None (feature degrades) | 1 hour |
| Weather forecast (temp, wind, humidity) | OpenWeatherMap Forecast API | OpenMeteo Forecast API | 1 hour |
| Historical AQI (for trend context) | Internal database (cached past readings) | — | Continuous |

#### Backend Responsibilities

**API Endpoints:**

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/aqi/forecast?lat={lat}&lon={lon}&hours=48` | Returns hourly AQI forecast for the next 48 hours |
| `GET` | `/api/aqi/forecast/best-window?lat={lat}&lon={lon}&duration={hours}` | Returns the best N-hour contiguous window with lowest average AQI |

**Calculations (Deterministic):**

- Forecast pollutant concentrations come from OpenWeatherMap's model output.
- Sub-indices for forecast hours are calculated using the **same CPCB breakpoint formula** as F1 — forecast does not change the calculation method, only the input source.
- **Best Window Algorithm:**
  1. Receive hourly forecast AQI values for the next 48 hours.
  2. Apply a sliding window of size `duration` (default: 2 hours).
  3. For each window position, calculate average AQI.
  4. Return the window with the lowest average AQI.
  5. If multiple windows have equal average, prefer the earliest one.
  6. Only consider windows during waking hours (6 AM – 9 PM) unless user specifies otherwise.

**Caching Strategy:**
- Cache forecast response in Redis with key `aqi:forecast:{lat_rounded}:{lon_rounded}` and TTL of 1 hour.

#### Frontend Responsibilities

**Components:**

| Component | Purpose |
|---|---|
| `<ForecastChart />` | 48-hour bar chart using Recharts, color-coded by NAQI category |
| `<TimeBlockCards />` | Summary cards for 6-hour blocks |
| `<BestWindowBanner />` | Highlighted card showing optimal outdoor window |
| `<ForecastConfidenceBadge />` | HIGH / MEDIUM / LOW confidence indicator |
| `<ForecastPollutantDetail />` | Detailed pollutant breakdown for a selected time slot |

**Interactions:**
- Tap/click on a bar in the chart → scroll to and highlight corresponding time block card.
- Swipe left/right to navigate between today and tomorrow.
- "Best window" banner is sticky at the top of the forecast section.

#### GenAI Involvement

**None.** Forecast display is entirely deterministic. Gemini does NOT generate or modify forecast values. (Gemini is used in F5 Activity Planner to *interpret* forecasts, but F2 purely displays data.)

#### Deterministic Calculations

Same CPCB breakpoint formula as F1, applied to forecast concentration values. The only difference is the data label: `FORECAST` instead of `OBSERVED`.

**Confidence Score (deterministic heuristic):**

```
if hours_ahead <= 6:
    confidence = "HIGH"
elif hours_ahead <= 24:
    confidence = "MEDIUM"
else:
    confidence = "LOW"

# Downgrade by one level if AQI variance in last 6 hours > 100
recent_variance = max(last_6_hours_aqi) - min(last_6_hours_aqi)
if recent_variance > 100:
    confidence = downgrade(confidence)  # HIGH→MEDIUM, MEDIUM→LOW, LOW→LOW
```

#### Failure Conditions

| Failure | Detection | User Impact | Mitigation |
|---|---|---|---|
| OpenWeatherMap Forecast API down | HTTP 5xx or timeout | No forecast available | Show "Forecast temporarily unavailable" with last known forecast if < 3h old |
| Forecast data only partially available (e.g., 12 hours instead of 48) | Response length check | Incomplete forecast | Show available hours with note "Forecast available until X:00" |
| Stale forecast (cached forecast > 3h old) | TTL and timestamp check | Potentially inaccurate | Show with amber staleness badge; auto-retry every 15 min |

#### Testing Requirements

**Unit Tests:**
- Best window algorithm: test with uniform AQI, variable AQI, edge cases (best window at start/end of range).
- Confidence score calculation across all time ranges and variance conditions.
- CPCB formula applied to forecast concentrations (reuse F1 calculation tests).

**Integration Tests:**
- `/api/aqi/forecast` returns correctly structured 48-hour array.
- Partial forecast data is handled gracefully.

**E2E Tests:**
- Forecast chart renders with correct number of bars.
- Tapping a bar highlights the correct time block.
- Best window banner is visible and shows a valid future time.

#### Acceptance Criteria

- [ ] 48-hour forecast displays as a color-coded hourly bar chart.
- [ ] Each forecast hour is labeled `FORECAST` distinctly from observed data.
- [ ] "Best Window" for outdoor activity is highlighted prominently.
- [ ] Confidence badge (HIGH/MEDIUM/LOW) is shown for each time block.
- [ ] Forecast loads within 2 seconds.
- [ ] Chart is scrollable/swipeable on mobile.
- [ ] Forecast degrades gracefully when upstream API provides partial data.

---

### F3. Health Advisory Engine

| Attribute | Detail |
|---|---|
| **Feature ID** | F3 |
| **Priority** | P1 — MVP (Week 1–3) |
| **Personas Served** | P1 (family health), P2 (exercise safety), P3 (husband's COPD), P4 (student safety) |

#### User Problem

Raw AQI numbers don't tell a user what to *do*. A healthy adult and a child with asthma need different advice at the same AQI level. Users want personalized, plain-language health guidance that accounts for their specific conditions.

#### User Journey

```
1. User opens Vayura → Dashboard loads with current AQI
2. Below the AQI hero, user sees personalized Health Advisory cards:
   a. One card per household member (if profiles exist)
   b. Each card shows: member name, risk level (color-coded), 1-line advisory
3. User taps a card → sees detailed advisory:
   a. 2–3 paragraph plain-language explanation
   b. Specific do/don't recommendations
   c. When applicable: mask recommendation, medication reminder, ventilation advice
   d. Clear "AI Generated" label with disclaimer
4. User can ask a follow-up question via text input
   (e.g., "Is it safe for Ananya to walk to school today?")
5. Gemini generates a contextual response using current AQI + user's health profile
6. Response is displayed with source attribution and disclaimer
```

#### Required Data

| Data Point | Source | Usage |
|---|---|---|
| Current AQI + pollutant breakdown | F1 (AQI Dashboard) | Context for advisory generation |
| AQI Forecast (next 12h) | F2 (Forecast) | Trend-aware advice ("air quality is improving/worsening") |
| User health profiles | F4 (Household Profile) — PostgreSQL | Personalization basis |
| Health guideline rules | Deterministic rule engine (server-side) | Base risk assessment |
| Contextual explanation | Google Gemini 2.0 Flash | Natural language advisory text |

#### Backend Responsibilities

**API Endpoints:**

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/advisory/household?lat={lat}&lon={lon}` | Returns advisory cards for all household members |
| `GET` | `/api/advisory/member/{member_id}?lat={lat}&lon={lon}` | Returns detailed advisory for a specific member |
| `POST` | `/api/advisory/ask` | Free-form question → Gemini-powered contextual answer |

**Architecture — Two-Layer Advisory System:**

> [!IMPORTANT]
> The advisory system uses a **deterministic base + GenAI enhancement** architecture. The deterministic layer is the safety floor — Gemini enriches but NEVER overrides it.

**Layer 1: Deterministic Risk Assessment (MUST run first)**

```
Input: AQI value, pollutant breakdown, member health profile
Output: Risk level (LOW / MODERATE / HIGH / VERY_HIGH / SEVERE)
        + base recommendation set

Rules:
┌──────────┬──────────────────┬──────────────────────────────────┐
│ AQI      │ Healthy Adult    │ Sensitive Individual             │
│ Range    │ Risk Level       │ (Asthma, COPD, Cardiac, <10y,   │
│          │                  │  >60y, Pregnant)                 │
├──────────┼──────────────────┼──────────────────────────────────┤
│ 0–50     │ LOW              │ LOW                              │
│ 51–100   │ LOW              │ MODERATE                         │
│ 101–200  │ MODERATE         │ HIGH                             │
│ 201–300  │ HIGH             │ VERY_HIGH                        │
│ 301–400  │ VERY_HIGH        │ SEVERE                           │
│ 401–500  │ SEVERE           │ SEVERE                           │
└──────────┴──────────────────┴──────────────────────────────────┘

"Sensitive Individual" flag is TRUE if member has ANY of:
- age < 10
- age > 60
- health_conditions includes: asthma, copd, cardiac, pregnancy
```

Each risk level maps to a deterministic recommendation set:

| Risk Level | Outdoor Activity | Mask | Windows | Exercise | Medical |
|---|---|---|---|---|---|
| LOW | ✅ Normal | Not needed | Open OK | Normal | — |
| MODERATE | ✅ Limit prolonged | Recommended for sensitive | Limit opening | Reduce intensity | — |
| HIGH | ⚠️ Reduce outdoor | N95 recommended | Keep closed | Avoid outdoor | Monitor symptoms |
| VERY_HIGH | ❌ Avoid outdoor | N95 required | Keep closed | Indoor only | Have medication ready |
| SEVERE | ❌ Stay indoors | N95 if must go out | Sealed, purifier on | None | Seek medical advice if symptoms |

**Layer 2: Gemini Enhancement (runs after Layer 1)**

Gemini 2.0 Flash receives:
- The deterministic risk level and base recommendations (as system context)
- Current AQI, pollutant breakdown, weather data
- Member's health profile (age, conditions)
- User's question (if free-form)

**Gemini's role:**
- Translate the deterministic recommendations into natural, empathetic language.
- Add contextual explanations ("The high PM2.5 today is likely due to low wind speeds trapping pollutants close to the ground").
- Personalize phrasing for the specific member ("Since Ananya has asthma, her airways are more sensitive to PM2.5 particles...").
- Answer free-form questions within the guardrails of the deterministic assessment.

**Gemini MUST NOT:**
- Generate or modify AQI numbers.
- Contradict the deterministic risk level (e.g., if deterministic says SEVERE, Gemini cannot say "it's fine to go outside").
- Make medical diagnoses ("You may have asthma" — NEVER).
- Guarantee health outcomes ("Following this advice will keep you safe" — NEVER).
- Fabricate environmental readings or health statistics.

**Prompt Template (server-side, never exposed to client):**

```
System: You are a health advisory assistant for the Vayura air quality platform.
Your role is to explain air quality conditions and provide practical guidance.

RULES YOU MUST FOLLOW:
1. The deterministic risk assessment has already determined the risk level.
   You MUST NOT contradict it. The risk level is: {risk_level}.
2. Base recommendations are: {base_recommendations}. Explain and contextualize
   these, but do NOT lower the risk level or suggest it's safer than assessed.
3. NEVER state or imply a medical diagnosis.
4. NEVER guarantee health outcomes or protection.
5. NEVER fabricate AQI numbers, pollutant concentrations, or statistics.
6. Use simple, empathetic language. Assume the reader is not a scientist.
7. If the user asks something outside your scope (medical treatment, medication
   dosing), politely redirect them to consult their doctor.
8. Respond in {user_language} (English or Hindi).

Context:
- Current AQI: {aqi_value} ({aqi_category})
- Primary pollutant: {primary_pollutant} at {concentration} µg/m³
- Weather: {temp}°C, {humidity}% humidity, wind {wind_speed} km/h {wind_direction}
- Forecast trend: {trend_description}
- Member: {member_name}, age {member_age}
- Health conditions: {conditions_list}

Task: {Generate a 2-3 paragraph health advisory | Answer the user's question: "{user_question}"}
```

**Caching:** Advisory responses are cached per member profile hash + AQI range (not exact AQI value) for 30 minutes. If AQI moves to a different NAQI category, cache is invalidated.

#### Frontend Responsibilities

**Components:**

| Component | Purpose |
|---|---|
| `<AdvisoryCardList />` | List of advisory cards, one per household member |
| `<AdvisoryCard />` | Compact card: member name, risk badge, 1-line summary |
| `<AdvisoryDetail />` | Full advisory with Gemini-generated explanation |
| `<AdvisoryDisclaimer />` | Persistent disclaimer about AI limitations |
| `<AskFollowUp />` | Text input for free-form questions |
| `<AiGeneratedBadge />` | Clearly marks Gemini-generated content |

**Interactions:**
- Advisory cards update when AQI data refreshes (every 15 min).
- Free-form question has a 500-character limit.
- Loading state for Gemini response shows typing indicator.
- Gemini response streams if supported, or shows after full generation.

#### Failure Conditions

| Failure | Detection | User Impact | Mitigation |
|---|---|---|---|
| Gemini API down | HTTP error or timeout > 10s | No natural language advisory | Show deterministic risk level + base recommendation bullets (Layer 1 only) — still actionable |
| Gemini returns inappropriate content | Content safety filter / guardrail check | Potentially harmful advice | Discard Gemini response; fall back to Layer 1 deterministic output |
| Gemini contradicts deterministic risk level | Post-generation validation check | Conflicting advice | Discard Gemini response; fall back to Layer 1 |
| No household profile exists | Profile check | Cannot personalize | Show generic advisory based on "healthy adult" default |
| AQI data unavailable (F1 failure) | Dependency check | Cannot generate advisory | Show "Advisory unavailable — AQI data not available" with last-known advisory if < 1h old |

#### Testing Requirements

**Unit Tests:**
- Deterministic risk level matrix: test all AQI ranges × (healthy adult, sensitive individual) = 12 test cases minimum.
- Sensitive individual flag logic: test each condition individually and in combination.
- Recommendation mapping for each risk level.
- Gemini prompt template construction with various inputs.
- Post-generation validation: test Gemini responses that contradict risk level are rejected.

**Integration Tests:**
- `/api/advisory/household` returns advisory cards for all household members.
- `/api/advisory/ask` with valid question returns Gemini response with correct guardrails.
- Gemini failure falls back to deterministic output correctly.

**E2E Tests:**
- Advisory cards display for each household member.
- Tapping card shows detailed advisory with AI_GENERATED label.
- Free-form question submission works and shows response.
- Disclaimer is visible on all advisory screens.

#### Acceptance Criteria

- [ ] Advisory cards display for each household member with correct risk level color.
- [ ] Risk level is determined deterministically and matches the AQI × sensitivity matrix.
- [ ] Gemini-generated advisory text is clearly labeled `AI_GENERATED`.
- [ ] Disclaimer about AI limitations is visible on every advisory screen.
- [ ] Free-form follow-up questions receive contextual responses.
- [ ] If Gemini fails, deterministic fallback advisory is shown (not an error screen).
- [ ] Advisory content is available in both English and Hindi.
- [ ] No advisory text contains medical diagnoses or health outcome guarantees.

---

### F4. Household Profile

| Attribute | Detail |
|---|---|
| **Feature ID** | F4 |
| **Priority** | P1 — MVP (Week 1–3) |
| **Personas Served** | P1 (family profiles), P3 (husband's COPD) |

#### User Problem

Air quality impacts different people differently. Without knowing the user's household composition and health conditions, the app can only provide generic advice. Users need a simple way to set up profiles for family members so that advisories are personalized.

#### User Journey

```
1. During onboarding (or from Settings), user taps "Set up your household"
2. User adds household members one at a time:
   a. Name (required)
   b. Age (required)
   c. Relationship (optional: self, spouse, child, parent, other)
   d. Health conditions (multi-select checklist):
      - Asthma
      - COPD
      - Cardiac condition
      - Pregnancy
      - Allergies (seasonal/respiratory)
      - None / Prefer not to say
3. User can add up to 8 household members
4. User can edit or remove members later
5. Profiles are stored in PostgreSQL (via Supabase), encrypted at rest
6. Profiles feed into F3 (Health Advisory) and F5 (Activity Planner)
```

#### Required Data

| Data Point | Source | Storage |
|---|---|---|
| Member name | User input | PostgreSQL (Supabase), encrypted |
| Member age | User input | PostgreSQL |
| Member health conditions | User input | PostgreSQL, encrypted |
| Household association | Auth (NextAuth.js) user ID | PostgreSQL foreign key |

#### Backend Responsibilities

**API Endpoints:**

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/household/members` | List all household members for authenticated user |
| `POST` | `/api/household/members` | Add a new member |
| `PUT` | `/api/household/members/{id}` | Update a member |
| `DELETE` | `/api/household/members/{id}` | Remove a member |

**Data Model:**

```sql
CREATE TABLE household_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name VARCHAR(100) NOT NULL,
  age INTEGER NOT NULL CHECK (age >= 0 AND age <= 120),
  relationship VARCHAR(20), -- 'self', 'spouse', 'child', 'parent', 'other'
  health_conditions TEXT[], -- ['asthma', 'copd', 'cardiac', 'pregnancy', 'allergies']
  is_sensitive BOOLEAN GENERATED ALWAYS AS (
    age < 10 OR age > 60 OR
    'asthma' = ANY(health_conditions) OR
    'copd' = ANY(health_conditions) OR
    'cardiac' = ANY(health_conditions) OR
    'pregnancy' = ANY(health_conditions)
  ) STORED,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_household_user ON household_members(user_id);
```

**Validation:**
- Name: 1–100 characters, trimmed, no HTML.
- Age: integer 0–120.
- Health conditions: only accepted values from the predefined list.
- Maximum 8 members per household.
- Authentication required for all endpoints (NextAuth.js session).

**Privacy:**
- Health data (conditions array) is encrypted at rest in Supabase (Supabase enables this by default via PostgreSQL encryption).
- Health data is NEVER sent to analytics, monitoring, or any third-party service.
- Health data is sent to Gemini ONLY within the advisory prompt, with no PII beyond first name and age.
- Full name is never sent to Gemini — only first name or pseudonym.

#### Frontend Responsibilities

**Components:**

| Component | Purpose |
|---|---|
| `<HouseholdSetup />` | Onboarding flow for initial household creation |
| `<MemberForm />` | Add/edit form for a single member |
| `<MemberCard />` | Display card for a household member with edit/delete actions |
| `<HealthConditionSelector />` | Multi-select checklist for conditions |
| `<HouseholdList />` | Settings page listing all household members |

**Interactions:**
- Form validation with inline error messages.
- Confirmation dialog before deleting a member.
- After adding a member, return to household list with success toast.
- Health conditions selector uses accessible checkboxes with icons.

#### GenAI Involvement

**None.** Household profile is a pure CRUD feature. No GenAI is involved in storing or managing profiles. GenAI consumes profile data in F3 and F5.

#### Failure Conditions

| Failure | Detection | User Impact | Mitigation |
|---|---|---|---|
| Supabase/PostgreSQL down | Connection error | Cannot save/load profiles | Show cached profiles from local storage; queue writes for retry |
| Auth session expired | 401 response | Cannot access profiles | Redirect to login; preserve form data in session storage |

#### Testing Requirements

**Unit Tests:**
- `is_sensitive` flag calculation: test all combinations of age and conditions.
- Input validation: test name length, age range, condition values.
- Member count limit (max 8).

**Integration Tests:**
- Full CRUD lifecycle: create, read, update, delete a member.
- Authentication enforcement: unauthenticated requests return 401.
- Cross-user isolation: user A cannot see user B's members.

**E2E Tests:**
- Onboarding flow: add 3 household members with varying profiles.
- Edit a member's health conditions and verify advisory updates.
- Delete a member and confirm removal.

#### Acceptance Criteria

- [ ] User can add up to 8 household members with name, age, and health conditions.
- [ ] `is_sensitive` flag is correctly derived from age and conditions.
- [ ] Profiles are stored securely in PostgreSQL with encryption at rest.
- [ ] Health data is never sent to analytics or monitoring.
- [ ] CRUD operations require authentication.
- [ ] Form validates inputs and shows clear error messages.
- [ ] Profiles persist across sessions and devices (via backend storage).

---

### F5. Activity Planner

| Attribute | Detail |
|---|---|
| **Feature ID** | F5 |
| **Priority** | P1 — MVP (Week 1–3) |
| **Personas Served** | P1 (school/play decisions), P2 (exercise timing), P4 (school activities) |

#### User Problem

Users want to answer specific activity questions: "Should I go for a run?", "Can kids play outside after school?", "Is it safe for the morning assembly?" They need activity-specific recommendations that account for exertion level, duration, and the specific person's health profile.

#### User Journey

```
1. User navigates to "Plan Activity" section
2. User selects an activity from presets or types a custom one:
   Presets: Morning Walk, Running, Cycling, Kids Outdoor Play,
            School Assembly, Park Visit, Commute by Auto/Walk
3. User selects which household member(s) this is for
4. User optionally sets preferred time window
5. System generates recommendation:
   a. ✅ / ⚠️ / ❌ status for the selected activity + time + member
   b. If ❌, suggests the best alternative time window (from F2 forecast)
   c. Precautions (mask, duration limit, hydration)
   d. Intensity adjustment recommendation (e.g., "walk instead of run")
6. Recommendation includes Gemini-generated explanation contextualized
   to the specific activity and person
```

#### Required Data

| Data Point | Source | Usage |
|---|---|---|
| Current AQI + forecast | F1 + F2 | Activity safety assessment |
| Member health profile | F4 | Personalized risk |
| Activity exertion level | Predefined mapping (deterministic) | Exposure multiplier |
| Weather forecast | OpenWeatherMap / OpenMeteo | Comfort/safety context |

**Activity Exertion Mapping (Deterministic):**

| Activity | Exertion Level | Ventilation Multiplier | Max Safe AQI (Healthy) | Max Safe AQI (Sensitive) |
|---|---|---|---|---|
| Morning Walk | Light | 2x | 200 | 100 |
| Running | High | 5x | 150 | 75 |
| Cycling | High | 5x | 150 | 75 |
| Kids Outdoor Play | Moderate | 3x | 175 | 100 |
| School Assembly | Light (stationary) | 1.5x | 250 | 150 |
| Park Visit | Light–Moderate | 2.5x | 200 | 100 |
| Commute (Walking) | Moderate | 3x | 200 | 100 |

> **Ventilation Multiplier** reflects the increased breathing rate during different activities. During high-exertion exercise, a person inhales 4–5x more air volume, proportionally increasing pollutant intake.

#### Backend Responsibilities

**API Endpoints:**

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/activity/plan` | Assess a specific activity for specific members at a specific time |

**Request Body:**
```json
{
  "activity": "running",
  "member_ids": ["uuid-1"],
  "preferred_time": "2026-11-23T06:00:00+05:30",
  "duration_minutes": 45,
  "location": { "lat": 28.4595, "lon": 77.0266 }
}
```

**Response Body:**
```json
{
  "assessments": [
    {
      "member_id": "uuid-1",
      "member_name": "Rahul",
      "activity": "running",
      "requested_time": "2026-11-23T06:00:00+05:30",
      "forecast_aqi": 340,
      "status": "NOT_RECOMMENDED",
      "risk_level": "VERY_HIGH",
      "effective_exposure": 1700,
      "best_alternative": {
        "time": "2026-11-23T14:00:00+05:30",
        "forecast_aqi": 150,
        "status": "CAUTION",
        "note": "Light jog OK. Avoid high intensity."
      },
      "precautions": ["Wear N95 mask", "Limit to 30 minutes", "Carry water"],
      "advisory": {
        "text": "Running at 6 AM is not recommended today, Rahul. The forecast AQI of 340...",
        "label": "AI_GENERATED",
        "disclaimer": "This is AI-generated guidance, not medical advice."
      }
    }
  ],
  "data_labels": {
    "forecast_aqi": "FORECAST",
    "advisory_text": "AI_GENERATED"
  }
}
```

**Deterministic Assessment Logic:**

```
effective_exposure = forecast_aqi × ventilation_multiplier × (duration_minutes / 60)

if forecast_aqi <= max_safe_aqi_for_member_sensitivity:
    status = "RECOMMENDED"
elif forecast_aqi <= max_safe_aqi_for_member_sensitivity × 1.5:
    status = "CAUTION"
else:
    status = "NOT_RECOMMENDED"
```

**Gemini Enhancement (via F3 prompt pattern):**
After the deterministic assessment, Gemini generates a 2–3 sentence explanation personalized to the member, activity, and conditions. Same guardrails as F3.

#### Frontend Responsibilities

**Components:**

| Component | Purpose |
|---|---|
| `<ActivityPlanner />` | Main planner view |
| `<ActivitySelector />` | Preset activity buttons + custom input |
| `<MemberSelector />` | Household member multi-select |
| `<TimeSelector />` | Time picker for preferred window |
| `<ActivityResult />` | Result card with status, precautions, alternative |
| `<AlternativeTimeBanner />` | Suggested better time window |

#### Failure Conditions

| Failure | Detection | User Impact | Mitigation |
|---|---|---|---|
| Forecast unavailable | F2 dependency failure | Cannot assess future activities | Use current AQI for immediate assessments; disable future planning with message |
| Gemini failure | API error | No natural language explanation | Show deterministic status (✅/⚠️/❌) + bullet precautions without prose |
| No household profiles | F4 empty | Cannot personalize | Assess as "healthy adult" default; prompt to set up profiles |

#### Testing Requirements

**Unit Tests:**
- Effective exposure calculation for all activity types × member sensitivities.
- Status determination logic (RECOMMENDED / CAUTION / NOT_RECOMMENDED) across AQI ranges.
- Best alternative time window selection from forecast data.

**Integration Tests:**
- `/api/activity/plan` with valid inputs returns structured assessment.
- Activity for sensitive member returns higher risk than healthy member at same AQI.

**E2E Tests:**
- Select "Running" for a healthy adult member → see correct recommendation.
- Select "Kids Outdoor Play" for an asthmatic child → see correct (more restrictive) recommendation.
- When status is NOT_RECOMMENDED, alternative time window is displayed.

#### Acceptance Criteria

- [ ] User can select from 7 preset activities or enter a custom activity.
- [ ] Assessment accounts for activity exertion level (ventilation multiplier).
- [ ] Sensitive household members receive more restrictive thresholds.
- [ ] "Best alternative time" is displayed when current time is not recommended.
- [ ] Effective exposure metric is calculated and displayed.
- [ ] Gemini-generated explanation is labeled `AI_GENERATED`.
- [ ] Deterministic fallback is shown when Gemini is unavailable.

---

### F6. Indoor Air Quality Guide

| Attribute | Detail |
|---|---|
| **Feature ID** | F6 |
| **Priority** | P2 — Post-MVP (Week 4–6) |
| **Personas Served** | P1 (home protection), P3 (husband's COPD) |

#### User Problem

When outdoor air is hazardous, users are told to "stay indoors" — but many Indian homes lack air purifiers, have poor sealing, and don't understand indoor pollution sources (incense, cooking fumes, mosquito coils). Users need guidance on improving indoor air quality.

#### User Journey

```
1. User navigates to "Indoor Air" section
2. Answers quick questionnaire:
   a. Home type (apartment / independent house / floor of a house)
   b. Approximate size (1BHK / 2BHK / 3BHK / villa)
   c. Number of rooms
   d. Do you have an air purifier? (Yes / No / Planning to buy)
   e. Common indoor pollution sources (cooking gas, incense, mosquito coils, smoking)
3. System generates an Indoor Air Quality Score (estimated, not measured)
4. Provides actionable recommendations:
   a. Ventilation strategy based on outdoor AQI forecast
      ("Open windows during 2–4 PM when forecast AQI drops to 150")
   b. Indoor pollution source mitigation tips
   c. DIY air purification tips (wet mopping, indoor plants — with evidence caveats)
   d. If user has purifier: optimal placement and runtime guidance
   e. If user doesn't: purifier recommendations based on room size and budget
5. Gemini generates contextual explanation tying indoor and outdoor factors together
```

#### Required Data

| Data Point | Source | Usage |
|---|---|---|
| Outdoor AQI + forecast | F1 + F2 | Ventilation window calculation |
| Home configuration | User input (questionnaire) | Indoor estimation model |
| Indoor pollution sources | User input | Source-specific advice |

#### Backend Responsibilities

**API Endpoints:**

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/indoor/assess` | Indoor air quality assessment based on questionnaire |
| `GET` | `/api/indoor/ventilation-window?lat={lat}&lon={lon}` | Best time to open windows (derived from F2 forecast) |

**Indoor AQI Estimation (Deterministic Heuristic):**

Since there is no indoor sensor data, the system uses a heuristic model:

```
estimated_indoor_pm25 = outdoor_pm25 × infiltration_factor + indoor_sources_contribution

infiltration_factor:
  - Apartment (closed windows): 0.3–0.5
  - Independent house (closed windows): 0.5–0.7
  - Open windows: 0.8–0.95

indoor_sources_contribution (µg/m³):
  - Cooking gas (LPG, 1 hour/day): +20
  - Incense burning: +40
  - Mosquito coil: +100
  - Indoor smoking: +150

if has_purifier:
  estimated_indoor_pm25 *= purifier_efficiency_factor  # ~0.3 for HEPA purifier in correct room size
```

> [!NOTE]
> This estimation is clearly labeled `ESTIMATED` — not measured data. The UI must clearly state that actual indoor air quality may vary and recommend users consider purchasing an indoor air quality monitor for accurate readings.

**Ventilation Window Calculation:**
Reuses F2 forecast data. Finds the continuous period where outdoor AQI < user's indoor estimated AQI (i.e., opening windows would *improve* air quality).

#### Frontend Responsibilities

**Components:**

| Component | Purpose |
|---|---|
| `<IndoorAssessmentWizard />` | Step-by-step questionnaire |
| `<IndoorAqiScore />` | Estimated indoor AQI display (clearly labeled ESTIMATED) |
| `<VentilationWindowCard />` | When to open/close windows |
| `<IndoorSourceCards />` | Cards for each indoor pollution source with mitigation tips |
| `<PurifierRecommendation />` | Room-size-based purifier guidance |

#### GenAI Involvement

Gemini generates:
- Contextual explanation linking outdoor conditions to indoor impact.
- Personalized tips based on the user's specific home configuration and pollution sources.
- Answers to follow-up questions about indoor air management.

Gemini MUST NOT:
- Generate fake indoor AQI measurements.
- Recommend specific product brands (recommendations are by filter type and room coverage).
- Make health claims about indoor plants' air purification ability beyond established evidence.

#### Deterministic Calculations

Indoor PM2.5 estimation formula as described above. All factors are documented and transparent to the user.

#### Failure Conditions

| Failure | User Impact | Mitigation |
|---|---|---|
| Outdoor AQI unavailable | Cannot calculate indoor estimate or ventilation window | Show generic indoor tips without estimation; note dependency |
| Gemini failure | No contextual explanation | Show deterministic estimation + bullet-point tips |

#### Testing Requirements

- Indoor PM2.5 estimation across all home types and source combinations.
- Ventilation window calculation correctness.
- Questionnaire validation.

#### Acceptance Criteria

- [ ] Indoor questionnaire collects home configuration and pollution sources.
- [ ] Indoor AQI is estimated using the documented formula and labeled `ESTIMATED`.
- [ ] Ventilation window is derived from F2 forecast data.
- [ ] Indoor pollution source mitigation tips are actionable and evidence-based.
- [ ] Purifier recommendations are based on room size, not specific brands.
- [ ] Disclaimer states that indoor estimation is not a measured value.

---

### F7. Community Air Map

| Attribute | Detail |
|---|---|
| **Feature ID** | F7 |
| **Priority** | P2 — Post-MVP (Week 4–6) |
| **Personas Served** | P3 (neighborhood data for advocacy) |

#### User Problem

CPCB monitoring stations are sparse — Delhi has ~40 stations for a city of 20 million. Many neighborhoods are 5–10 km from the nearest station. Users like Sunita want hyper-local data and a way to report local pollution events.

#### User Journey

```
1. User opens "Community Map" (Leaflet.js with OpenStreetMap tiles)
2. Map shows:
   a. Official CPCB station markers (blue) with live AQI values
   b. Community reports (orange) — user-submitted observations
   c. Interpolated AQI heatmap layer (optional toggle)
3. User taps "Report" button to submit an observation:
   a. Category: Stubble burning smoke, Garbage burning, Construction dust,
      Vehicle exhaust, Industrial emission, Fireworks, Other
   b. Severity: Mild / Moderate / Severe
   c. Optional: Photo upload, text description
   d. Auto-tagged with GPS location and timestamp
4. Reports appear on the map for other users to see and validate
5. Users can upvote/confirm ("I see this too") or report as inaccurate
6. Reports expire after 6 hours unless re-confirmed
```

#### Required Data

| Data Point | Source | Usage |
|---|---|---|
| CPCB station locations + AQI | AQICN API / CPCB | Official data layer |
| Community reports | User submissions (PostgreSQL) | Crowdsourced observations |
| Map tiles | OpenStreetMap (via Leaflet.js) | Base map |

#### Backend Responsibilities

**API Endpoints:**

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/community/reports?bounds={bbox}` | Get reports within map bounds |
| `POST` | `/api/community/reports` | Submit a new report |
| `POST` | `/api/community/reports/{id}/confirm` | Confirm ("I see this too") |
| `POST` | `/api/community/reports/{id}/flag` | Flag as inaccurate |
| `GET` | `/api/community/stations?bounds={bbox}` | Get CPCB stations within bounds |

**Data Model:**

```sql
CREATE TABLE community_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id),
  category VARCHAR(30) NOT NULL,
  severity VARCHAR(10) NOT NULL CHECK (severity IN ('mild', 'moderate', 'severe')),
  description TEXT,
  photo_url TEXT,
  location GEOGRAPHY(POINT, 4326) NOT NULL,
  confirmations INTEGER DEFAULT 0,
  flags INTEGER DEFAULT 0,
  status VARCHAR(10) DEFAULT 'active' CHECK (status IN ('active', 'expired', 'flagged')),
  expires_at TIMESTAMPTZ NOT NULL DEFAULT NOW() + INTERVAL '6 hours',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_community_location ON community_reports USING GIST(location);
CREATE INDEX idx_community_status_expires ON community_reports(status, expires_at);
```

**Moderation:**
- Reports with `flags >= 3` are auto-hidden pending review.
- Reports expire after 6 hours unless re-confirmed (extends by 3 hours per confirmation, max 24 hours).
- Rate limiting: max 5 reports per user per hour.
- Photo uploads: max 5 MB, JPEG/PNG only, stripped of EXIF metadata for privacy.

#### Frontend Responsibilities

**Components:**

| Component | Purpose |
|---|---|
| `<CommunityMap />` | Leaflet.js map container |
| `<StationMarker />` | Blue marker for CPCB stations |
| `<ReportMarker />` | Orange marker for community reports |
| `<ReportForm />` | Bottom sheet form for submitting reports |
| `<ReportDetailPopup />` | Popup showing report details with confirm/flag buttons |
| `<HeatmapLayer />` | Optional interpolated AQI overlay |

#### GenAI Involvement

**None.** The community map is a data display and crowdsourcing feature. No GenAI is involved.

#### Failure Conditions

| Failure | User Impact | Mitigation |
|---|---|---|
| Map tiles fail to load | Blank map | Fallback tile server; show list view of reports |
| AQICN station data unavailable | No official markers | Show only community reports; note absence of official data |
| Photo upload fails | Cannot attach photo | Allow text-only submission; retry upload in background |

#### Testing Requirements

- Report CRUD operations and validation.
- Geospatial query correctness (bounds-based filtering).
- Moderation: auto-hide after 3 flags, expiration, re-confirmation extension.
- Rate limiting enforcement.

#### Acceptance Criteria

- [ ] Map renders with CPCB station markers showing live AQI.
- [ ] Users can submit community reports with category, severity, and optional photo.
- [ ] Reports appear on the map and expire after 6 hours.
- [ ] Other users can confirm or flag reports.
- [ ] Rate limiting prevents spam (max 5 reports/user/hour).
- [ ] Photo EXIF metadata is stripped before storage.

---

### F8. School/Workplace Alerts

| Attribute | Detail |
|---|---|
| **Feature ID** | F8 |
| **Priority** | P2 — Post-MVP (Week 4–6) |
| **Personas Served** | P4 (school administrator), P1 (parent receiving alerts) |

#### User Problem

School administrators need automated, policy-compliant alerts when AQI crosses CBSE/DoE thresholds. Currently, decisions are manual, inconsistent, and undocumented. Parents need timely notification of outdoor activity decisions.

#### User Journey

```
1. Admin registers their school/workplace in Vayura
2. Sets up alert rules:
   a. Threshold AQI levels (default: 200 for caution, 300 for cancel, 400 for emergency)
   b. Notification channels (in-app, email, WhatsApp Business API)
   c. Auto-generated parent communication templates
3. System monitors AQI at the school's location
4. When threshold is crossed:
   a. Admin receives alert with recommended action
   b. Admin confirms or modifies the action
   c. System sends notification to subscribed parents
   d. Decision is logged in an audit trail
5. Admin can view decision history for compliance reporting
```

#### Required Data

| Data Point | Source | Usage |
|---|---|---|
| AQI at school location | F1 (AQI Dashboard) | Threshold monitoring |
| AQI forecast | F2 (Forecast) | Proactive planning |
| Alert rules | Admin configuration (PostgreSQL) | Trigger conditions |
| Subscriber list | Parent registrations (PostgreSQL) | Notification targets |

#### Backend Responsibilities

**API Endpoints:**

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/alerts/locations` | Register a school/workplace |
| `PUT` | `/api/alerts/locations/{id}/rules` | Configure alert thresholds |
| `GET` | `/api/alerts/locations/{id}/history` | Audit trail of past alerts and decisions |
| `POST` | `/api/alerts/locations/{id}/decide` | Admin confirms/overrides alert decision |

**Express Microservice Responsibility:**
The alert monitoring loop runs on the Express.js microservice (not Next.js BFF) as a scheduled cron job:

```
Every 15 minutes:
  For each registered location:
    1. Fetch current AQI for location
    2. Compare against configured thresholds
    3. If threshold crossed (and not already alerted for this period):
       a. Create alert record
       b. Send push notification to admin
       c. Generate draft parent communication (Gemini template fill)
       d. Wait for admin confirmation or auto-send after 30 min
```

**Audit Trail:**

```sql
CREATE TABLE alert_decisions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  location_id UUID NOT NULL REFERENCES alert_locations(id),
  triggered_at TIMESTAMPTZ NOT NULL,
  aqi_at_trigger INTEGER NOT NULL,
  threshold_crossed VARCHAR(20) NOT NULL,
  recommended_action TEXT NOT NULL,
  actual_action TEXT,
  decided_by UUID REFERENCES users(id),
  decided_at TIMESTAMPTZ,
  notification_sent_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

#### GenAI Involvement (Partial)

Gemini generates the **draft parent communication** text from a template:
- Input: AQI value, threshold, school name, recommended action, weather context.
- Output: 2–3 sentence notification in English and Hindi.
- Admin reviews and can edit before sending.

Gemini MUST NOT decide the action — only the deterministic threshold engine triggers alerts.

#### Failure Conditions

| Failure | User Impact | Mitigation |
|---|---|---|
| AQI data unavailable | Cannot determine if threshold is crossed | Send "Data unavailable" alert to admin; recommend manual check |
| Notification delivery failure | Parents don't receive update | Retry with exponential backoff; fallback to in-app notification |
| Admin doesn't respond within 30 min | Decision delayed | Auto-send the system recommendation with note "Auto-approved" |

#### Acceptance Criteria

- [ ] Admin can register a location and configure AQI thresholds.
- [ ] Alerts trigger when AQI crosses configured thresholds.
- [ ] Admin receives notification and can confirm/override action.
- [ ] Parent communication is generated in English and Hindi.
- [ ] All decisions are logged in an audit trail.
- [ ] Auto-send after 30 minutes if admin doesn't respond.

---

### F9. Environmental Impact Calculator

| Attribute | Detail |
|---|---|
| **Feature ID** | F9 |
| **Priority** | P2 — Post-MVP (Week 4–6) |
| **Personas Served** | P3 (advocacy data), P1 (understanding causes) |

#### User Problem

Users see bad AQI but don't understand *why*. They hear about stubble burning, Diwali fireworks, and vehicle emissions but can't quantify the contribution of each source. Community organizers need data-backed talking points for advocacy.

#### User Journey

```
1. User navigates to "Why is the air bad today?"
2. Sees a contribution breakdown (estimated):
   a. Vehicle emissions: ~30%
   b. Industrial pollution: ~20%
   c. Stubble burning: ~25% (seasonal — Oct-Nov peak)
   d. Construction dust: ~10%
   e. Domestic sources: ~5%
   f. Natural (desert dust, weather): ~10%
3. For stubble burning season, sees:
   a. Active fire count from satellite data (NASA FIRMS)
   b. Wind direction bringing smoke toward user's city
   c. Estimated contribution to today's AQI
4. For Diwali period, sees:
   a. Comparison: AQI yesterday vs. Diwali night vs. day after
   b. Estimated fireworks contribution
5. Gemini provides contextual explanation of today's specific factors
```

#### Required Data

| Data Point | Source | Usage |
|---|---|---|
| AQI + pollutant data | F1 | Current conditions |
| Wind direction + speed | OpenWeatherMap / OpenMeteo | Transport analysis |
| Fire count data | NASA FIRMS API (requires verification of availability) | Stubble burning estimation |
| Historical AQI | Internal database | Comparative analysis |
| Source apportionment estimates | Published research literature (IIT Delhi, TERI, CSE) — hardcoded seasonal baselines | Contribution breakdown |

> [!WARNING]
> Source apportionment is based on **published research averages** and seasonal models, NOT real-time measurement. These are approximations and must be clearly labeled as `ESTIMATED` with citations to source studies.

#### Backend Responsibilities

**API Endpoints:**

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/impact/sources?lat={lat}&lon={lon}` | Estimated source contribution breakdown |
| `GET` | `/api/impact/stubble?lat={lat}&lon={lon}` | Stubble burning season data |
| `GET` | `/api/impact/event/{event_type}` | Event-specific impact (e.g., diwali, stubble_season) |

#### GenAI Involvement (Partial)

Gemini provides contextual narrative explaining today's factors. It MUST NOT fabricate contribution percentages — it explains the deterministic estimates in natural language.

#### Acceptance Criteria

- [ ] Source contribution breakdown is displayed with clear `ESTIMATED` labels.
- [ ] Citations to source studies are provided.
- [ ] Stubble burning season shows active fire count (when available).
- [ ] Diwali comparison shows before/during/after AQI.
- [ ] All percentages are clearly labeled as estimates, not measurements.

---

### F10. Historical AQI Trends

| Attribute | Detail |
|---|---|
| **Feature ID** | F10 |
| **Priority** | P2 — Post-MVP (Week 4–6) |
| **Personas Served** | P3 (advocacy), P1 (seasonal planning) |

#### User Problem

Users cannot see how air quality changes over time. They need trend data for advocacy, seasonal planning, and understanding whether air quality is getting better or worse year-over-year.

#### User Journey

```
1. User navigates to "Trends" section
2. Selects time range: 7 days / 30 days / 3 months / 1 year
3. Sees line chart (Recharts) showing daily average AQI over selected period
4. Can overlay multiple pollutants or compare with previous year
5. Summary statistics: Average AQI, days in each category, worst day, best day
6. Can share/download as an image for advocacy use
```

#### Required Data

| Data Point | Source | Storage |
|---|---|---|
| Historical AQI readings | Internal database (cached readings from F1 over time) | PostgreSQL |
| Backfill historical data | AQICN API historical endpoint or OpenWeatherMap historical (if available) | PostgreSQL |

#### Backend Responsibilities

**API Endpoints:**

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/aqi/history?lat={lat}&lon={lon}&from={date}&to={date}` | Historical daily AQI values |
| `GET` | `/api/aqi/history/stats?lat={lat}&lon={lon}&from={date}&to={date}` | Summary statistics |

**Express Microservice Responsibility:**
A scheduled job on the Express.js microservice stores daily average AQI readings in PostgreSQL:

```
Every day at 11:59 PM IST:
  For each active user location:
    1. Calculate daily average AQI from cached 15-min readings
    2. Store: date, location, avg_aqi, max_aqi, min_aqi, primary_pollutant, pollutant_averages
    3. Source label: OBSERVED (if ≥80% of readings were from stations) or ESTIMATED
```

#### GenAI Involvement

**None.** Trend visualization is entirely deterministic.

#### Acceptance Criteria

- [ ] Line chart displays historical AQI for selected time range using Recharts.
- [ ] Summary statistics (average, max, min, days per category) are correct.
- [ ] Previous year overlay is available for comparison.
- [ ] Chart is shareable as an image.
- [ ] Data is labeled OBSERVED or ESTIMATED appropriately.

---

### F11. Multi-city Comparison

| Attribute | Detail |
|---|---|
| **Feature ID** | F11 |
| **Priority** | P3 — Stretch |
| **Personas Served** | P2 (travel planning), P3 (comparative advocacy) |

#### User Problem

Users want to compare air quality across Indian cities — for travel decisions, relocations, or comparative advocacy ("Gurugram's air is worse than Delhi's this week").

#### User Journey

```
1. User navigates to "Compare Cities"
2. Selects 2–5 cities from a predefined list of Indian metros
3. Sees side-by-side comparison: current AQI, 48h forecast trend, weekly average
4. Cities are ranked by current AQI
```

#### Backend Responsibilities

**API Endpoints:**

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/aqi/compare?cities=delhi,mumbai,bangalore` | Current AQI comparison for selected cities |

Leverages the same AQI fetching infrastructure as F1, with city center coordinates predefined.

#### GenAI Involvement

**None.**

#### Acceptance Criteria

- [ ] User can compare 2–5 cities side-by-side.
- [ ] Each city shows current AQI, category, and primary pollutant.
- [ ] 48-hour forecast trend is shown per city.
- [ ] Cities are ranked by current AQI.

---

### F12. Commute Exposure Estimator

| Attribute | Detail |
|---|---|
| **Feature ID** | F12 |
| **Priority** | P3 — Stretch |
| **Personas Served** | P2 (commute health), P1 (school route safety) |

#### User Problem

Commuters are exposed to varying pollution levels along their route. A route through a congested market area has higher exposure than a highway with less idling traffic. Users want to understand their cumulative commute exposure and choose less polluted routes.

#### User Journey

```
1. User enters start and end points on the map
2. Selects commute mode: Walk, Cycle, Auto/Taxi, Car, Metro
3. System shows:
   a. Estimated route-averaged AQI
   b. Total exposure score (AQI × time × ventilation rate for mode)
   c. Comparison with alternative routes (if available)
   d. Time-shifted recommendation ("Leave 30 min later for 20% less exposure")
4. Gemini provides contextual explanation
```

#### Required Data

| Data Point | Source | Usage |
|---|---|---|
| AQI at multiple points along route | Interpolated from nearest stations | Route-averaged AQI |
| Route geometry | OpenStreetMap routing (via OSRM or similar) | Path definition |
| Travel time by mode | Routing API | Duration estimation |
| Forecast AQI | F2 | Time-shifted recommendations |

#### GenAI Involvement (Partial)

Gemini explains the exposure comparison and time-shift recommendation in natural language.

#### Acceptance Criteria

- [ ] User can enter start/end points and select commute mode.
- [ ] Route-averaged AQI is calculated from interpolated station data.
- [ ] Total exposure score accounts for ventilation rate by mode.
- [ ] Time-shifted recommendation suggests lower-exposure departure times.

---

### F13. Air Purifier ROI Calculator

| Attribute | Detail |
|---|---|
| **Feature ID** | F13 |
| **Priority** | P3 — Stretch |
| **Personas Served** | P1 (home protection decisions), P3 (community guidance) |

#### User Problem

Air purifiers are expensive (₹8,000–₹50,000+). Families, especially middle-income, struggle to justify the cost. Users want to understand: "Is it worth buying a purifier? Which type fits my budget and room size? How much will filters cost per year?"

#### User Journey

```
1. User navigates to "Purifier Calculator"
2. Enters:
   a. Room size (or selects 1BHK/2BHK/3BHK)
   b. Rooms to cover
   c. Budget range (₹5K–₹10K / ₹10K–₹20K / ₹20K–₹50K / ₹50K+)
   d. Hours of use per day (default: 10 — sleeping + evening hours)
3. System calculates:
   a. Required CADR (Clean Air Delivery Rate) for the room
   b. Estimated electricity cost per month
   c. Filter replacement cost per year
   d. Total annual cost of ownership
   e. Estimated indoor PM2.5 reduction with purifier (from F6 model)
4. Gemini provides contextual recommendation tied to user's local AQI severity
```

#### Deterministic Calculations

```
Required CADR (m³/hr) = Room Area (m²) × Room Height (m) × ACH

Where ACH (Air Changes per Hour):
  - Very Poor/Severe outdoor AQI: 5 ACH recommended
  - Poor outdoor AQI: 3 ACH recommended
  - Moderate outdoor AQI: 2 ACH recommended

Monthly electricity cost = Purifier wattage × hours_per_day × 30 × electricity_rate_per_kwh / 1000
  - Default electricity rate: ₹8/kWh (Delhi domestic tariff, verifiable)

Annual filter cost = Number of filters per year × filter cost
  - HEPA filter: typically 1-2 per year at ₹2,000–₹5,000 each
  - Activated carbon: typically 2 per year at ₹1,000–₹2,500 each

Total annual cost = Purchase price amortized over 5 years + annual electricity + annual filters
```

#### GenAI Involvement (Partial)

Gemini contextualizes the ROI based on the user's local AQI patterns:
- "Given that your area's AQI exceeds 200 for 120 days per year, a HEPA purifier would meaningfully reduce your family's PM2.5 exposure during those months."
- Gemini MUST NOT recommend specific brands or models.

#### Acceptance Criteria

- [ ] Calculator accepts room size, budget, and usage parameters.
- [ ] CADR calculation follows the documented formula.
- [ ] Cost breakdown includes electricity, filters, and amortized purchase price.
- [ ] No specific brand recommendations.
- [ ] All cost assumptions are transparent and documented.

---

## 5. Non-Functional Requirements

### 5.1 Performance

| Metric | Target | Measurement Method |
|---|---|---|
| Dashboard initial load (cold) | < 2.5 seconds (LCP) | Vercel Analytics, Lighthouse |
| Dashboard initial load (warm/cached) | < 1.5 seconds (LCP) | Vercel Analytics |
| API response time (AQI current) | < 500 ms (p95) | Sentry Performance |
| API response time (AQI forecast) | < 800 ms (p95) | Sentry Performance |
| API response time (Gemini advisory) | < 3 seconds (p95) | Sentry Performance |
| Time to Interactive (TTI) | < 3 seconds on 3G | Lighthouse with network throttling |
| Cumulative Layout Shift (CLS) | < 0.1 | Vercel Analytics |
| First Input Delay (FID) | < 100 ms | Vercel Analytics |
| Redis cache hit ratio (AQI current) | > 80% | Redis metrics |
| Upstream API error rate | < 2% (triggers fallback) | Sentry |

**Budget Constraints:**
- JavaScript bundle size: < 200 KB gzipped (initial load).
- Image assets: < 100 KB total on dashboard.
- No auto-playing videos or heavy animations.

### 5.2 Accessibility

| Requirement | Standard | Implementation |
|---|---|---|
| Color contrast | WCAG 2.1 AA (4.5:1 for text) | All AQI category colors tested against their text colors |
| Color-blind safety | Deuteranopia, Protanopia, Tritanopia | AQI categories use pattern/icon overlays in addition to color; never color-only distinction |
| Screen reader support | WCAG 2.1 AA | All AQI values have aria-labels: "Air Quality Index 285, Very Poor category" |
| Keyboard navigation | Full keyboard operability | All interactive elements are focusable and operable via keyboard |
| Touch targets | Minimum 44×44 px | All buttons and interactive elements |
| Motion preferences | `prefers-reduced-motion` | Reduce or disable animations when user prefers |
| Text scaling | Up to 200% without layout break | Use rem units, flexible layouts |
| Alt text | All images and icons | Descriptive alt text for all non-decorative visuals |

**AQI Color Accessibility:**

Each AQI category uses a secondary visual indicator beyond color:

| Category | Color | Secondary Indicator |
|---|---|---|
| Good | Green | ✓ checkmark icon |
| Satisfactory | Light green | 😊 smile icon |
| Moderate | Yellow | ⚠ triangle icon |
| Poor | Orange | 🔶 diamond icon |
| Very Poor | Red | ❌ cross icon |
| Severe | Purple | ☠ skull icon |

### 5.3 Internationalization (i18n)

| Requirement | Detail |
|---|---|
| Initial languages | English (en-IN), Hindi (hi-IN) |
| Architecture | RTL-ready (for future Urdu/Arabic support) |
| Framework | next-intl or similar i18n library with Next.js App Router |
| Number formatting | Indian number system (lakhs, crores) for large numbers |
| Date formatting | DD/MM/YYYY (Indian standard), 12-hour time with AM/PM |
| AQI category names | Translated per language |
| Gemini responses | Requested in user's preferred language via prompt |
| Static content | Translated via JSON locale files |
| Dynamic content (Gemini) | Language parameter in Gemini prompt |

### 5.4 Mobile Responsiveness

| Requirement | Detail |
|---|---|
| Design approach | Mobile-first (design for 360px width first, then scale up) |
| Breakpoints | `sm: 640px`, `md: 768px`, `lg: 1024px`, `xl: 1280px` (Tailwind defaults) |
| Target devices | Samsung Galaxy M14 (budget Android), Redmi Note 12, iPhone SE 3 |
| Navigation | Bottom tab bar on mobile, sidebar on desktop |
| Touch gestures | Swipe for forecast navigation, pull-to-refresh |
| Offline support | Service worker caches last-known dashboard state |
| Data usage | < 500 KB per session on mobile (excluding map tiles) |

### 5.5 Offline Behavior

| Scenario | Behavior |
|---|---|
| Complete network loss | Show last cached AQI with prominent "Offline — data from X minutes ago" banner |
| Slow network (3G) | Show cached data immediately, fetch fresh in background |
| API failures with network | Show cached data with staleness indicator + retry button |
| Extended offline (> 6 hours) | Show cached data with red warning: "Data may be significantly outdated. Connect to internet for current readings." |
| PWA support | Installable via Add to Home Screen; works as lightweight PWA |

### 5.6 Data Freshness Thresholds

| Data Type | Maximum Staleness | Refresh Interval | Cache TTL (Redis) |
|---|---|---|---|
| Current AQI | 30 minutes | 15 minutes | 15 minutes |
| AQI Forecast | 3 hours | 1 hour | 1 hour |
| Weather data | 1 hour | 30 minutes | 30 minutes |
| Health advisory | 1 hour (or on AQI category change) | 30 minutes | 30 minutes |
| Community reports | Real-time (new reports) | 5 minutes | 5 minutes |
| Historical data | 24 hours | Daily batch | 24 hours |
| Household profiles | N/A (user-modified) | On demand | No cache (direct DB) |

### 5.7 Security

| Requirement | Implementation |
|---|---|
| Authentication | NextAuth.js (Auth.js v5) with Google OAuth + email magic links |
| Session management | JWT with HttpOnly, Secure, SameSite=Strict cookies |
| API authorization | All `/api/household/*` and `/api/alerts/*` endpoints require valid session |
| Rate limiting | 100 requests/min per IP for public endpoints; 30 requests/min for Gemini endpoints |
| Input sanitization | All user inputs sanitized (XSS prevention) on both client and server |
| Health data encryption | Encrypted at rest in Supabase (PostgreSQL); encrypted in transit (TLS 1.2+) |
| EXIF stripping | Community report photos have EXIF metadata stripped before storage |
| API keys | Stored in environment variables; never exposed to client |
| CSP headers | Strict Content-Security-Policy headers on all pages |
| Dependency auditing | `npm audit` in CI/CD pipeline; Dependabot enabled |

### 5.8 Scalability

| Dimension | MVP Target | Architecture Decision |
|---|---|---|
| Concurrent users | 1,000 | Vercel serverless auto-scaling |
| Database connections | 20 (Supabase free tier) | Connection pooling via Supabase |
| Redis connections | 100 (Upstash free tier) | Upstash serverless Redis (auto-scaling) |
| API rate limits (upstream) | OpenWeatherMap: 1,000 calls/day (free) | Aggressive caching; coordinate rounding to reduce unique requests |
| Gemini API calls | Throttle to budget | Cache advisory responses per AQI range × profile hash |

---

## 6. Data Labeling Requirements

> [!IMPORTANT]
> Every data point displayed to the user MUST carry a provenance label. This is a core trust and transparency requirement.

### 6.1 Label Definitions

| Label | Definition | Visual Treatment | Example |
|---|---|---|---|
| `OBSERVED` | Direct measurement from a monitoring station (CPCB, DPCC, or equivalent) | Blue badge: "📡 Station Data" | AQI reading from ITO station |
| `FORECAST` | Model prediction for a future time | Purple badge: "🔮 Forecast" | 48-hour AQI forecast from OpenWeatherMap model |
| `ESTIMATED` | Calculated or interpolated from incomplete data, models, or heuristics | Amber badge: "📊 Estimated" | Indoor AQI estimation; AQI at a location between two stations |
| `AI_GENERATED` | Content produced by Gemini AI | Gray badge with sparkle: "✨ AI Generated" | Health advisory text; activity recommendation explanation |

### 6.2 Labeling Rules

1. **Never mix labeled and unlabeled data** in the same view without visual distinction.
2. **Never present `FORECAST` data without the label** — user must always know they are looking at a prediction, not a measurement.
3. **Never present `ESTIMATED` values with the same visual treatment as `OBSERVED`** — estimated data must look visually distinct (e.g., lighter color, dashed border).
4. **Never present `AI_GENERATED` content without the label and disclaimer** — every Gemini-generated text block must have both the badge and the disclaimer: "This is AI-generated guidance. It is not medical advice. Consult a healthcare professional for health concerns."
5. **Timestamps are mandatory** for `OBSERVED` and `FORECAST` data — user must see when the data was measured/generated.
6. **Source attribution** — `OBSERVED` data should name the source station or API (e.g., "ITO DPCC Station via AQICN" or "OpenWeatherMap").
7. **Data composition transparency** — if the displayed AQI combines data from multiple sources (e.g., PM2.5 from CPCB, O3 from OpenWeatherMap), each pollutant's source should be available on drill-down.

### 6.3 Frontend Implementation

```
Every data-displaying component must accept a `dataLabel` prop:

type DataLabel = {
  type: 'OBSERVED' | 'FORECAST' | 'ESTIMATED' | 'AI_GENERATED';
  source?: string;        // e.g., "CPCB ITO Station via AQICN"
  timestamp?: string;     // ISO 8601
  disclaimer?: string;    // Required for AI_GENERATED
  confidence?: 'HIGH' | 'MEDIUM' | 'LOW';  // For FORECAST
};
```

---

## 7. Ethical Constraints

### 7.1 Medical Claims

| ✅ Acceptable | ❌ NOT Acceptable |
|---|---|
| "AQI at this level may aggravate asthma symptoms" | "This AQI level will cause an asthma attack" |
| "Consider consulting your doctor about outdoor activity" | "You should take your inhaler now" |
| "Sensitive individuals should reduce outdoor exposure" | "You will get sick if you go outside" |
| "Studies suggest prolonged exposure to PM2.5 increases respiratory risks" | "PM2.5 at this level causes lung cancer" |

### 7.2 Health Protection Claims

The app MUST NOT claim or imply that following its recommendations guarantees health protection. Required disclaimer on all advisory screens:

> *"Vayura provides general air quality guidance based on publicly available data and AI analysis. This is not medical advice. Individual health impacts vary. Always consult a qualified healthcare professional for health decisions, especially for pre-existing conditions."*

### 7.3 Privacy Protection

| Data Type | Collection | Storage | Sharing |
|---|---|---|---|
| Name + age | Explicit user input | Encrypted in Supabase | Never shared with third parties |
| Health conditions | Explicit user input with consent | Encrypted in Supabase | Sent to Gemini in prompt (first name only, no surname) |
| Location | Geolocation API permission | Rounded coordinates cached (not exact) | Sent to weather APIs (rounded) |
| Community reports | User-submitted | PostgreSQL with user association | Public on community map (user identity hidden) |
| Usage analytics | Automatic | Vercel Analytics (anonymized) | Aggregated metrics only |

**Data deletion:** Users can delete their account and all associated data at any time. Deletion is irreversible and includes household profiles, alert configurations, and community reports.

### 7.4 AI Transparency

- Every Gemini-generated output is marked with the `AI_GENERATED` label.
- The app includes an "About AI in Vayura" page explaining:
  - What AI is used for (advisory explanations, activity recommendations).
  - What AI is NOT used for (AQI calculation, risk level determination, threshold triggers).
  - That AI can make mistakes and should not be the sole basis for health decisions.
  - That the AI model is Google Gemini 2.0 Flash.
- Gemini prompt templates are documented internally (not exposed to users, but available for audit).

### 7.5 Environmental Data Integrity

- **NEVER fabricate** AQI readings, pollutant concentrations, or station data.
- If data is unavailable, say so. Never fill gaps with made-up numbers.
- Estimated values MUST be explicitly labeled and the estimation method documented.
- Source apportionment percentages (F9) MUST cite the underlying research.

---

## 8. Success Metrics

### 8.1 Engagement Metrics

| Metric | MVP Target (Month 1) | Growth Target (Month 3) | Measurement |
|---|---|---|---|
| DAU (Daily Active Users) | 500 | 5,000 | Vercel Analytics |
| MAU (Monthly Active Users) | 2,000 | 15,000 | Vercel Analytics |
| DAU/MAU ratio (stickiness) | > 25% | > 35% | Calculated |
| Average session duration | > 90 seconds | > 2 minutes | Vercel Analytics |
| Dashboard views per user per day | > 1.5 | > 2.0 | Custom analytics events |
| Advisory reads per session | > 0.5 | > 1.0 | Custom analytics events |
| Household profiles created | > 30% of registered users | > 50% | Database query |

### 8.2 Outcome Metrics

| Metric | Target | Measurement Method |
|---|---|---|
| User decision confidence | > 70% report "more confident in outdoor decisions" | In-app survey (monthly) |
| Recommendation helpfulness | > 4.0/5.0 average rating | Thumbs up/down on advisory + periodic survey |
| Alert accuracy (forecast vs. actual) | > 75% of forecasts within 1 NAQI category of actual | Automated comparison: forecast AQI category vs. actual AQI category at the forecast time |
| Perceived actionability | > 60% say "recommendations are actionable" | In-app survey |

### 8.3 Technical Health Metrics

| Metric | Target | Measurement |
|---|---|---|
| Uptime | > 99.5% | Vercel + Sentry |
| Error rate (5xx responses) | < 1% | Sentry |
| Gemini fallback rate | < 10% (Layer 1 fallback should be rare) | Custom counter |
| Cache hit ratio | > 80% for AQI endpoints | Redis metrics |
| Lighthouse Performance score | > 85 (mobile) | CI/CD Lighthouse audit |
| Lighthouse Accessibility score | > 90 | CI/CD Lighthouse audit |

### 8.4 Growth Metrics

| Metric | Target | Timeframe |
|---|---|---|
| Organic installs (via "Add to Home Screen") | 500 | Month 1 |
| Referral rate (share advisory / share chart) | 10% of DAU shares weekly | Month 2 |
| Community reports submitted | 100 per week (Delhi NCR) | Month 2 (post-F7 launch) |
| School/workplace registrations | 20 | Month 3 (post-F8 launch) |
| City expansion | Support 10 Indian cities | Month 3 |

---

## 9. Appendix

### 9.1 Indian NAQI Calculation

The Indian National Air Quality Index (NAQI) follows the CPCB standard. The overall AQI is the **maximum of all individual pollutant sub-indices**.

**Sub-index interpolation formula:**

```
I_p = ((I_HI - I_LO) / (BP_HI - BP_LO)) * (C_p - BP_LO) + I_LO
```

**CPCB Breakpoint Table:**

| AQI Category | AQI Range (I_LO – I_HI) | PM2.5 (µg/m³, 24hr avg) | PM10 (µg/m³, 24hr avg) | SO2 (µg/m³, 24hr avg) | NO2 (µg/m³, 24hr avg) | CO (mg/m³, 8hr avg) | O3 (µg/m³, 8hr avg) |
|---|---|---|---|---|---|---|---|
| Good | 0–50 | 0–30 | 0–50 | 0–40 | 0–40 | 0–1.0 | 0–50 |
| Satisfactory | 51–100 | 31–60 | 51–100 | 41–80 | 41–80 | 1.1–2.0 | 51–100 |
| Moderate | 101–200 | 61–90 | 101–250 | 81–380 | 81–180 | 2.1–10 | 101–168 |
| Poor | 201–300 | 91–120 | 251–350 | 381–800 | 181–280 | 10.1–17 | 169–208 |
| Very Poor | 301–400 | 121–250 | 351–430 | 801–1600 | 281–400 | 17.1–34 | 209–748 |
| Severe | 401–500 | 250+ | 430+ | 1600+ | 400+ | 34+ | 748+ |

> [!NOTE]
> When a pollutant concentration exceeds the highest breakpoint, the sub-index is capped at 500. The pollutant is flagged for review. When a concentration falls exactly on a breakpoint boundary, it belongs to the lower range (i.e., inclusive lower, exclusive upper, except for the highest range).

**Averaging Periods:**
- PM2.5: 24-hour running average
- PM10: 24-hour running average
- SO2: 24-hour average
- NO2: 24-hour average
- CO: 8-hour maximum running average
- O3: 8-hour maximum running average

**Minimum Data Requirements:**
- At least 3 of 6 pollutants must have valid data to compute overall AQI.
- If fewer than 3 pollutants are available, the AQI is marked `ESTIMATED` and computed from available pollutants with a prominent disclaimer.

### 9.2 US EPA AQI Breakpoint Table (Secondary)

When users toggle to US EPA AQI, the system uses the EPA breakpoint table. This is provided as a secondary comparison — the Indian NAQI remains the primary display.

| AQI Category | AQI Range | PM2.5 (µg/m³, 24hr) | PM10 (µg/m³, 24hr) |
|---|---|---|---|
| Good | 0–50 | 0.0–9.0 | 0–54 |
| Moderate | 51–100 | 9.1–35.4 | 55–154 |
| Unhealthy for Sensitive Groups | 101–150 | 35.5–55.4 | 155–254 |
| Unhealthy | 151–200 | 55.5–125.4 | 255–354 |
| Very Unhealthy | 201–300 | 125.5–225.4 | 355–424 |
| Hazardous | 301–500 | 225.5–500.4 | 425–604 |

> [!NOTE]
> The EPA breakpoints are significantly more stringent than CPCB. An AQI of 100 on the NAQI scale (PM2.5 = 60 µg/m³) would be "Unhealthy for Sensitive Groups" (~140) on the EPA scale. This difference MUST be communicated to users when they toggle between standards.

### 9.3 Supported Indian Cities (MVP + Expansion)

**MVP (Week 1–3):** Delhi NCR (Delhi, Gurugram, Noida, Faridabad, Ghaziabad)

**Phase 2 (Week 4–6):** Mumbai, Bangalore, Kolkata, Chennai, Hyderabad

**Phase 3 (Stretch):** Lucknow, Patna, Chandigarh, Jaipur, Ahmedabad, Pune, Kanpur, Varanasi, Agra, Bhopal

### 9.4 Glossary

| Term | Definition |
|---|---|
| AQI | Air Quality Index — a standardized scale for reporting air quality |
| NAQI | National Air Quality Index — India's AQI standard defined by CPCB |
| CPCB | Central Pollution Control Board — India's national environmental regulatory body |
| DPCC | Delhi Pollution Control Committee — Delhi-specific monitoring body |
| PM2.5 | Particulate Matter ≤ 2.5 micrometers — fine particles that penetrate deep into lungs |
| PM10 | Particulate Matter ≤ 10 micrometers — coarser particles that cause respiratory irritation |
| SO2 | Sulfur Dioxide — industrial and vehicular emission pollutant |
| NO2 | Nitrogen Dioxide — primarily from vehicular emissions |
| CO | Carbon Monoxide — from incomplete combustion |
| O3 | Ozone (ground-level) — secondary pollutant formed by sunlight + NOx + VOCs |
| CADR | Clean Air Delivery Rate — measure of air purifier effectiveness (m³/hr) |
| ACH | Air Changes per Hour — rate of air volume replacement in a room |
| HEPA | High-Efficiency Particulate Air — filter standard capturing 99.97% of 0.3µm particles |
| Sub-index | AQI value calculated for a single pollutant |
| Primary Pollutant | The pollutant with the highest sub-index (driving the overall AQI) |
| Breakpoint | Concentration threshold defining AQI category boundaries |
| Infiltration Factor | Ratio of indoor-to-outdoor pollutant concentration with windows closed |
| Stubble Burning | Agricultural practice of burning crop residue, major seasonal pollution source |
| Temperature Inversion | Meteorological condition trapping pollutants near ground level |

---

*This document is a living specification. Updates are tracked via version history in the repository. All stakeholders should be notified of material changes to feature specifications or non-functional requirements.*
