# VAYURA — Product Strategy

> **Everyday Air Intelligence for India's Most Polluted Cities**
>
> Version 1.0 · Last Updated: November 2026

---

## Table of Contents

1. [Executive Summary](#1-executive-summary)
2. [Market Analysis](#2-market-analysis)
3. [Competitive Analysis](#3-competitive-analysis)
4. [Differentiation Strategy](#4-differentiation-strategy)
5. [Go-to-Market Strategy](#5-go-to-market-strategy)
6. [Growth Strategy](#6-growth-strategy)
7. [Monetization Strategy](#7-monetization-strategy)
8. [Risk Analysis](#8-risk-analysis)
9. [Success Criteria](#9-success-criteria)

---

## 1. Executive Summary

VAYURA is an India-first, globally extensible environmental intelligence platform that helps families make better everyday decisions during severe winter smog and urban air pollution. The platform combines real-time environmental data from authoritative Indian sources (CPCB, SAFAR) with GenAI-powered personalized recommendations to deliver household-level protection guidance.

**The core thesis:** Existing air quality apps show numbers. VAYURA tells you *what to do about them* — for your family, in your neighbourhood, right now.

India's air pollution crisis is not a niche problem. Over **480 million people** are routinely exposed to hazardous AQI levels during winter months (October–February), with Delhi NCR alone experiencing sustained AQI readings above 400 — a level classified as "Severe+" by CPCB standards. Despite this, no existing product correctly implements CPCB's National AQI methodology, provides household-specific guidance, or empowers communities to track local action.

VAYURA addresses this gap with a technically rigorous, user-empathetic platform built on:

- **Deterministic AQI calculations** using the official CPCB breakpoint table (never GenAI-generated)
- **Gemini 2.0 Flash–powered** personalized health advisories and activity planning
- **Household profiling** that accounts for children, elderly, respiratory conditions, and home ventilation
- **Community-level** environmental intelligence and collective action tracking

The MVP targets Delhi NCR (30M+ population) with a pre-winter launch (September–October) to capture peak awareness and need.

---

## 2. Market Analysis

### 2.1 Size of the Problem

India's air pollution crisis is one of the largest public health emergencies in the world:

| Metric | Value | Source |
|--------|-------|--------|
| People exposed to hazardous AQI (India, winter) | **480M+** | State of Global Air 2024 |
| Days per year Delhi exceeds WHO safe limits | **300+** | CPCB Annual Reports |
| Premature deaths attributed to air pollution (India, annual) | **2.1M** | Lancet Planetary Health 2023 |
| Economic cost of air pollution (India, annual) | **$36B+** (~1% GDP) | World Bank estimates |
| Peak AQI readings in Delhi NCR (Nov–Dec) | **400–999** (Severe+) | CPCB real-time data |
| Percentage of Indian cities exceeding NAAQS | **>90%** | CPCB monitoring network |
| Children under 5 affected by respiratory illness due to pollution | **100M+** | UNICEF South Asia |

**Seasonal severity pattern (Delhi NCR):**

```
Month     Avg AQI   CPCB Category        User Urgency
─────────────────────────────────────────────────────
January   280-350   Very Poor / Severe   ██████████ HIGH
February  200-280   Poor / Very Poor     ████████░░ MODERATE-HIGH
March     150-200   Moderate / Poor      ██████░░░░ MODERATE
Apr-Sep    80-150   Satisfactory / Mod   ████░░░░░░ LOW-MODERATE
October   200-350   Poor / Very Poor     ████████░░ RISING (Diwali spike)
November  350-500+  Severe / Severe+     ██████████ CRITICAL
December  300-450   Severe               ██████████ CRITICAL
```

The crisis is not just a Delhi problem. India's most polluted cities span the entire Indo-Gangetic Plain and beyond:

| Rank | City | State | Winter Avg AQI | Population (M) |
|------|------|-------|----------------|-----------------|
| 1 | Delhi NCR | Delhi/Haryana/UP | 350-500 | 30+ |
| 2 | Ghaziabad | Uttar Pradesh | 320-450 | 2.4 |
| 3 | Noida / Greater Noida | Uttar Pradesh | 310-440 | 1.5 |
| 4 | Lucknow | Uttar Pradesh | 280-400 | 3.7 |
| 5 | Patna | Bihar | 280-380 | 2.5 |
| 6 | Muzaffarpur | Bihar | 270-370 | 0.5 |
| 7 | Kanpur | Uttar Pradesh | 260-360 | 3.1 |
| 8 | Varanasi | Uttar Pradesh | 250-350 | 1.8 |
| 9 | Kolkata | West Bengal | 220-300 | 15+ |
| 10 | Mumbai | Maharashtra | 180-280 | 21+ |

**Total addressable population across top 10 cities: ~80 million+**

### 2.2 User Demand Signals

Evidence of unmet demand is strong:

- **Google Trends:** "Delhi AQI" search volume spikes 15–20x every November, with "AQI today" becoming a top-10 trending query
- **Social media:** Twitter/X sees 500K+ daily mentions of AQI, pollution, and smog during peak season
- **WhatsApp virality:** AQI screenshots are among the most shared content in Delhi parent groups (anecdotally, every school WhatsApp group shares AQI data daily during winter)
- **App downloads:** IQAir and similar apps see 300–400% download spikes in October–November in India
- **Government action:** CPCB's SAMEER app has 1M+ downloads but a 2.8-star rating — users want the data but are frustrated by the experience
- **Media coverage:** Every major Indian news outlet runs daily AQI stories during winter, creating a sustained awareness cycle

### 2.3 Existing Solutions Landscape

#### IQAir (AirVisual)

| Aspect | Assessment |
|--------|-----------|
| **Strengths** | Global coverage, hardware+software ecosystem, strong brand, real-time data from own sensors + government stations |
| **Weaknesses** | Uses US EPA AQI methodology (not CPCB), no household-level personalization, premium features paywalled, no India-specific guidance, no community features, generic health advice |
| **India relevance** | Moderate — treats India as one of many markets, doesn't understand CPCB methodology or Indian household contexts |

#### AQICN / WAQI

| Aspect | Assessment |
|--------|-----------|
| **Strengths** | Excellent global station coverage, transparent methodology, open API, community-contributed stations |
| **Weaknesses** | Primarily a data dashboard — no actionable guidance, no personalization, dated UI, no mobile-first experience, no household features |
| **India relevance** | Good data layer but no India-specific user experience or recommendations |

#### SAFAR (India MoES)

| Aspect | Assessment |
|--------|-----------|
| **Strengths** | Official Indian government system, uses correct Indian AQI, covers major metros, provides forecast capability |
| **Weaknesses** | Extremely poor UX, slow website, limited to 8 cities, no personalization, no mobile app, data frequently delayed, no actionable guidance beyond generic categories |
| **India relevance** | High authority but terrible user experience — the gap VAYURA can fill |

#### Plume Labs (now acquired by AccuWeather)

| Aspect | Assessment |
|--------|-----------|
| **Strengths** | Good UX, activity-based recommendations, street-level pollution mapping (in select cities) |
| **Weaknesses** | Limited India coverage, acquired by AccuWeather (uncertain future), no CPCB AQI, no household profiling, no community features |
| **India relevance** | Low — not focused on Indian market, no CPCB methodology |

#### BreezoMeter (now part of Google)

| Aspect | Assessment |
|--------|-----------|
| **Strengths** | High-resolution proprietary pollution model, real-time street-level data, B2B API focus |
| **Weaknesses** | Primarily B2B (not consumer-facing), expensive API, opaque methodology, no household features, no community features, no India-specific implementation |
| **India relevance** | Low for consumers — primarily serves enterprise customers |

#### CPCB SAMEER App

| Aspect | Assessment |
|--------|-----------|
| **Strengths** | Official CPCB data, correct Indian AQI, free |
| **Weaknesses** | 2.8-star rating, frequent crashes, delayed data, terrible UX, no personalization, no forecasting, no actionable guidance |
| **India relevance** | High authority, terrible execution — the clearest validation of market need |

### 2.4 Gap Analysis

No existing solution addresses the full user need:

| Need | IQAir | AQICN | SAFAR | Plume | Breezo | SAMEER | **VAYURA** |
|------|-------|-------|-------|-------|--------|--------|-----------|
| Correct CPCB AQI calculation | ❌ | ❌ | ✅ | ❌ | ❌ | ✅ | **✅** |
| Real-time + forecast | ✅ | ✅ | ⚠️ | ✅ | ✅ | ⚠️ | **✅** |
| Personalized health advice | ⚠️ | ❌ | ❌ | ⚠️ | ❌ | ❌ | **✅** |
| Household-level profiling | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | **✅** |
| Indoor air guidance | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | **✅** |
| Community action features | ❌ | ⚠️ | ❌ | ❌ | ❌ | ❌ | **✅** |
| GenAI-powered intelligence | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | **✅** |
| Activity-aware scheduling | ❌ | ❌ | ❌ | ⚠️ | ❌ | ❌ | **✅** |
| India-first UX | ❌ | ❌ | ⚠️ | ❌ | ❌ | ⚠️ | **✅** |
| Transparent methodology | ⚠️ | ✅ | ❌ | ❌ | ❌ | ⚠️ | **✅** |
| PWA / no app-store friction | ❌ | ✅ | ❌ | ❌ | ❌ | ❌ | **✅** |

**Key: ✅ = Full support, ⚠️ = Partial/limited, ❌ = Not available**

**The critical gap:** No product combines correct Indian AQI methodology with personalized, household-level, GenAI-powered guidance. This is VAYURA's core opportunity.

### 2.5 Target Market

**Primary (MVP):** Delhi NCR metropolitan region
- Population: 30M+
- Characteristics: Highest awareness, worst AQI, most media coverage, highest smartphone penetration, largest concentration of target personas (P1–P4)
- Languages: English + Hindi (MVP: English only, Hindi in Phase 2)
- Digital profile: High WhatsApp penetration, active social media users, comfort with PWAs

**Secondary (Phase 2):** Top 10 most polluted Indian cities
- Combined population: 80M+
- Shared characteristics: Indo-Gangetic Plain geography, similar seasonal AQI patterns, CPCB monitoring infrastructure

**Tertiary (Phase 3–4):** Pan-India metros + South Asian cities (Lahore, Dhaka, Kathmandu)
- Shared AQI crisis, similar cultural contexts, CPCB-compatible methodology

---

## 3. Competitive Analysis

### 3.1 Detailed Feature Comparison

| Feature Category | VAYURA | IQAir | AQICN | SAFAR | Plume Labs |
|-----------------|--------|-------|-------|-------|------------|
| **AQI Methodology** | | | | | |
| Uses CPCB National AQI | ✅ Primary | ❌ US EPA only | ❌ US EPA default | ✅ | ❌ |
| Sub-index per pollutant | ✅ CPCB breakpoints | ✅ EPA breakpoints | ✅ EPA breakpoints | ⚠️ Limited display | ❌ |
| AQI = max(sub-indices) | ✅ Deterministic | ✅ | ✅ | ✅ | ❌ Proprietary |
| Dual AQI display (CPCB + EPA) | ✅ | ❌ EPA only | ⚠️ Manual toggle | ❌ CPCB only | ❌ |
| Transparent calculation | ✅ Shown to user | ⚠️ | ✅ | ❌ | ❌ |
| **Personalization** | | | | | |
| GenAI health advisory | ✅ Gemini 2.0 Flash | ❌ | ❌ | ❌ | ❌ |
| Household member profiles | ✅ Age, conditions | ❌ | ❌ | ❌ | ❌ |
| Vulnerability-aware advice | ✅ Per member | ⚠️ Generic groups | ❌ | ⚠️ Generic | ❌ |
| Activity-based planning | ✅ Time-slot optimized | ❌ | ❌ | ❌ | ⚠️ Run planner |
| **Data & Coverage** | | | | | |
| CPCB station data | ✅ Via AQICN/CPCB | ✅ | ✅ | ✅ Direct | ❌ |
| Multi-source fallback | ✅ 4-source chain | ⚠️ Own + govt | ⚠️ Govt only | ⚠️ Own model | ⚠️ |
| Forecast capability | ✅ 72-hour | ✅ 72-hour | ⚠️ 48-hour | ✅ 48-hour | ✅ |
| **Indoor Air** | | | | | |
| Indoor AQI estimation | ✅ Model-based | ❌ (needs sensor) | ❌ | ❌ | ❌ |
| Ventilation guidance | ✅ Open/close windows | ❌ | ❌ | ❌ | ❌ |
| Purifier recommendations | ✅ Room-size based | ⚠️ Sells own | ❌ | ❌ | ❌ |
| **Community** | | | | | |
| Neighbourhood reporting | ✅ | ❌ | ⚠️ | ❌ | ❌ |
| Community action tracking | ✅ | ❌ | ❌ | ❌ | ❌ |
| Shareable AQI cards | ✅ | ⚠️ | ❌ | ❌ | ⚠️ |
| **Technical** | | | | | |
| PWA (no app store) | ✅ | ❌ Native app | ✅ Web | ❌ Website | ❌ Native app |
| Offline capability | ✅ Service Worker | ⚠️ | ❌ | ❌ | ⚠️ |
| WhatsApp sharing | ✅ Optimized | ❌ | ❌ | ❌ | ❌ |
| **Pricing** | | | | | |
| Free tier | ✅ Full MVP | ⚠️ Limited | ✅ | ✅ | ⚠️ Limited |
| India-first focus | ✅ | ❌ Global | ❌ Global | ⚠️ 8 cities | ❌ Global |

### 3.2 Positioning Matrix

```
                    HIGH PERSONALIZATION
                          │
                          │  ★ VAYURA
                          │  (GenAI + household + community)
                          │
                          │
       Plume Labs ·       │
       (activity-based)   │
                          │
 GENERIC DATA ───────────────────────────── ACTIONABLE INTELLIGENCE
                          │
       AQICN ·            │        · IQAir
       (raw data)         │        (data + basic advice)
                          │
       SAMEER ·           │
       (govt data, bad UX)│
                          │
                   LOW PERSONALIZATION
```

### 3.3 Competitive Moat Assessment

| Moat Type | Strength | Description |
|-----------|----------|-------------|
| **Methodology correctness** | Strong | Only independent app with verified CPCB AQI — competitors use US EPA, which under-reports severity for Indian conditions |
| **GenAI integration** | Strong | Gemini 2.0 Flash–powered personalization is non-trivial to replicate; contextual advisory requires careful prompt engineering and guardrails |
| **Household profiling** | Strong | No competitor has built this; it creates user lock-in through personalization data |
| **Community features** | Moderate | First-mover advantage but replicable; network effects strengthen over time |
| **India-first design** | Moderate | Cultural context (festivals, crop burning, school schedules) built into the product DNA |
| **Data transparency** | Moderate | Open methodology builds trust; competitors use opaque proprietary models |

---

## 4. Differentiation Strategy

### 4.1 Differentiator #1: Real Environmental Observations and Forecasts

**What it means technically:**
VAYURA aggregates data from four ranked sources — OpenWeatherMap API (primary weather + AQI), AQICN/WAQI API (real-time AQI from CPCB stations), OpenMeteo API (free fallback for weather forecasts), and the Indian CPCB Open Data Portal (ground-truth station data). The Express.js microservice implements a priority-based fallback chain: if the primary source is unavailable or stale (>30 minutes old), the system automatically queries the next source. Data freshness is tracked per-station with staleness thresholds.

**Why competitors don't do it:**
Most competitors rely on a single data source or their own proprietary model. IQAir uses its own sensor network + select government feeds. AQICN aggregates but doesn't provide fallback or freshness guarantees. SAFAR uses only its own stations (limited to 8 cities). None implement a multi-source cascade with freshness validation and transparent source attribution.

**How it benefits users:**
Users always see the most recent, most reliable data available. During peak pollution events (when API servers are overloaded), VAYURA's fallback chain ensures continuity. Source attribution ("Data from: CPCB Anand Vihar, 5 min ago") builds trust.

**How it's implemented:**
- Express.js microservice runs scheduled data fetching (cron every 15 minutes for all monitored stations)
- Results cached in Redis (Upstash) with TTL matching source update frequency
- Next.js BFF Route Handlers serve cached data to frontend, triggering re-fetch on cache miss
- Each data point carries metadata: `{ source, stationId, timestamp, staleness, confidence }`
- Frontend displays source attribution and data age to the user

### 4.2 Differentiator #2: Correct Indian CPCB AQI Methodology

**What it means technically:**
VAYURA implements the National Air Quality Index as defined by CPCB (Central Pollution Control Board), which differs significantly from the US EPA AQI used by most global apps:

| Pollutant | CPCB Breakpoints (24hr avg) | US EPA Breakpoints |
|-----------|----------------------------|-------------------|
| PM2.5 | 0–30: Good, 31–60: Satisfactory, 61–90: Moderate, 91–120: Poor, 121–250: Very Poor, 250+: Severe | 0–12: Good, 12.1–35.4: Moderate, etc. |
| PM10 | 0–50: Good, 51–100: Satisfactory, 101–250: Moderate, 251–350: Poor, 351–430: Very Poor, 430+: Severe | Different breakpoints |

The CPCB standard uses **6 categories** (Good, Satisfactory, Moderate, Poor, Very Poor, Severe) compared to EPA's 6 categories with different thresholds and naming. For Delhi's typical winter PM2.5 of 250 µg/m³, CPCB rates this as "Very Poor" (sub-index ~300) while EPA methodology would calculate a different value — the difference matters for health guidance.

Sub-index calculation formula (per CPCB Technical Note):

```
I_p = ((I_HI - I_LO) / (BP_HI - BP_LO)) * (C_p - BP_LO) + I_LO

Where:
  I_p     = Sub-index for pollutant p
  C_p     = Concentration of pollutant p (truncated)
  BP_HI   = Breakpoint concentration ≥ C_p
  BP_LO   = Breakpoint concentration ≤ C_p
  I_HI    = AQI value corresponding to BP_HI
  I_LO    = AQI value corresponding to BP_LO

Overall AQI = max(I_PM25, I_PM10, I_SO2, I_NO2, I_CO, I_O3, I_NH3, I_Pb)
```

**Why competitors don't do it:**
Global apps default to US EPA because it's the most widely documented standard. Implementing CPCB requires understanding India-specific breakpoint tables (8 pollutants including NH₃ and Pb, which EPA doesn't include), the 6-category system, and the averaging periods specified by CPCB.

**How it benefits users:**
Users see AQI numbers that match what CPCB reports, what Indian news channels display, and what government advisories reference. This eliminates the confusion of seeing "150" on IQAir when CPCB says "300" for the same air. It also enables correct health guidance because CPCB categories are calibrated for Indian exposure standards.

**How it's implemented:**
- Deterministic TypeScript function in both the Express.js microservice and Next.js BFF
- CPCB breakpoint table stored as a static constant (not fetched from API)
- Unit tests validate against known CPCB reference calculations
- AQI values are **NEVER** generated by Gemini — always calculated deterministically
- Optional secondary display: "EPA equivalent: X" for users familiar with US AQI

### 4.3 Differentiator #3: Gemini-Powered Personalized Recommendations

**What it means technically:**
Google Gemini 2.0 Flash (via `@google/genai` SDK, server-side only) generates natural-language health advisories, activity recommendations, and protection guidance personalized to the user's household profile, current AQI, forecast trajectory, and local context. The key architectural principle: **Gemini interprets and advises; it never calculates.**

The system uses a structured prompt pattern:

```
SYSTEM: You are VAYURA's health advisory AI. You receive deterministic
environmental data and household profiles. Your role is to generate
personalized, actionable advice.

RULES:
- NEVER generate or modify AQI numbers — use only the values provided
- NEVER provide medical diagnoses — always recommend consulting a doctor
- Reference the user's specific household members by vulnerability category
- Provide time-specific advice (morning routine, school commute, evening walk)
- Include Indian cultural context (festival timing, school schedules, etc.)

CONTEXT:
- Current AQI: {deterministic_aqi}
- Category: {cpcb_category}
- Dominant Pollutant: {pollutant}
- 24-hour forecast: {forecast_array}
- Household: {profile}
- Local events: {context}
```

**Why competitors don't do it:**
No competitor integrates LLM-powered personalization into air quality guidance. IQAir shows generic category-based advice ("Unhealthy: reduce outdoor activity"). SAFAR provides one-size-fits-all health notes. The challenge is not just calling an LLM — it's building the guardrails to ensure the AI never generates false health data while still being meaningfully personalized.

**How it benefits users:**
Instead of "AQI is 350, Very Poor," users see: "With AQI at 350, it's best to keep Aarav (age 4, asthma) indoors this morning. The forecast shows AQI may drop to 280 by 3 PM — consider a brief park visit then with an N95 mask. Run your purifier on high in the bedroom tonight."

**How it's implemented:**
- Server-side only: Gemini API calls happen exclusively in Next.js Route Handlers and Express.js microservice — never in the browser
- Structured output: Gemini returns JSON with typed fields (`{ summary, urgencyLevel, memberSpecific[], timeWindows[], protectionActions[] }`)
- Caching: Identical context hashes return cached responses (Redis, 30-minute TTL) to minimize API calls
- Fallback: If Gemini is unavailable, deterministic rule-based advisories activate (pre-written for each AQI category × vulnerability group)
- Rate limiting: Per-user advisory generation capped at 10/hour to manage Gemini API costs

### 4.4 Differentiator #4: Household-Specific Protection Planning

**What it means technically:**
Users create a household profile with members categorized by vulnerability:

| Vulnerability Category | Factors | Advisory Impact |
|----------------------|---------|-----------------|
| **High** | Children <5, adults >65, diagnosed asthma/COPD/cardiovascular conditions, pregnant women | Strictest outdoor limits, purifier priority, medical alert thresholds |
| **Moderate** | Children 5–12, adults >50, seasonal allergies, smokers | Reduced outdoor exposure, mask recommendations |
| **Standard** | Healthy adults 18–50 | Activity modification at higher AQI thresholds |
| **Active** | Athletes, outdoor workers | Activity rescheduling, performance impact warnings |

The household profile is stored in PostgreSQL (Supabase) and used as context for every advisory, forecast interpretation, and activity planning recommendation.

**Why competitors don't do it:**
Building household profiling requires: (a) a user account system, (b) sensitive health data handling, (c) per-member advisory logic, and (d) a personalization engine. Most air quality apps are anonymous data dashboards — adding accounts and profiles is a fundamentally different product architecture.

**How it benefits users:**
A family with a 3-year-old with asthma and a 70-year-old grandparent gets dramatically different advice than a household of healthy 30-year-olds — even at the same AQI. The 3-year-old might need to skip outdoor play at AQI 150 (Moderate), while healthy adults can exercise outdoors with precautions up to AQI 200.

**How it's implemented:**
- Household and member data stored in PostgreSQL (Supabase) with row-level security per user via NextAuth.js session
- Member vulnerability scoring: deterministic algorithm based on age + conditions + activity level
- Advisory generation: household profile injected into Gemini context for every advisory request
- Privacy: health data encrypted at rest, never sent to third parties, users can delete at any time
- Onboarding: progressive profiling — basic location first, household details added gradually

### 4.5 Differentiator #5: Intelligent Indoor Air Guidance

**What it means technically:**
VAYURA estimates indoor air quality based on outdoor AQI, building characteristics (reported by user), and ventilation state. The model uses established infiltration factors from peer-reviewed research:

```
Indoor_PM25 ≈ Outdoor_PM25 × Infiltration_Factor × (1 - Purifier_Efficiency)

Infiltration factors (from published EPA/WHO research):
- Windows open, no AC:        0.7 – 1.0
- Windows closed, no AC:      0.3 – 0.7
- Windows closed, AC on:      0.2 – 0.4
- Sealed building, AC + HEPA: 0.05 – 0.15
```

The system provides ventilation window recommendations: "Open windows when outdoor AQI drops below 100 (forecast: 2 PM – 4 PM today)" and purifier sizing guidance based on room dimensions and current indoor estimation.

**Why competitors don't do it:**
Most apps focus exclusively on outdoor air quality. IQAir sells hardware sensors for indoor monitoring — their business model incentivizes sensor sales, not estimation. No app provides actionable ventilation timing guidance because it requires combining outdoor AQI forecasts with indoor air models.

**How it benefits users:**
Users learn *when* to ventilate their homes (the cheapest and most effective indoor air quality intervention) without buying any hardware. Families making purchasing decisions about purifiers get room-size-appropriate CADR recommendations.

**How it's implemented:**
- User inputs: home type (apartment/house), age of building, typical ventilation (drop-down options), purifier ownership (yes/no, CADR if known)
- Deterministic calculation: infiltration model runs on server, results cached
- Gemini enhancement: natural-language ventilation schedule based on 24-hour forecast + indoor model
- Post-MVP (F6): Full indoor air guide with plant recommendations, cooking ventilation tips, incense/dhoop impact

### 4.6 Differentiator #6: Transparent Environmental Impact Calculations

**What it means technically:**
VAYURA shows users exactly how AQI numbers are calculated, what each pollutant contributes, and how their local readings compare to WHO guidelines and CPCB standards. Every data point includes source attribution, timestamp, and calculation methodology.

The Impact Calculator (F9, post-MVP) will provide:
- Cigarette equivalence: PM2.5 exposure converted to equivalent cigarettes (Berkeley Earth methodology: 22 µg/m³ daily average ≈ 1 cigarette/day)
- Annual health impact estimation based on published dose-response relationships
- Comparison to WHO guidelines (PM2.5 annual: 5 µg/m³, 24-hour: 15 µg/m³)
- Year-over-year trend analysis for the user's location

**Why competitors don't do it:**
Transparency creates accountability. If you show users how you calculate AQI, they can verify it against CPCB. Most competitors use proprietary models because transparency would reveal their methodology differences. VAYURA embraces transparency as a trust-building feature.

**How it benefits users:**
Users understand *why* AQI is 350, not just *that* it's 350. Seeing "Dominant pollutant: PM2.5 at 285 µg/m³ (WHO limit: 15 µg/m³, 19× over)" is far more impactful than a single number. Transparent sourcing lets users cross-reference with CPCB's official readings.

**How it's implemented:**
- Pollutant breakdown displayed with sub-index calculations visible on-demand
- Station source and timestamp shown for every reading
- "How we calculate" explainer page with CPCB methodology documentation
- Impact calculations are deterministic — Gemini only explains, never computes

### 4.7 Differentiator #7: Genuine Community-Level Action Tracking

**What it means technically:**
VAYURA enables neighbourhood-level environmental intelligence through community features (F7, post-MVP): crowd-sourced observations (visible smog, burning, construction dust), community AQI comparisons, and collective action tracking (tree planting, complaint filing, RWA initiatives).

**Why competitors don't do it:**
Community features require: (a) a critical mass of local users, (b) moderation infrastructure, (c) location-granular data, and (d) a trust system. Global apps can't build neighbourhood-level communities because their user density per locality is too low. VAYURA's hyper-local Delhi NCR focus enables the user density needed.

**How it benefits users:**
Users see their neighbourhood's air quality in context — how it compares to adjacent areas, whether local sources (construction, burning) are contributing, and what collective actions their community is taking. This transforms air quality from an individual concern to a community issue.

**How it's implemented:**
- Community reports stored in PostgreSQL with geolocation and timestamp
- Reports moderated via combination of automated rules + community flagging
- Leaflet.js map with OpenStreetMap tiles shows community observations as overlay markers
- Community rankings and progress tracking create positive engagement loops
- Privacy: reports are anonymous by default, optional attribution

---

## 5. Go-to-Market Strategy

### 5.1 Launch City: Delhi NCR

**Why Delhi NCR first:**

| Factor | Delhi NCR Advantage |
|--------|-------------------|
| **AQI severity** | Consistently worst in world during Nov–Jan; maximum user urgency |
| **Population** | 30M+ across Delhi, Gurgaon, Noida, Faridabad, Ghaziabad |
| **Awareness** | Highest pollution awareness of any Indian metro; daily media coverage |
| **Digital readiness** | High smartphone penetration, WhatsApp ubiquity, comfort with web apps |
| **CPCB coverage** | Dense monitoring network — 40+ stations across NCR |
| **Persona concentration** | All 4 target personas (P1–P4) are densely present |
| **Government focus** | GRAP (Graded Response Action Plan) creates regulatory action awareness |
| **Media amplification** | Delhi pollution stories generate national/international coverage |

### 5.2 Launch Timing

**Target: September – early October (pre-winter)**

```
Timeline:
─────────────────────────────────────────────────────────────
Jul-Aug:  Development + beta testing
Sep:      ★ LAUNCH (pre-season, awareness building)
Oct:      Diwali period — first major AQI spike, highest virality
Nov:      Peak pollution — maximum daily usage
Dec-Jan:  Sustained engagement, feature iteration
Feb-Mar:  Usage decline — focus on retention, community features
Apr-Sep:  Off-season — expand to other cities, build post-MVP features
─────────────────────────────────────────────────────────────
```

**Why pre-winter launch:**
- Users seek tools *before* crisis hits — October Diwali spike is the trigger
- September gives 4–6 weeks to build initial user base and fix issues before peak
- Media is already running "pollution season preview" stories in September
- School year starts in July — parent groups (P1 persona) are active and receptive

### 5.3 Distribution Strategy

**PWA-First:**
- No app store dependency — instant access via URL
- No download friction — critical for viral sharing
- Automatic updates — no user action required
- Home screen installable — native app feel
- Works on low-end Android devices (dominant in India)
- Service Worker enables offline access to cached data

**WhatsApp as Primary Viral Channel:**
- India has 500M+ WhatsApp users
- Parent groups, RWA groups, school groups are daily-active during pollution season
- Shareable AQI cards designed for WhatsApp: optimized image dimensions, compelling text, one-tap share
- Share format: "🌫️ AQI in [Locality]: [Number] ([Category]). Today's forecast: [trend]. Protect your family → [link]"
- Deep links: shared cards link directly to the user's locality view on VAYURA

**Social Media:**
- Twitter/X: Daily AQI updates for major stations, reply to pollution discussions
- Instagram: Visual AQI cards, infographics, health tips
- LinkedIn: B2B angle — workplace air quality, school administrator features

### 5.4 Community Partnerships

| Partner Type | Examples | Value Exchange |
|-------------|---------|---------------|
| **Resident Welfare Associations (RWAs)** | DLF, Unitech, ATS societies in Gurgaon/Noida | VAYURA provides RWA-branded AQI dashboards; RWAs drive adoption in 1000+ family communities |
| **School parent groups** | Delhi Public School, Amity, Ryan International networks | VAYURA provides school-zone AQI; schools share with parent WhatsApp groups |
| **Running clubs** | Delhi Runners, Gurgaon Road Runners, Noida Runners | Activity planner for safe running windows; clubs share with 5000+ member networks |
| **Health NGOs** | Lung Care Foundation, Breathe Delhi | VAYURA provides data platform; NGOs provide health content credibility |
| **Cycling groups** | Pedal Delhi, Raahgiri Foundation | Safe cycling window recommendations; groups amplify to their networks |

### 5.5 Content Strategy

**Daily Operations (During Pollution Season):**
- 7 AM: "Morning AQI Brief" — shareable card with current AQI, forecast, and top recommendation
- 12 PM: "Midday Update" — AQI trend, school pickup guidance
- 6 PM: "Evening Advisory" — overnight forecast, ventilation window, next-day outlook
- Event-driven: Diwali spike alerts, GRAP stage changes, rain relief celebrations

**Educational Content:**
- "What is AQI and why CPCB numbers matter" — explainer series
- "Your home's air: a guide to ventilation timing" — practical how-to
- "N95 vs cloth masks: what actually works" — evidence-based comparison
- "Air purifiers: how to choose the right CADR for your room" — buying guide

**Data Journalism:**
- Weekly locality AQI rankings across Delhi NCR
- Month-over-month trend analysis
- Station-level data quality reports (promoting transparency)

---

## 6. Growth Strategy

### 6.1 Phase Roadmap

```mermaid
flowchart LR
    P1["Phase 1\nDelhi NCR MVP\nMonth 1-2"] --> P2["Phase 2\nTop 10 Cities\nMonth 3-4"]
    P2 --> P3["Phase 3\nPan-India +\nCommunity\nMonth 5-6"]
    P3 --> P4["Phase 4\nSouth Asia\nMonth 7-12"]
```

#### Phase 1: Delhi NCR MVP (Month 1–2)

**Scope:** Features F1–F5 (Dashboard, Forecast, Health Advisory, Household Profile, Activity Planner)

| Metric | Target |
|--------|--------|
| Registered users | 1,000 |
| Daily active users (DAU) | 300 |
| Locations covered | 40+ CPCB stations across Delhi NCR |
| Advisory generations/day | 500 |
| Share actions/day | 100 |
| Lighthouse Performance score | >90 |
| Core Web Vitals (LCP) | <2.5s |
| Uptime | >99.5% |

**Key Activities:**
- Launch PWA with core features
- Seed 10 RWA and school parent groups in South Delhi / Gurgaon
- Establish daily AQI content cadence on Twitter/X
- Gather user feedback for Phase 2 prioritization
- Monitor API usage and costs

#### Phase 2: Top 10 Polluted Cities (Month 3–4)

**Scope:** Expand coverage to Ghaziabad, Noida, Lucknow, Patna, Kanpur, Varanasi, Muzaffarpur, Kolkata, Mumbai + begin F6–F7 development

| Metric | Target |
|--------|--------|
| Registered users | 5,000 |
| DAU | 1,500 |
| Cities covered | 10 |
| CPCB stations monitored | 150+ |
| Retention (7-day) | >40% |
| NPS | >50 |

**Key Activities:**
- Multi-city station mapping and data pipeline expansion
- City-specific landing pages for SEO
- Localized community partnerships in each city
- Begin Hindi language support
- Launch Indoor Air Guide (F6) beta
- Begin Community Map (F7) development

#### Phase 3: Pan-India + Community Features (Month 5–6)

**Scope:** All CPCB-monitored cities (~200+), full community features (F7–F10), Hindi + regional language support

| Metric | Target |
|--------|--------|
| Registered users | 25,000 |
| DAU | 7,500 |
| Cities covered | 200+ |
| Community reports/day | 500 |
| Households profiled | 5,000 |
| Viral coefficient (K) | >0.5 |

**Key Activities:**
- Coverage expansion to all CPCB monitoring stations
- Launch Community Map (F7) and Smart Alerts (F8)
- Launch Impact Calculator (F9) and Historical Trends (F10)
- Hindi language support production release
- Begin B2B pilot with 2–3 schools for school administrator dashboard
- Explore media partnerships for data journalism

#### Phase 4: South Asian Expansion (Month 7–12)

**Scope:** Lahore, Dhaka, Kathmandu + stretch features (F11–F13)

| Metric | Target |
|--------|--------|
| Registered users | 100,000 |
| DAU | 30,000 |
| Countries | 4 (India, Pakistan, Bangladesh, Nepal) |
| Paid users (if freemium launched) | 1,000 |
| API customers (if API launched) | 10 |

**Key Activities:**
- Adapt for Pakistan EPA, Bangladesh CASE, Nepal AQI methodologies
- Multi-city comparison (F11)
- Commute Exposure (F12) and Purifier ROI (F13) features
- Begin monetization experiments
- Evaluate native app development based on user demand

### 6.2 Viral Growth Mechanisms

**Shareable AQI Cards:**
- Generated as OG-image-optimized PNGs (1200×630px for social, 1080×1080px for Instagram)
- Include: Locality name, AQI number with CPCB color, dominant pollutant, 24-hour trend sparkline, VAYURA branding, deep link
- One-tap share to WhatsApp, Twitter, Instagram Stories
- Designed to be more informative and visually appealing than raw CPCB screenshots

**Community Rankings:**
- Weekly "Cleanest Neighbourhood" and "Most Active Community" rankings
- RWA-level leaderboards create intra-city competition
- Badges for consistent community reporting, verified observations

**School Badges:**
- Schools can display "VAYURA Protected School" badge if they use the platform for daily AQI monitoring
- Parent groups receive school-specific AQI alerts
- Creates institutional adoption pathway

**Referral Mechanics:**
- "Invite your neighbour" — adds household to same community node
- "Share with your school group" — pre-formatted WhatsApp message
- Household onboarding: "Add family members" prompt after solo signup

**Estimated Viral Coefficient Targets:**

| Phase | K-factor | Mechanism |
|-------|----------|-----------|
| Phase 1 | 0.3 | WhatsApp sharing, social media |
| Phase 2 | 0.5 | Community features, school groups |
| Phase 3 | 0.7 | Rankings, badges, media coverage |
| Phase 4 | 1.0+ | Cross-border sharing, word-of-mouth |

---

## 7. Monetization Strategy

> [!IMPORTANT]
> **MVP is fully free.** Monetization is a future consideration (Phase 3–4 at earliest). The focus during Phase 1–2 is entirely on user acquisition, engagement, and demonstrating value.

### 7.1 Freemium Model (Phase 3+)

| Tier | Price | Features |
|------|-------|----------|
| **Free** | ₹0 | Real-time AQI, 24-hour forecast, basic health advisory, single-location dashboard, shareable cards |
| **Family** | ₹99/month (~$1.20) | Unlimited household members, 72-hour forecast, personalized Gemini advisories, activity planner, indoor air guide, ventilation alerts, historical trends |
| **Community** | ₹199/month (~$2.40) | Everything in Family + community map, neighbourhood comparisons, impact calculator, priority support |

**Pricing rationale:** Priced for Indian middle-class families. ₹99/month is less than a single N95 mask refill. Value proposition: "Better protection decisions for less than the cost of one mask per month."

### 7.2 B2B: School & Corporate Wellness

| Package | Price | Features |
|---------|-------|----------|
| **School Basic** | ₹5,000/month | School-zone AQI dashboard, automated parent alerts, outdoor activity decision support |
| **School Premium** | ₹15,000/month | Multi-campus monitoring, sports scheduling optimizer, compliance reporting, branded parent app |
| **Corporate** | ₹25,000/month | Office building AQI monitoring, employee wellness alerts, WFH recommendations during severe AQI, ESG reporting data |

### 7.3 Affiliate Revenue

- Air purifier recommendations with affiliate links (Amazon Associates India, Flipkart Affiliate)
- N95 mask recommendations (branded links)
- Indoor plant recommendations (nursery partnerships)
- Revenue share: 4–8% of purchase value
- Ethical guardrail: Recommendations are genuinely useful; no pay-for-placement

### 7.4 API for Developers

| Tier | Price | Rate Limit | Features |
|------|-------|-----------|----------|
| **Free** | ₹0 | 100 req/day | Current AQI for 10 cities, CPCB methodology |
| **Developer** | ₹999/month | 10,000 req/day | All cities, forecast, historical, pollutant breakdown |
| **Enterprise** | Custom | Unlimited | SLA, priority support, custom endpoints, raw station data |

### 7.5 Revenue Projections (Illustrative, Phase 4)

| Revenue Stream | Monthly Estimate | Assumptions |
|---------------|-----------------|-------------|
| Freemium subscriptions | ₹2,00,000 | 2,000 paid users × ₹100 avg |
| B2B packages | ₹1,50,000 | 5 schools + 2 corporates |
| Affiliate revenue | ₹50,000 | 1,000 purchases/month × ₹500 avg × 5% |
| API revenue | ₹50,000 | 20 developers × ₹2,500 avg |
| **Total** | **₹4,50,000** (~$5,400/month) | |

> [!NOTE]
> These projections are illustrative and based on conservative assumptions. Actual revenue will depend on user growth, conversion rates, and market conditions. The primary goal remains user impact, not revenue.

---

## 8. Risk Analysis

### 8.1 API Dependency Risks

| Risk | Severity | Probability | Mitigation |
|------|----------|-------------|------------|
| OpenWeatherMap API downtime | High | Low | Multi-source fallback: AQICN → OpenMeteo → CPCB portal. Redis cache serves stale data (marked as "X min ago") during outages |
| AQICN API rate limiting | Medium | Medium | Scheduled batch fetching (Express.js cron) instead of per-request API calls; cache all results in Redis with appropriate TTLs |
| OpenMeteo API changes | Low | Low | Free tier with generous limits; API is open-source and self-hostable as ultimate fallback |
| CPCB portal instability | Medium | High | CPCB data is notoriously unreliable; use as validation source, not primary. Cross-reference with AQICN CPCB station data |
| Gemini API rate limits or pricing changes | High | Medium | Deterministic fallback advisories for all AQI categories × vulnerability groups. Response caching (Redis, 30-min TTL). Per-user rate limiting (10 advisories/hour) |
| Gemini API deprecation or model changes | High | Low | Abstraction layer in Express.js microservice; model identifier is a config variable; structured output validation ensures compatibility testing on model updates |

**Overall API strategy:** No single API failure should break the core user experience. The fallback chain ensures degraded-but-functional operation at every level:

```
Full experience:     All APIs → Gemini advisory → Real-time + forecast + personalization
Degraded (no Gemini): Data APIs → Rule-based advisory → Real-time + forecast + generic advice
Degraded (no live):  Cached data → Stale warning → Last-known data + cached advisory
Offline:             Service Worker → Cached dashboard → "Offline — showing last data"
```

### 8.2 Data Accuracy Risks

| Risk | Severity | Probability | Mitigation |
|------|----------|-------------|------------|
| CPCB station data errors | Medium | High | Known issue — stations report spurious values. Implement outlier detection: flag readings that change >200 AQI points in <1 hour, or exceed physical plausibility bounds |
| Cross-source disagreement | Medium | Medium | Show primary source with confidence indicator. If sources disagree by >50 AQI points, display range: "AQI 280–340" with source breakdown |
| Forecast inaccuracy | Medium | High | Display forecast confidence bands (not point estimates). Clearly label "Forecast" vs "Current." Track forecast accuracy over time for calibration |
| Indoor AQI estimation error | Low | High | Clearly label as "Estimated" with methodology link. Never claim measurement accuracy. Recommend physical sensors for precise monitoring |

### 8.3 Regulatory and Legal Risks

| Risk | Severity | Probability | Mitigation |
|------|----------|-------------|------------|
| Health advice liability | High | Low | Strong disclaimers: "VAYURA provides environmental information, not medical advice. Consult your doctor for health decisions." Gemini system prompt includes explicit medical disclaimer guardrails |
| Data privacy (household health data) | High | Low | Supabase row-level security, encryption at rest, GDPR-aligned data deletion rights, minimal data collection, no third-party health data sharing |
| Government data usage restrictions | Medium | Low | CPCB data is public. AQICN data used under their API terms. OpenWeatherMap and OpenMeteo have clear commercial-use terms |
| CPCB methodology trademark/IP | Low | Very Low | AQI methodology is a public standard, not IP. Attribution to CPCB provided throughout |

### 8.4 Competition Risks

| Risk | Severity | Probability | Mitigation |
|------|----------|-------------|------------|
| IQAir adds India-specific features | Medium | Medium | VAYURA's community and household features create defensible differentiation; IQAir's global focus limits India-specific investment |
| Google integrates AQI into Search/Maps (already partially done) | High | High | Google shows AQI but doesn't personalize, advise, or build community. VAYURA's depth of household and community features exceeds what a platform feature can offer |
| New India-focused competitor | Medium | Medium | First-mover advantage in community building; network effects of community features create switching costs; transparent methodology builds trust that's hard to replicate quickly |
| CPCB improves SAMEER app | Low | Low | Government app development cycles are slow (5+ years); VAYURA's GenAI personalization and community features are unlikely to be replicated by a government app |

### 8.5 Technology Risks

| Risk | Severity | Probability | Mitigation |
|------|----------|-------------|------------|
| Gemini 2.0 Flash API changes | Medium | Medium | Version-pinned SDK (`@google/genai`), structured output validation, automated regression tests on model updates, deterministic fallback for all advisory types |
| Vercel deployment cost scaling | Medium | Medium | Edge caching strategy minimizes compute; Redis (Upstash) absorbs read load; heavy compute offloaded to Express.js on Railway/Render |
| Supabase scaling limits | Low | Low | PostgreSQL is horizontally scalable; Supabase free tier supports 500MB database + 2GB bandwidth — sufficient through Phase 2 |
| Next.js major version breaking changes | Low | Low | App Router is stable; Tailwind CSS and shadcn/ui are version-independent; TypeScript provides compile-time safety |

### 8.6 Market Timing Risks

| Risk | Severity | Probability | Mitigation |
|------|----------|-------------|------------|
| Launch after peak pollution season | Critical | Manageable | Strict timeline: MVP ready by September; "good enough" launch beats "perfect" launch in February |
| Unusually mild winter (rain clears air) | Medium | Low | Diversify value: forecast accuracy is valuable even in mild winters; community features provide year-round engagement |
| Post-COVID outdoor activity reduction | Low | Low | Largely reversed; outdoor activity in Indian cities has returned to pre-COVID levels |
| Competing hackathon entries | Medium | Medium | Depth of execution, genuine data integration, and production quality differentiate from demos; focus on real users, not just judges |

---

## 9. Success Criteria

### 9.1 Competition Positioning Factors

VAYURA is designed to excel across the key evaluation dimensions for technical competitions:

| Factor | VAYURA's Approach | Strength |
|--------|-------------------|----------|
| **GenAI Usage** | Gemini 2.0 Flash for personalized health advisories, activity planning, and natural-language explanations — with clear guardrails (never generates AQI numbers) | ★★★★★ |
| **Real Data Integration** | 4 real API sources (OpenWeatherMap, AQICN, OpenMeteo, CPCB), deterministic CPCB AQI calculation, live station data | ★★★★★ |
| **Production Quality** | Full CI/CD (GitHub Actions), testing pyramid (Vitest + RTL + Playwright + Supertest), Sentry monitoring, Vercel Analytics, >90 Lighthouse score | ★★★★★ |
| **User Impact** | Addresses 480M+ affected people; concrete health protection for families; community action empowerment | ★★★★★ |
| **Technical Sophistication** | Multi-source data pipeline with fallback, real-time + forecast + GenAI + community in unified architecture, PWA with offline support | ★★★★☆ |
| **Code Quality** | TypeScript throughout, clean architecture (BFF pattern), documented APIs, comprehensive testing | ★★★★☆ |
| **Design & UX** | Mobile-first, Tailwind + shadcn/ui, accessibility-focused, India-contextual design language | ★★★★☆ |
| **Scalability** | Vercel edge + Redis caching + Express.js microservice; designed for 100K+ users | ★★★★☆ |
| **Innovation** | Household-level air intelligence with GenAI personalization — no existing product does this | ★★★★★ |
| **Social Impact** | Environmental justice, health equity, community empowerment, transparent methodology | ★★★★★ |

### 9.2 User Metrics Targets

| Metric | Phase 1 (M1–2) | Phase 2 (M3–4) | Phase 3 (M5–6) | Phase 4 (M7–12) |
|--------|----------------|----------------|-----------------|-----------------|
| Registered users | 1,000 | 5,000 | 25,000 | 100,000 |
| DAU | 300 | 1,500 | 7,500 | 30,000 |
| DAU/MAU ratio | >30% | >35% | >35% | >40% |
| 7-day retention | >35% | >40% | >45% | >50% |
| 30-day retention | >15% | >20% | >25% | >30% |
| Avg session duration | >2 min | >3 min | >4 min | >5 min |
| Advisory views/user/day | 1.5 | 2.0 | 2.5 | 3.0 |
| Share actions/day | 100 | 500 | 2,500 | 10,000 |
| Households profiled | 200 | 1,000 | 5,000 | 20,000 |
| Community reports/day | — | 50 | 500 | 2,000 |
| NPS | >40 | >50 | >55 | >60 |

### 9.3 Technical Quality Benchmarks

| Benchmark | Target | Measurement |
|-----------|--------|-------------|
| **Lighthouse Performance** | >90 | Lighthouse CI in GitHub Actions |
| **Largest Contentful Paint (LCP)** | <2.5s | Vercel Analytics (Real User Monitoring) |
| **First Input Delay (FID)** | <100ms | Vercel Analytics |
| **Cumulative Layout Shift (CLS)** | <0.1 | Vercel Analytics |
| **Time to Interactive (TTI)** | <3.5s | Lighthouse CI |
| **API Response Time (p95)** | <500ms | Vercel serverless function logs |
| **API Response Time (p99)** | <1000ms | Vercel serverless function logs |
| **Gemini Advisory Latency (p95)** | <3s | Custom instrumentation → Sentry |
| **Uptime** | >99.5% | Vercel status + Sentry alerts |
| **Error Rate** | <0.5% | Sentry error tracking |
| **Test Coverage (unit)** | >80% | Vitest coverage report |
| **Test Coverage (integration)** | >60% | Supertest + RTL coverage |
| **E2E Critical Paths** | 100% covered | Playwright test suite |
| **Accessibility (axe-core)** | 0 violations | Playwright accessibility audit |
| **Bundle Size (JS, gzipped)** | <150KB initial | Next.js build analysis |
| **PWA Score** | >95 | Lighthouse PWA audit |
| **SEO Score** | >95 | Lighthouse SEO audit |

### 9.4 Data Quality Benchmarks

| Benchmark | Target | Method |
|-----------|--------|--------|
| AQI calculation accuracy vs CPCB | 100% match | Automated regression tests against known CPCB reference values |
| Data freshness (% readings <30 min old) | >95% | Redis TTL monitoring |
| Station coverage (% active CPCB stations) | >90% | Daily coverage report from Express.js microservice |
| Forecast accuracy (24-hour, within ±1 category) | >70% | Retrospective forecast validation job |
| Cross-source agreement (within ±30 AQI) | >85% | Multi-source comparison logging |
| Gemini advisory appropriateness | >95% | Periodic human review of sampled advisories; automated guardrail violation detection |

### 9.5 Key Milestones

| Milestone | Target Date | Definition of Done |
|-----------|-------------|-------------------|
| **M1: Architecture Complete** | Week 1 | All docs finalized, project scaffolded, CI/CD pipeline operational, development environment fully configured |
| **M2: Data Pipeline Live** | Week 2 | All 4 data sources integrated, CPCB AQI calculation validated, Redis caching operational, Express.js microservice deployed |
| **M3: Core Dashboard** | Week 3 | F1 (Dashboard) feature-complete: real-time AQI display, pollutant breakdown, Leaflet map, station selector, responsive design |
| **M4: GenAI Integration** | Week 4 | F2 (Forecast) + F3 (Health Advisory) operational: Gemini-powered advisories with deterministic fallback, structured output validation |
| **M5: Personalization** | Week 5 | F4 (Household Profile) + F5 (Activity Planner) complete: user accounts, member profiles, personalized advisories, activity scheduling |
| **M6: MVP Launch** | Week 6 | All F1–F5 features production-ready, E2E tests passing, performance benchmarks met, monitoring operational, PWA deployed |
| **M7: Growth Features** | Week 8 | Shareable AQI cards, WhatsApp integration, SEO optimization, first community partnerships established |
| **M8: Post-MVP Begin** | Week 10 | F6–F7 development begins, multi-city expansion planning, user feedback analysis complete |

---

## Appendix A: Persona–Feature Matrix

| Feature | P1 Concerned Parent | P2 Health-Conscious Professional | P3 Community Organizer | P4 School Administrator |
|---------|-------|-------|-------|-------|
| **F1: Dashboard** | ★★★★★ Check before school | ★★★★★ Morning routine | ★★★★☆ Community context | ★★★★★ Daily operations |
| **F2: Forecast** | ★★★★★ Plan children's day | ★★★★☆ Exercise planning | ★★★☆☆ Event planning | ★★★★★ Sports/outdoor decisions |
| **F3: Health Advisory** | ★★★★★ Child-specific | ★★★★★ Personal health | ★★★☆☆ General awareness | ★★★★☆ Student safety |
| **F4: Household Profile** | ★★★★★ Family with kids | ★★★★☆ Personal profile | ★★☆☆☆ Less relevant | ★★★★☆ School profile |
| **F5: Activity Planner** | ★★★★★ Play/commute timing | ★★★★★ Exercise windows | ★★★★☆ Event scheduling | ★★★★★ Sports scheduling |
| **F6: Indoor Guide** | ★★★★★ Home protection | ★★★★☆ Office/home | ★★★☆☆ Meeting spaces | ★★★★★ Classroom air |
| **F7: Community Map** | ★★★★☆ Neighbourhood safety | ★★★☆☆ Commute awareness | ★★★★★ Core use case | ★★★★☆ School zone |
| **F8: Smart Alerts** | ★★★★★ Child safety alerts | ★★★★★ Health alerts | ★★★★☆ Community alerts | ★★★★★ Operational alerts |
| **F9: Impact Calculator** | ★★★★☆ Family impact | ★★★★★ Personal tracking | ★★★★★ Advocacy data | ★★★★☆ Reporting |
| **F10: Historical Trends** | ★★★☆☆ General interest | ★★★★☆ Personal trends | ★★★★★ Advocacy data | ★★★★☆ Annual planning |

---

## Appendix B: CPCB National AQI Breakpoint Reference Table

This table is the authoritative reference for VAYURA's AQI calculation. Values sourced from CPCB's "National Air Quality Index" technical document.

| AQI Category | AQI Range | PM2.5 (µg/m³, 24hr) | PM10 (µg/m³, 24hr) | NO₂ (µg/m³, 24hr) | SO₂ (µg/m³, 24hr) | CO (mg/m³, 8hr) | O₃ (µg/m³, 8hr) | NH₃ (µg/m³, 24hr) | Pb (µg/m³, 24hr) |
|-------------|-----------|---------------------|--------------------|--------------------|--------------------|-----------------|-----------------|--------------------|-------------------|
| Good | 0–50 | 0–30 | 0–50 | 0–40 | 0–40 | 0–1.0 | 0–50 | 0–200 | 0–0.5 |
| Satisfactory | 51–100 | 31–60 | 51–100 | 41–80 | 41–80 | 1.1–2.0 | 51–100 | 201–400 | 0.5–1.0 |
| Moderate | 101–200 | 61–90 | 101–250 | 81–180 | 81–380 | 2.1–10 | 101–168 | 401–800 | 1.1–2.0 |
| Poor | 201–300 | 91–120 | 251–350 | 181–280 | 381–800 | 10.1–17 | 169–208 | 801–1200 | 2.1–3.0 |
| Very Poor | 301–400 | 121–250 | 351–430 | 281–400 | 801–1600 | 17.1–34 | 209–748 | 1201–1800 | 3.1–3.5 |
| Severe | 401–500 | 250+ | 430+ | 400+ | 1600+ | 34+ | 748+ | 1800+ | 3.5+ |

> [!CAUTION]
> These breakpoint values must be verified against the latest CPCB technical document before implementation. The table above is based on the most commonly cited version. CPCB may update breakpoints periodically.

---

## Appendix C: Technology Stack Summary

| Layer | Technology | Purpose |
|-------|-----------|---------|
| Frontend | Next.js 14+ (App Router), TypeScript, Tailwind CSS, shadcn/ui | UI rendering, routing, styling |
| State Management | Zustand | Client-side state |
| Data Fetching | React Query (TanStack Query) | Server state, caching, revalidation |
| BFF | Next.js API Routes (Route Handlers) | Backend-for-frontend, Gemini calls |
| Microservice | Express.js | Scheduled data fetching, heavy compute |
| Database | PostgreSQL via Supabase | User data, household profiles, community data |
| Cache | Redis via Upstash | AQI data cache, Gemini response cache |
| GenAI | Google Gemini 2.0 Flash (`@google/genai`) | Personalized advisories (server-side only) |
| Maps | Leaflet.js + OpenStreetMap | Station and community map visualization |
| Charts | Recharts | AQI trends, pollutant breakdowns, forecasts |
| Auth | NextAuth.js (Auth.js v5) | Google OAuth + email magic links |
| Deployment | Vercel + Railway/Render | Frontend/BFF + microservice hosting |
| Testing | Vitest + React Testing Library + Playwright + Supertest | Unit, integration, E2E, API testing |
| CI/CD | GitHub Actions | Automated testing, linting, deployment |
| Monitoring | Sentry + Vercel Analytics | Error tracking + performance monitoring |

---

*This document is a living strategy guide. It will be updated as market conditions evolve, user feedback is gathered, and competitive dynamics shift.*
