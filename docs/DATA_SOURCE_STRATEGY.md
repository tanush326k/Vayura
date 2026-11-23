# VAYURA — Data Source Strategy

> **Document Version:** 1.0.0
> **Last Updated:** 2026-11-23
> **Status:** Living Document — pricing, rate limits, and ToS MUST be re-verified before every milestone launch.

---

## Table of Contents

1. [Executive Summary](#1-executive-summary)
2. [Data Source Catalog — Overview](#2-data-source-catalog--overview)
3. [OpenWeatherMap API — Deep Dive](#3-openweathermap-api--deep-dive)
4. [AQICN / WAQI API — Deep Dive](#4-aqicn--waqi-api--deep-dive)
5. [OpenMeteo API — Deep Dive](#5-openmeteo-api--deep-dive)
6. [CPCB Open Data Portal — Deep Dive](#6-cpcb-open-data-portal--deep-dive)
7. [CPCB AQI Calculation Engine](#7-cpcb-aqi-calculation-engine)
8. [Data Normalization Layer](#8-data-normalization-layer)
9. [Data Fallback Strategy](#9-data-fallback-strategy)
10. [Caching Strategy](#10-caching-strategy)
11. [Data Quality & Validation](#11-data-quality--validation)
12. [Data Licensing & Attribution](#12-data-licensing--attribution)
13. [Monitoring & Observability](#13-monitoring--observability)
14. [Risk Register](#14-risk-register)
15. [Appendices](#15-appendices)

---

## 1. Executive Summary

VAYURA's data layer ingests air-quality and weather readings from **four ranked data sources**, normalises every record into a single canonical schema, computes the **Indian National AQI (CPCB standard)** from raw pollutant concentrations, and serves the result with an explicit data-provenance label: `OBSERVED`, `FORECAST`, `ESTIMATED`, or `AI_GENERATED`.

**Core Principle:** VAYURA never fabricates live environmental readings. Every data point reaching the frontend carries its source, freshness timestamp, and data-type classification.

### Source Priority (descending)

| Priority | Source | Role | Key Constraint |
|----------|--------|------|----------------|
| 1 | OpenWeatherMap (OWM) | Primary weather + air pollution | Requires API key; free tier capped |
| 2 | AQICN / WAQI | Real-time AQI from CPCB stations | Returns US EPA AQI; needs recalculation |
| 3 | OpenMeteo | Free fallback for forecasts | Model-based, not observed data |
| 4 | CPCB Open Data Portal | Ground-truth station validation | No official API; scraping risk |

### Technology Stack (data tier)

| Component | Technology |
|-----------|-----------|
| API Gateway / BFF | Next.js API Routes (TypeScript) |
| Data Microservice | Express.js (TypeScript) |
| Persistent Store | Supabase PostgreSQL |
| Cache Layer | Upstash Redis |
| Runtime | Node.js 20 LTS |

---

## 2. Data Source Catalog — Overview

> [!IMPORTANT]
> All pricing, rate limits, and Terms of Service noted below are **approximate as of the document date** and **MUST be independently verified** against each provider's current documentation before launch. API providers change tiers, limits, and pricing without notice.

### 2.1 Comparative Matrix

| Attribute | OpenWeatherMap | AQICN / WAQI | OpenMeteo | CPCB Portal |
|-----------|---------------|-------------|-----------|-------------|
| **URL** | openweathermap.org | aqicn.org / waqi.info | open-meteo.com | app.cpcbccr.com |
| **Auth** | API key (query param) | Token (query param) | None | None (web scrape) |
| **Free Tier** | 60 req/min, 1M req/mo | 1,000 req/day | Unlimited (non-commercial) | N/A |
| **Rate Limit** | 60 req/min | ~1,000/day | Undisclosed; fair-use | N/A |
| **Pollutants** | PM2.5, PM10, SO2, NO2, CO, O3, NH3 | PM2.5, PM10, SO2, NO2, CO, O3 | PM2.5, PM10, SO2, NO2, CO, O3 | PM2.5, PM10, SO2, NO2, CO, O3, NH3, Pb, Benzene |
| **Coverage** | Global (lat/lon) | 200+ Indian CPCB stations | Global model grid | 400+ Indian stations |
| **Data Type** | Observed + Forecast | Observed (station) | Forecast (CAMS model) | Observed (station) |
| **AQI Scale** | Own 1-5 scale | US EPA AQI | European AQI / US AQI | CPCB National AQI |
| **Latency** | ~200-500 ms | ~300-800 ms | ~100-400 ms | 2-30 s (scrape) |
| **Format** | JSON | JSON | JSON | HTML / JSON (undocumented) |
| **India Accuracy** | Moderate (model-interpolated) | High (direct station feed) | Low-Moderate (global model) | Highest (ground truth) |

### 2.2 Pollutant Unit Conventions

All sources return concentrations in varying units. VAYURA's normalization layer converts everything to:

| Pollutant | Internal Unit | CPCB Averaging Period |
|-----------|--------------|----------------------|
| PM2.5 | µg/m³ | 24-hour |
| PM10 | µg/m³ | 24-hour |
| SO2 | µg/m³ | 24-hour |
| NO2 | µg/m³ | 24-hour |
| CO | mg/m³ | 8-hour |
| O3 | µg/m³ | 8-hour |

> [!NOTE]
> OpenWeatherMap returns CO in µg/m³. VAYURA must divide by 1000 to convert to mg/m³ before CPCB sub-index calculation. This is a critical conversion point.

---

## 3. OpenWeatherMap API — Deep Dive

**Provider:** OpenWeather Ltd.
**Website:** https://openweathermap.org
**API Docs:** https://openweathermap.org/api
**Status Page:** https://status.openweathermap.org

### 3.1 Authentication

- **Method:** API key passed as `appid` query parameter.
- **Key provisioning:** Free account sign-up at https://home.openweathermap.org/users/sign_up
- **Storage:** Server-side environment variable `OWM_API_KEY`. Never exposed to the browser.

### 3.2 Endpoints Used by VAYURA

#### 3.2.1 Current Air Pollution

```
GET https://api.openweathermap.org/data/2.5/air_pollution?lat={lat}&lon={lon}&appid={API_KEY}
```

**Purpose:** Fetch current pollutant concentrations for a coordinate pair.

**Example Request:**
```
GET https://api.openweathermap.org/data/2.5/air_pollution?lat=28.6139&lon=77.2090&appid=YOUR_KEY
```

**Example Response (approximate):**
```json
{
  "coord": {
    "lon": 77.209,
    "lat": 28.6139
  },
  "list": [
    {
      "main": {
        "aqi": 5
      },
      "components": {
        "co": 2242.56,
        "no": 32.47,
        "no2": 65.21,
        "o3": 18.34,
        "so2": 44.87,
        "pm2_5": 182.45,
        "pm10": 298.72,
        "nh3": 24.15
      },
      "dt": 1700745600
    }
  ]
}
```

**Key Fields:**

| Field | Type | Description |
|-------|------|-------------|
| `main.aqi` | integer (1-5) | OWM's own AQI scale (1=Good, 5=Very Poor). **NOT CPCB — ignore for display.** |
| `components.co` | float | Carbon Monoxide in **µg/m³** (convert to mg/m³ ÷ 1000) |
| `components.no2` | float | Nitrogen Dioxide in µg/m³ |
| `components.o3` | float | Ozone in µg/m³ |
| `components.so2` | float | Sulphur Dioxide in µg/m³ |
| `components.pm2_5` | float | Fine particulate matter in µg/m³ |
| `components.pm10` | float | Coarse particulate matter in µg/m³ |
| `components.nh3` | float | Ammonia in µg/m³ (not used in CPCB AQI) |
| `dt` | integer | Unix timestamp (UTC) |

> [!WARNING]
> OWM returns `co` in **µg/m³**. CPCB breakpoints use **mg/m³**. Always divide OWM's CO value by 1000 before sub-index calculation. Failure to convert will produce absurdly high CO sub-indices.

#### 3.2.2 Air Pollution Forecast (5-day)

```
GET https://api.openweathermap.org/data/2.5/air_pollution/forecast?lat={lat}&lon={lon}&appid={API_KEY}
```

**Purpose:** Hourly air pollution forecast for the next 5 days (120 hours).

**Response structure:** Identical to current endpoint but `list[]` contains multiple timestamped entries. Data type for all forecast entries: `FORECAST`.

**Example Response (truncated):**
```json
{
  "coord": { "lon": 77.209, "lat": 28.6139 },
  "list": [
    {
      "main": { "aqi": 4 },
      "components": {
        "co": 1920.44,
        "no2": 55.12,
        "o3": 42.08,
        "so2": 38.22,
        "pm2_5": 145.60,
        "pm10": 231.15,
        "nh3": 19.80
      },
      "dt": 1700749200
    },
    {
      "main": { "aqi": 4 },
      "components": {
        "co": 1856.30,
        "no2": 48.90,
        "o3": 55.33,
        "so2": 35.10,
        "pm2_5": 138.20,
        "pm10": 220.45,
        "nh3": 17.60
      },
      "dt": 1700752800
    }
  ]
}
```

#### 3.2.3 Air Pollution History

```
GET https://api.openweathermap.org/data/2.5/air_pollution/history?lat={lat}&lon={lon}&start={start_unix}&end={end_unix}&appid={API_KEY}
```

**Purpose:** Historical air pollution data between two Unix timestamps. Useful for trend analysis and backfilling.

**Constraints:**
- Maximum query window: depends on subscription tier.
- Historical data availability: from November 27, 2020.
- Data type: `OBSERVED` (historical model reanalysis).

#### 3.2.4 Current Weather

```
GET https://api.openweathermap.org/data/2.5/weather?lat={lat}&lon={lon}&appid={API_KEY}&units=metric
```

**Purpose:** Current temperature, humidity, wind speed, weather conditions — used for contextual health recommendations.

**Example Response (approximate):**
```json
{
  "coord": { "lon": 77.209, "lat": 28.6139 },
  "weather": [
    {
      "id": 721,
      "main": "Haze",
      "description": "haze",
      "icon": "50d"
    }
  ],
  "main": {
    "temp": 28.5,
    "feels_like": 31.2,
    "temp_min": 27.0,
    "temp_max": 30.1,
    "pressure": 1008,
    "humidity": 62
  },
  "visibility": 3500,
  "wind": {
    "speed": 2.57,
    "deg": 290,
    "gust": 4.12
  },
  "dt": 1700745600,
  "name": "New Delhi"
}
```

#### 3.2.5 Weather Forecast (5-day / 3-hour)

```
GET https://api.openweathermap.org/data/2.5/forecast?lat={lat}&lon={lon}&appid={API_KEY}&units=metric
```

**Purpose:** 5-day forecast in 3-hour intervals. Used for activity planning, combined with air pollution forecast.

**Response:** `list[]` array with up to 40 entries (8 per day × 5 days), each containing `main`, `weather`, `wind`, `visibility`, `dt_txt`.

### 3.3 Free Tier & Pricing

| Tier | Rate Limit | Monthly Calls | Cost | Notes |
|------|-----------|---------------|------|-------|
| Free | 60 calls/min | 1,000,000 | $0 | All endpoints above included |
| Starter | 60 calls/min | 1,000,000 | ~$0 (verify) | Additional features |
| Developer | 3,000 calls/min | 3,000,000 | ~$40/mo (verify) | Higher throughput |
| Professional | 3,000 calls/min | 10,000,000 | ~$180/mo (verify) | Priority support |

> [!CAUTION]
> All pricing above is **approximate** and must be verified at https://openweathermap.org/price before procurement. OWM has restructured pricing tiers multiple times.

### 3.4 India-Specific Coverage

- **Mechanism:** OWM uses model-interpolated data, not direct station feeds for air pollution.
- **Accuracy:** Reasonable for major metros (Delhi, Mumbai, Bangalore); less reliable for Tier-3 cities and rural areas.
- **Resolution:** ~1 km grid for air pollution; point-based for weather via weather stations.
- **Known gap:** OWM may underreport PM2.5 during extreme pollution events (e.g., Delhi crop-burning season).

### 3.5 Reliability & Known Issues

- **Uptime:** Generally 99.5%+ (verify at status.openweathermap.org).
- **Known issues:**
  - Occasional stale data (same response for consecutive calls within 10 minutes).
  - Air pollution API may lag behind actual readings during extreme events.
  - API key activation can take up to 2 hours after sign-up.
- **Typical latency:** 200–500 ms from Indian servers.

### 3.6 Terms of Service

- **Attribution:** "Weather data provided by OpenWeather" required.
- **Commercial use:** Permitted on paid plans; Free tier permits commercial use with attribution (verify current ToS).
- **Data redistribution:** Prohibited unless on Enterprise plan.
- **ToS URL:** https://openweather.co.uk/storage/app/media/Terms/Openweather_website_terms_and_conditions_of_use.pdf
- **Status:** ⚠️ **MUST BE VERIFIED** before launch.

---

## 4. AQICN / WAQI API — Deep Dive

**Provider:** World Air Quality Index Project
**Website:** https://aqicn.org / https://waqi.info
**API Docs:** https://aqicn.org/json-api/doc/
**Data Sources:** Direct feed from CPCB monitoring stations in India

### 4.1 Authentication

- **Method:** Token passed as query parameter `?token={TOKEN}`.
- **Token provisioning:** Free at https://aqicn.org/data-platform/token/
- **Storage:** Server-side environment variable `AQICN_TOKEN`. Never exposed to the browser.

### 4.2 Endpoints Used by VAYURA

#### 4.2.1 AQI by City Name

```
GET https://api.waqi.info/feed/{city}/?token={TOKEN}
```

**Example Request:**
```
GET https://api.waqi.info/feed/delhi/?token=YOUR_TOKEN
```

**Example Response (approximate):**
```json
{
  "status": "ok",
  "data": {
    "aqi": 312,
    "idx": 7027,
    "attributions": [
      {
        "url": "https://app.cpcbccr.com/",
        "name": "CPCB - Central Pollution Control Board",
        "logo": "India-CPCB.png"
      },
      {
        "url": "https://waqi.info/",
        "name": "World Air Quality Index Project"
      }
    ],
    "city": {
      "geo": [28.6353, 77.2250],
      "name": "ITO, Delhi, India",
      "url": "https://aqicn.org/city/india/delhi/ito/",
      "location": ""
    },
    "dominentpol": "pm25",
    "iaqi": {
      "co": { "v": 23 },
      "no2": { "v": 48 },
      "o3": { "v": 8 },
      "pm10": { "v": 198 },
      "pm25": { "v": 312 },
      "so2": { "v": 12 },
      "t": { "v": 28 },
      "h": { "v": 55 },
      "p": { "v": 1009 },
      "w": { "v": 2.5 },
      "wg": { "v": 4.1 }
    },
    "time": {
      "s": "2024-11-23 14:00:00",
      "tz": "+05:30",
      "v": 1700745600,
      "iso": "2024-11-23T14:00:00+05:30"
    },
    "forecast": {
      "daily": {
        "pm25": [
          { "avg": 280, "day": "2024-11-23", "max": 350, "min": 210 },
          { "avg": 265, "day": "2024-11-24", "max": 330, "min": 200 }
        ],
        "pm10": [
          { "avg": 190, "day": "2024-11-23", "max": 240, "min": 140 },
          { "avg": 175, "day": "2024-11-24", "max": 220, "min": 130 }
        ],
        "o3": [
          { "avg": 12, "day": "2024-11-23", "max": 25, "min": 3 }
        ]
      }
    },
    "debug": { "sync": "2024-11-23T15:12:00+09:00" }
  }
}
```

**Key Fields:**

| Field | Type | Description |
|-------|------|-------------|
| `data.aqi` | integer | Overall AQI — **US EPA scale, NOT CPCB** |
| `data.iaqi.{pollutant}.v` | float | Individual pollutant AQI sub-index (US EPA) |
| `data.dominentpol` | string | Dominant (prominent) pollutant |
| `data.city.geo` | [lat, lng] | Station coordinates |
| `data.city.name` | string | Station name & city |
| `data.attributions` | array | **Required** attribution sources |
| `data.time.iso` | string | Measurement timestamp (ISO 8601 w/ timezone) |
| `data.forecast.daily` | object | Daily forecast data for key pollutants |

> [!IMPORTANT]
> The `iaqi` values are **US EPA AQI sub-indices**, not raw concentrations. To calculate CPCB AQI, we need to **reverse-engineer raw concentrations from the EPA sub-index** or use the raw concentration data if available from additional endpoints. This is a known limitation.

#### 4.2.2 AQI by Geo-Coordinates

```
GET https://api.waqi.info/feed/geo:{lat};{lng}/?token={TOKEN}
```

**Example:**
```
GET https://api.waqi.info/feed/geo:28.6139;77.2090/?token=YOUR_TOKEN
```

Returns the nearest monitoring station data. Response structure identical to city endpoint.

#### 4.2.3 Stations Within Map Bounds

```
GET https://api.waqi.info/v2/map/bounds?latlng={lat1},{lng1},{lat2},{lng2}&networks=all&token={TOKEN}
```

**Example (Delhi NCR bounding box):**
```
GET https://api.waqi.info/v2/map/bounds?latlng=28.4,76.8,28.9,77.4&networks=all&token=YOUR_TOKEN
```

**Example Response (approximate):**
```json
{
  "status": "ok",
  "data": [
    {
      "lat": 28.6353,
      "lon": 77.2250,
      "uid": 7027,
      "aqi": "312",
      "station": {
        "name": "ITO, Delhi, India",
        "time": "2024-11-23T14:00:00+05:30"
      }
    },
    {
      "lat": 28.5916,
      "lon": 77.2282,
      "uid": 10083,
      "aqi": "285",
      "station": {
        "name": "Lodhi Road, Delhi, India",
        "time": "2024-11-23T14:00:00+05:30"
      }
    },
    {
      "lat": 28.5523,
      "lon": 77.2749,
      "uid": 10084,
      "aqi": "298",
      "station": {
        "name": "NSIT Dwarka, Delhi, India",
        "time": "2024-11-23T14:00:00+05:30"
      }
    }
  ]
}
```

**Use case:** Map visualisation feature — show all monitoring stations in the user's viewport.

#### 4.2.4 Search Stations

```
GET https://api.waqi.info/search/?keyword={keyword}&token={TOKEN}
```

**Example:**
```
GET https://api.waqi.info/search/?keyword=mumbai&token=YOUR_TOKEN
```

Returns a list of matching stations. Useful for city search / autocomplete.

### 4.3 Extracting Raw Concentrations

AQICN's `iaqi` values are US EPA AQI sub-indices. To obtain raw µg/m³ concentrations for CPCB recalculation, two approaches are available:

**Approach A — Reverse EPA AQI Calculation:**

Apply the inverse of the EPA sub-index formula:

```
C_p = ((AQI_p - I_lo) / (I_hi - I_lo)) * (BP_hi - BP_lo) + BP_lo
```

Where `I_lo`, `I_hi`, `BP_lo`, `BP_hi` are the EPA breakpoint values for the AQI range containing `AQI_p`.

**Approach B — Raw Concentration Fields (when available):**

Some AQICN station feeds include raw concentration values in extended fields. This is not guaranteed and should be treated as opportunistic enhancement.

> [!TIP]
> VAYURA should implement **Approach A** as the primary method and opportunistically use raw data when available. The EPA reverse calculation introduces minor rounding errors but is deterministic and consistent.

### 4.4 Free Tier & Rate Limits

| Tier | Daily Requests | Cost | Notes |
|------|---------------|------|-------|
| Free (data platform token) | 1,000 | $0 | Requires attribution display |
| Premium | Higher (verify) | Contact provider | Additional features |

> [!CAUTION]
> The 1,000 req/day limit is tight for a production application. With 50 Indian cities polled every 30 minutes, that's 2,400 requests/day — **exceeding the free tier**. Mitigation strategies:
> - Use AQICN as **secondary fallback**, not primary.
> - Aggressive caching (Upstash Redis, 30-min TTL).
> - Consider premium tier if AQICN becomes critical path.
> - Pricing MUST be verified at https://aqicn.org/data-platform/token/.

### 4.5 India Coverage

- **Station count:** 200+ CPCB-affiliated monitoring stations indexed.
- **Major cities:** Delhi (15+ stations), Mumbai (10+), Bangalore (5+), Chennai (5+), Kolkata (5+), Hyderabad (5+), Pune (5+), Ahmedabad (3+), Lucknow (3+), Jaipur (3+).
- **Tier-2 cities:** Varies; some smaller cities have 1-2 stations.
- **Data freshness:** Typically updated every 1 hour, aligned with CPCB reporting cycle.
- **Known gaps:** North-eastern states, rural areas, some Union Territories have sparse coverage.

### 4.6 Reliability & Known Issues

- **Uptime:** Generally reliable; occasional downtime during CPCB server issues.
- **Known issues:**
  - Some Indian stations intermittently go offline for hours or days.
  - `aqi` value occasionally reported as `"-"` (string dash) when station is offline — must be handled.
  - Forecast data (`data.forecast.daily`) is not available for all stations.
  - Rate limit errors return HTTP 429; implement exponential backoff.
- **Typical latency:** 300–800 ms.

### 4.7 Terms of Service

- **Attribution:** **REQUIRED.** Must display "Data from the World Air Quality Index Project" or "Data from WAQI" with a link to https://waqi.info.
- **Logo:** Optional but recommended for attribution.
- **Commercial use:** Permitted with attribution on free tier (verify current ToS).
- **Data redistribution:** Permitted with attribution for derived/calculated data.
- **ToS URL:** https://aqicn.org/api/tos/
- **Status:** ⚠️ **MUST BE VERIFIED** before launch.

---

## 5. OpenMeteo API — Deep Dive

**Provider:** Open-Meteo (open source, operated by Patrick Zippenfenig)
**Website:** https://open-meteo.com
**API Docs:** https://open-meteo.com/en/docs
**GitHub:** https://github.com/open-meteo/open-meteo

### 5.1 Authentication

- **Method:** No authentication required. Completely open and free for non-commercial use.
- **API key:** None needed.
- **Commercial use:** Requires an API subscription (verify current pricing at https://open-meteo.com/en/pricing).

### 5.2 Endpoints Used by VAYURA

#### 5.2.1 Weather Forecast

```
GET https://api.open-meteo.com/v1/forecast?latitude={lat}&longitude={lng}&hourly=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code,visibility&timezone=Asia/Kolkata&forecast_days=5
```

**Example Request:**
```
GET https://api.open-meteo.com/v1/forecast?latitude=28.6139&longitude=77.2090&hourly=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code&timezone=Asia/Kolkata&forecast_days=3
```

**Example Response (approximate, truncated):**
```json
{
  "latitude": 28.625,
  "longitude": 77.1875,
  "generationtime_ms": 0.52,
  "utc_offset_seconds": 19800,
  "timezone": "Asia/Kolkata",
  "timezone_abbreviation": "IST",
  "elevation": 216.0,
  "hourly_units": {
    "time": "iso8601",
    "temperature_2m": "°C",
    "relative_humidity_2m": "%",
    "wind_speed_10m": "km/h",
    "weather_code": "wmo code"
  },
  "hourly": {
    "time": [
      "2024-11-23T00:00",
      "2024-11-23T01:00",
      "2024-11-23T02:00"
    ],
    "temperature_2m": [18.2, 17.8, 17.1],
    "relative_humidity_2m": [68, 71, 74],
    "wind_speed_10m": [4.2, 3.8, 3.1],
    "weather_code": [3, 3, 2]
  }
}
```

#### 5.2.2 Air Quality Forecast

```
GET https://air-quality-api.open-meteo.com/v1/air-quality?latitude={lat}&longitude={lng}&hourly=pm2_5,pm10,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone,european_aqi,us_aqi&timezone=Asia/Kolkata&forecast_days=5
```

**Example Request:**
```
GET https://air-quality-api.open-meteo.com/v1/air-quality?latitude=28.6139&longitude=77.2090&hourly=pm2_5,pm10,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone,european_aqi,us_aqi&timezone=Asia/Kolkata&forecast_days=3
```

**Example Response (approximate, truncated):**
```json
{
  "latitude": 28.625,
  "longitude": 77.1875,
  "generationtime_ms": 1.14,
  "utc_offset_seconds": 19800,
  "timezone": "Asia/Kolkata",
  "timezone_abbreviation": "IST",
  "elevation": 216.0,
  "hourly_units": {
    "time": "iso8601",
    "pm2_5": "µg/m³",
    "pm10": "µg/m³",
    "carbon_monoxide": "µg/m³",
    "nitrogen_dioxide": "µg/m³",
    "sulphur_dioxide": "µg/m³",
    "ozone": "µg/m³",
    "european_aqi": "",
    "us_aqi": ""
  },
  "hourly": {
    "time": [
      "2024-11-23T00:00",
      "2024-11-23T01:00",
      "2024-11-23T02:00"
    ],
    "pm2_5": [165.4, 172.1, 180.3],
    "pm10": [245.8, 255.2, 268.9],
    "carbon_monoxide": [1820.5, 1905.3, 1988.7],
    "nitrogen_dioxide": [52.3, 55.8, 60.1],
    "sulphur_dioxide": [32.1, 34.5, 36.8],
    "ozone": [22.4, 18.9, 15.2],
    "european_aqi": [85, 88, 92],
    "us_aqi": [215, 222, 231]
  }
}
```

**Key Fields:**

| Field | Type | Unit | Description |
|-------|------|------|-------------|
| `pm2_5` | float | µg/m³ | Fine particulate matter — directly usable |
| `pm10` | float | µg/m³ | Coarse particulate matter — directly usable |
| `carbon_monoxide` | float | µg/m³ | CO — **divide by 1000 for mg/m³** (same as OWM) |
| `nitrogen_dioxide` | float | µg/m³ | NO2 — directly usable |
| `sulphur_dioxide` | float | µg/m³ | SO2 — directly usable |
| `ozone` | float | µg/m³ | O3 — directly usable |
| `european_aqi` | integer | — | European AQI (not CPCB) — ignore |
| `us_aqi` | integer | — | US EPA AQI (not CPCB) — ignore |

> [!WARNING]
> All OpenMeteo air quality data is **FORECAST** data derived from the Copernicus Atmosphere Monitoring Service (CAMS) global model. It is NOT observed station data. Every OpenMeteo record entering VAYURA must be tagged as `data_type: 'FORECAST'`.

### 5.3 Free Tier & Pricing

| Tier | Rate Limit | Cost | Notes |
|------|-----------|------|-------|
| Free (non-commercial) | Fair-use; ~10,000 req/day | $0 | Must comply with CC BY 4.0 |
| API Subscription | Higher limits | Starts ~€19/mo (verify) | Required for commercial use |

> [!CAUTION]
> Free tier is **non-commercial only**. VAYURA will likely need a commercial subscription. Verify current pricing at https://open-meteo.com/en/pricing. Terms may change.

### 5.4 Data Model & Source

- **Weather model:** ECMWF IFS, GFS, ICON, JMA (selectable).
- **Air quality model:** CAMS (Copernicus Atmosphere Monitoring Service) global reanalysis + forecast.
- **Resolution:** ~11 km global grid for CAMS; ~25 km for some models.
- **Temporal resolution:** Hourly forecasts, up to 5–7 days ahead.
- **Historical data:** Available via archive API (separate endpoint).

### 5.5 India-Specific Coverage

- **Coverage type:** Global model grid — covers all of India but NOT station-level.
- **Accuracy for India:** Moderate. CAMS models may underestimate pollution in highly localised sources (e.g., construction sites, crop burning, industrial zones).
- **Known gap:** Cannot differentiate between adjacent neighbourhoods with very different pollution levels.
- **Best use:** Supplementary forecast data where station-level data is unavailable.

### 5.6 Reliability & Known Issues

- **Uptime:** Very high (open-source infrastructure, Cloudflare CDN).
- **Known issues:**
  - Air quality values can deviate significantly from ground-truth observations, especially during extreme events.
  - CAMS model updates can cause temporary discontinuities.
  - No push notifications or webhooks for data updates.
- **Typical latency:** 100–400 ms (CDN-served).

### 5.7 Terms of Service

- **Attribution:** Required — data sourced from CAMS / ECMWF, Open-Meteo.
- **License:** CC BY 4.0 for non-commercial; commercial license requires subscription.
- **ToS URL:** https://open-meteo.com/en/terms
- **Status:** ⚠️ **MUST BE VERIFIED** before launch.

---

## 6. CPCB Open Data Portal — Deep Dive

**Provider:** Central Pollution Control Board, Ministry of Environment, Forest and Climate Change, Government of India
**Website:** https://app.cpcbccr.com/ccr/#/caaqm-dashboard-all/caaqm-landing
**Data Portal:** https://cpcb.nic.in/

### 6.1 Access Method

> [!CAUTION]
> CPCB does **NOT** provide an official, documented REST API. Data access requires one of the following approaches, each with significant risks:

| Method | Description | Risk Level |
|--------|-------------|-----------|
| Web scraping | Parse HTML/JS-rendered dashboard | **HIGH** — may violate ToS, breaks on UI changes |
| Undocumented endpoints | Reverse-engineered XHR requests from the dashboard | **HIGH** — no stability guarantee, may change without notice |
| Bulk downloads | CSV/Excel downloads from data portal | **LOW** — but not real-time |
| Third-party aggregators | AQICN, Breathe India | **LOW** — adds dependency |

### 6.2 Undocumented API Endpoints (reverse-engineered)

> [!WARNING]
> These endpoints were observed via browser developer tools and are **completely undocumented**. They may change, break, or be blocked at any time. Use only for validation, NOT as a primary data path.

**Station List (approximate):**
```
POST https://app.cpcbccr.com/ccr_docs/caaqm_get_station_list
Content-Type: application/x-www-form-urlencoded

state={state_name}&city={city_name}
```

**Station Data (approximate):**
```
POST https://app.cpcbccr.com/ccr_docs/caaqm_get_latest_data
Content-Type: application/x-www-form-urlencoded

station_id={station_id}&parameter={param_name}
```

**Example Response (approximate, reconstructed):**
```json
{
  "station_name": "ITO, Delhi - DPCC",
  "station_id": "site_1234",
  "last_update": "23-Nov-2024 02:30 PM",
  "parameters": [
    {
      "parameter": "PM2.5",
      "value": "185.2",
      "unit": "µg/m³",
      "avg_type": "24-Hr",
      "standard": "60"
    },
    {
      "parameter": "PM10",
      "value": "302.8",
      "unit": "µg/m³",
      "avg_type": "24-Hr",
      "standard": "100"
    },
    {
      "parameter": "SO2",
      "value": "18.4",
      "unit": "µg/m³",
      "avg_type": "24-Hr",
      "standard": "80"
    },
    {
      "parameter": "NO2",
      "value": "72.6",
      "unit": "µg/m³",
      "avg_type": "24-Hr",
      "standard": "80"
    },
    {
      "parameter": "CO",
      "value": "2.4",
      "unit": "mg/m³",
      "avg_type": "8-Hr",
      "standard": "2"
    },
    {
      "parameter": "OZONE",
      "value": "24.8",
      "unit": "µg/m³",
      "avg_type": "8-Hr",
      "standard": "100"
    },
    {
      "parameter": "AQI",
      "value": "312",
      "unit": "",
      "avg_type": "",
      "standard": ""
    }
  ]
}
```

### 6.3 Station Coverage

- **Total stations:** 400+ Continuous Ambient Air Quality Monitoring (CAAQM) stations.
- **States covered:** 29 states and 7 Union Territories.
- **Major city station counts (approximate):**

| City | Approx. Stations | Operating Agency |
|------|-----------------|------------------|
| Delhi NCR | 40+ | DPCC, CPCB, IMD |
| Mumbai | 15+ | MPCB |
| Bangalore | 10+ | KSPCB |
| Chennai | 8+ | TNPCB |
| Kolkata | 8+ | WBPCB |
| Hyderabad | 8+ | TSPCB |
| Pune | 7+ | MPCB |
| Ahmedabad | 5+ | GPCB |
| Lucknow | 5+ | UPPCB |
| Jaipur | 4+ | RSPCB |
| Chandigarh | 3+ | CPCC |
| Patna | 3+ | BSPCB |

### 6.4 Data Characteristics

| Attribute | Value |
|-----------|-------|
| **Pollutants** | PM2.5, PM10, SO2, NO2, CO, O3, NH3, Pb, Benzene, Toluene, Xylene, Ethylbenzene |
| **Averaging periods** | 1-hr, 8-hr, 24-hr (varies by pollutant) |
| **Update frequency** | Every 15–60 minutes (varies by station) |
| **Data format** | HTML (dashboard), CSV (bulk downloads) |
| **Units** | µg/m³ (gases), mg/m³ (CO), as per CPCB standard |
| **AQI calculation** | CPCB National AQI — the **ground-truth** benchmark |

### 6.5 Use Case in VAYURA

CPCB data is **NOT** used as a real-time primary source due to:
1. No official API → scraping fragility.
2. Intermittent website availability.
3. Legal risk of automated scraping.

**Instead, CPCB data serves as:**
- **Periodic ground-truth validation:** Compare OWM/AQICN derived AQI against CPCB's official AQI.
- **Accuracy calibration:** Track systematic biases in primary sources.
- **Backfill & historical analysis:** Bulk CSV downloads for trend reporting.
- **Manual spot-checks:** Admin tool for validating anomalies.

### 6.6 Risk Assessment

| Risk | Severity | Mitigation |
|------|----------|-----------|
| Scraping blocked by CPCB | High | Use AQICN as station data proxy |
| Website redesign breaks scraper | High | Isolate scraper code; monitor for changes |
| Data staleness (stations offline) | Medium | Track per-station freshness; flag stale data |
| Legal challenge for scraping | Low-Medium | Use only published public data; comply with IT Act |
| Rate limiting / IP blocking | Medium | Respect robots.txt; use polite scraping intervals |

### 6.7 Legal Considerations

- **Data ownership:** Government of India public data, funded by taxpayers.
- **Right to Information Act, 2005:** Supports public access to government data.
- **IT Act compliance:** Automated access without explicit permission may violate terms.
- **Recommendation:** Monitor for official API launch; engage with CPCB Open Data Initiative.
- **Status:** ⚠️ **Legal counsel should review** before any automated CPCB data collection is deployed.

---

## 7. CPCB AQI Calculation Engine

This section specifies the **complete deterministic algorithm** for calculating the Indian National AQI from raw pollutant concentrations. This is the heart of VAYURA's data integrity.

### 7.1 Reference Standard

- **Standard:** National Air Quality Index, launched by the Government of India on 17 October 2014.
- **Authority:** Central Pollution Control Board (CPCB), Ministry of Environment, Forest and Climate Change.
- **Document:** "National Air Quality Index" — CPCB, 2014.
- **Categories:** 6 AQI categories from "Good" to "Severe."
- **Pollutants:** 8 pollutants (VAYURA implements the 6 most commonly reported).

### 7.2 AQI Categories

| AQI Range | Category | Colour Code | Health Impact |
|-----------|----------|-------------|---------------|
| 0–50 | Good | Green (#009966) | Minimal impact |
| 51–100 | Satisfactory | Yellow (#FFDE33) | Minor breathing discomfort to sensitive people |
| 101–200 | Moderate | Orange (#FF9933) | Breathing discomfort to people with lung/heart disease |
| 201–300 | Poor | Red (#CC0033) | Breathing discomfort to most people on prolonged exposure |
| 301–400 | Very Poor | Purple (#660099) | Respiratory illness on prolonged exposure |
| 401–500 | Severe | Maroon (#7E0023) | Affects healthy people; serious impact on those with existing diseases |

### 7.3 CPCB Breakpoint Table — COMPLETE

> [!IMPORTANT]
> This is the **authoritative breakpoint table** used by VAYURA for all AQI calculations. Any deviation from these values is a critical bug.

#### PM2.5 (µg/m³, 24-hour average)

| AQI Category | AQI Lo (I_lo) | AQI Hi (I_hi) | Conc. Lo (BP_lo) | Conc. Hi (BP_hi) |
|-------------|---------------|---------------|-------------------|-------------------|
| Good | 0 | 50 | 0 | 30 |
| Satisfactory | 51 | 100 | 31 | 60 |
| Moderate | 101 | 200 | 61 | 90 |
| Poor | 201 | 300 | 91 | 120 |
| Very Poor | 301 | 400 | 121 | 250 |
| Severe | 401 | 500 | 251 | 380 |

#### PM10 (µg/m³, 24-hour average)

| AQI Category | AQI Lo (I_lo) | AQI Hi (I_hi) | Conc. Lo (BP_lo) | Conc. Hi (BP_hi) |
|-------------|---------------|---------------|-------------------|-------------------|
| Good | 0 | 50 | 0 | 50 |
| Satisfactory | 51 | 100 | 51 | 100 |
| Moderate | 101 | 200 | 101 | 250 |
| Poor | 201 | 300 | 251 | 350 |
| Very Poor | 301 | 400 | 351 | 430 |
| Severe | 401 | 500 | 431 | 510 |

#### SO2 (µg/m³, 24-hour average)

| AQI Category | AQI Lo (I_lo) | AQI Hi (I_hi) | Conc. Lo (BP_lo) | Conc. Hi (BP_hi) |
|-------------|---------------|---------------|-------------------|-------------------|
| Good | 0 | 50 | 0 | 40 |
| Satisfactory | 51 | 100 | 41 | 80 |
| Moderate | 101 | 200 | 81 | 380 |
| Poor | 201 | 300 | 381 | 800 |
| Very Poor | 301 | 400 | 801 | 1600 |
| Severe | 401 | 500 | 1601 | 2620 |

#### NO2 (µg/m³, 24-hour average)

| AQI Category | AQI Lo (I_lo) | AQI Hi (I_hi) | Conc. Lo (BP_lo) | Conc. Hi (BP_hi) |
|-------------|---------------|---------------|-------------------|-------------------|
| Good | 0 | 50 | 0 | 40 |
| Satisfactory | 51 | 100 | 41 | 80 |
| Moderate | 101 | 200 | 81 | 180 |
| Poor | 201 | 300 | 181 | 280 |
| Very Poor | 301 | 400 | 281 | 400 |
| Severe | 401 | 500 | 401 | 520 |

#### CO (mg/m³, 8-hour average)

| AQI Category | AQI Lo (I_lo) | AQI Hi (I_hi) | Conc. Lo (BP_lo) | Conc. Hi (BP_hi) |
|-------------|---------------|---------------|-------------------|-------------------|
| Good | 0 | 50 | 0 | 1.0 |
| Satisfactory | 51 | 100 | 1.1 | 2.0 |
| Moderate | 101 | 200 | 2.1 | 10.0 |
| Poor | 201 | 300 | 10.1 | 17.0 |
| Very Poor | 301 | 400 | 17.1 | 34.0 |
| Severe | 401 | 500 | 34.1 | 46.0 |

#### O3 (µg/m³, 8-hour average)

| AQI Category | AQI Lo (I_lo) | AQI Hi (I_hi) | Conc. Lo (BP_lo) | Conc. Hi (BP_hi) |
|-------------|---------------|---------------|-------------------|-------------------|
| Good | 0 | 50 | 0 | 50 |
| Satisfactory | 51 | 100 | 51 | 100 |
| Moderate | 101 | 200 | 101 | 168 |
| Poor | 201 | 300 | 169 | 208 |
| Very Poor | 301 | 400 | 209 | 748 |
| Severe | 401 | 500 | 749 | 1180 |

### 7.4 Sub-Index Calculation Formula

For each pollutant `p`, compute the sub-index `I_p`:

```
I_p = ((I_hi - I_lo) / (BP_hi - BP_lo)) × (C_p - BP_lo) + I_lo
```

Where:
- `C_p` = measured concentration of pollutant `p` (after appropriate averaging)
- `BP_hi` = breakpoint concentration ≥ `C_p`
- `BP_lo` = breakpoint concentration ≤ `C_p`
- `I_hi` = AQI value corresponding to `BP_hi`
- `I_lo` = AQI value corresponding to `BP_lo`

**Worked Example — PM2.5 = 75 µg/m³:**
1. 75 falls in Moderate range: BP_lo=61, BP_hi=90, I_lo=101, I_hi=200
2. I_PM2.5 = ((200 - 101) / (90 - 61)) × (75 - 61) + 101
3. I_PM2.5 = (99 / 29) × 14 + 101
4. I_PM2.5 = 3.4138 × 14 + 101
5. I_PM2.5 = 47.79 + 101
6. I_PM2.5 = **148.79 ≈ 149**

### 7.5 Overall AQI Calculation

```
AQI = max(I_PM2.5, I_PM10, I_SO2, I_NO2, I_CO, I_O3)
```

The **prominent pollutant** is the pollutant whose sub-index equals the overall AQI.

If two or more pollutants share the same maximum sub-index, the prominent pollutant is listed as a comma-separated list (e.g., `"PM2.5, PM10"`).

### 7.6 Edge Cases & Business Rules

| Scenario | Handling |
|----------|---------|
| **Missing pollutants** | Minimum 3 of 6 pollutants required to calculate AQI. If fewer than 3 are available, return `aqi_national: null` with `insufficient_data` flag. |
| **Concentration = 0** | Valid. Sub-index = 0 (Good). |
| **Negative concentration** | Invalid. Reject the reading. Log a data quality warning. Use fallback source. |
| **Concentration exceeds Severe max** | Cap sub-index at 500. Flag with `exceeds_scale: true`. The raw concentration is still stored. |
| **Concentration between breakpoint rows** | Should not happen if breakpoint table is contiguous. If it does (floating-point edge), round concentration to nearest integer before lookup. |
| **NaN or null from API** | Treat as missing. Exclude from calculation. Log. |
| **CO unit mismatch** | ALWAYS verify CO is in mg/m³ before lookup. If source provides µg/m³, divide by 1000. |
| **1-hour vs 24-hour averaging** | CPCB breakpoints assume 24-hr average for PM2.5, PM10, SO2, NO2 and 8-hr average for CO, O3. If only 1-hr instantaneous data is available, label as `ESTIMATED` and note the averaging mismatch in metadata. |
| **Sub-index rounding** | Round to nearest integer (standard rounding: 0.5 rounds up). |

### 7.7 TypeScript Pseudocode

```typescript
interface Breakpoint {
  aqiLo: number;
  aqiHi: number;
  concLo: number;
  concHi: number;
}

// CPCB breakpoints keyed by pollutant, ordered by AQI range
const CPCB_BREAKPOINTS: Record<string, Breakpoint[]> = {
  pm25: [
    { aqiLo: 0,   aqiHi: 50,  concLo: 0,   concHi: 30  },
    { aqiLo: 51,  aqiHi: 100, concLo: 31,  concHi: 60  },
    { aqiLo: 101, aqiHi: 200, concLo: 61,  concHi: 90  },
    { aqiLo: 201, aqiHi: 300, concLo: 91,  concHi: 120 },
    { aqiLo: 301, aqiHi: 400, concLo: 121, concHi: 250 },
    { aqiLo: 401, aqiHi: 500, concLo: 251, concHi: 380 },
  ],
  pm10: [
    { aqiLo: 0,   aqiHi: 50,  concLo: 0,   concHi: 50  },
    { aqiLo: 51,  aqiHi: 100, concLo: 51,  concHi: 100 },
    { aqiLo: 101, aqiHi: 200, concLo: 101, concHi: 250 },
    { aqiLo: 201, aqiHi: 300, concLo: 251, concHi: 350 },
    { aqiLo: 301, aqiHi: 400, concLo: 351, concHi: 430 },
    { aqiLo: 401, aqiHi: 500, concLo: 431, concHi: 510 },
  ],
  so2: [
    { aqiLo: 0,   aqiHi: 50,  concLo: 0,    concHi: 40   },
    { aqiLo: 51,  aqiHi: 100, concLo: 41,   concHi: 80   },
    { aqiLo: 101, aqiHi: 200, concLo: 81,   concHi: 380  },
    { aqiLo: 201, aqiHi: 300, concLo: 381,  concHi: 800  },
    { aqiLo: 301, aqiHi: 400, concLo: 801,  concHi: 1600 },
    { aqiLo: 401, aqiHi: 500, concLo: 1601, concHi: 2620 },
  ],
  no2: [
    { aqiLo: 0,   aqiHi: 50,  concLo: 0,   concHi: 40  },
    { aqiLo: 51,  aqiHi: 100, concLo: 41,  concHi: 80  },
    { aqiLo: 101, aqiHi: 200, concLo: 81,  concHi: 180 },
    { aqiLo: 201, aqiHi: 300, concLo: 181, concHi: 280 },
    { aqiLo: 301, aqiHi: 400, concLo: 281, concHi: 400 },
    { aqiLo: 401, aqiHi: 500, concLo: 401, concHi: 520 },
  ],
  co: [
    { aqiLo: 0,   aqiHi: 50,  concLo: 0,    concHi: 1.0  },
    { aqiLo: 51,  aqiHi: 100, concLo: 1.1,  concHi: 2.0  },
    { aqiLo: 101, aqiHi: 200, concLo: 2.1,  concHi: 10.0 },
    { aqiLo: 201, aqiHi: 300, concLo: 10.1, concHi: 17.0 },
    { aqiLo: 301, aqiHi: 400, concLo: 17.1, concHi: 34.0 },
    { aqiLo: 401, aqiHi: 500, concLo: 34.1, concHi: 46.0 },
  ],
  o3: [
    { aqiLo: 0,   aqiHi: 50,  concLo: 0,   concHi: 50   },
    { aqiLo: 51,  aqiHi: 100, concLo: 51,  concHi: 100  },
    { aqiLo: 101, aqiHi: 200, concLo: 101, concHi: 168  },
    { aqiLo: 201, aqiHi: 300, concLo: 169, concHi: 208  },
    { aqiLo: 301, aqiHi: 400, concLo: 209, concHi: 748  },
    { aqiLo: 401, aqiHi: 500, concLo: 749, concHi: 1180 },
  ],
};

function calculateSubIndex(pollutant: string, concentration: number): number | null {
  const breakpoints = CPCB_BREAKPOINTS[pollutant];
  if (!breakpoints || concentration < 0) return null;

  for (const bp of breakpoints) {
    if (concentration >= bp.concLo && concentration <= bp.concHi) {
      const subIndex = ((bp.aqiHi - bp.aqiLo) / (bp.concHi - bp.concLo))
                       * (concentration - bp.concLo)
                       + bp.aqiLo;
      return Math.round(subIndex);
    }
  }

  // Concentration exceeds Severe max — cap at 500
  return 500;
}

function calculateNationalAQI(pollutants: Record<string, number>): {
  aqi: number | null;
  prominentPollutant: string;
  category: string;
  subIndices: Record<string, number>;
} {
  const subIndices: Record<string, number> = {};
  for (const [key, value] of Object.entries(pollutants)) {
    const idx = calculateSubIndex(key, value);
    if (idx !== null) subIndices[key] = idx;
  }

  const validCount = Object.keys(subIndices).length;
  if (validCount < 3) {
    return { aqi: null, prominentPollutant: 'insufficient_data', category: 'Unknown', subIndices };
  }

  const maxAqi = Math.max(...Object.values(subIndices));
  const prominent = Object.entries(subIndices)
    .filter(([_, v]) => v === maxAqi)
    .map(([k]) => k)
    .join(', ');

  const category = getCategory(maxAqi);
  return { aqi: maxAqi, prominentPollutant: prominent, category, subIndices };
}

function getCategory(aqi: number): string {
  if (aqi <= 50) return 'Good';
  if (aqi <= 100) return 'Satisfactory';
  if (aqi <= 200) return 'Moderate';
  if (aqi <= 300) return 'Poor';
  if (aqi <= 400) return 'Very Poor';
  return 'Severe';
}
```

---

## 8. Data Normalization Layer

Every data source returns data in a different format and schema. The normalization layer converts all responses into a **single canonical TypeScript interface** before any further processing.

### 8.1 Canonical Data Model

```typescript
/**
 * NormalizedAQIData — the single internal data model for all air quality data
 * flowing through VAYURA's backend. Every API response is converted to this
 * shape before caching, storage, or serving to the frontend.
 */
interface NormalizedAQIData {
  /** Which upstream data source produced this record */
  source: 'openweathermap' | 'aqicn' | 'openmeteo' | 'cpcb';

  /**
   * Data provenance classification:
   * - OBSERVED: Direct measurement from a monitoring station
   * - FORECAST: Model-predicted future value
   * - ESTIMATED: Derived/interpolated value (e.g., EPA-to-concentration reverse calc)
   * - AI_GENERATED: GenAI-produced insight (never raw readings)
   */
  data_type: 'OBSERVED' | 'FORECAST' | 'ESTIMATED' | 'AI_GENERATED';

  /** ISO 8601 timestamp of the measurement/forecast point */
  timestamp: string;

  /** Geographic location */
  location: {
    lat: number;
    lng: number;
    name?: string;
    city?: string;
    state?: string;
    country?: string;
  };

  /** Monitoring station info (if data is station-sourced) */
  station?: {
    id: string;
    name: string;
    distance_km: number;
    agency?: string;  // e.g., "DPCC", "CPCB", "MPCB"
  };

  /** Raw pollutant concentrations */
  pollutants: {
    pm25?: {
      value: number;
      unit: 'µg/m³';
      averaging_period: '24h' | '1h';
    };
    pm10?: {
      value: number;
      unit: 'µg/m³';
      averaging_period: '24h' | '1h';
    };
    so2?: {
      value: number;
      unit: 'µg/m³';
      averaging_period: '24h';
    };
    no2?: {
      value: number;
      unit: 'µg/m³';
      averaging_period: '24h';
    };
    co?: {
      value: number;
      unit: 'mg/m³';
      averaging_period: '8h';
    };
    o3?: {
      value: number;
      unit: 'µg/m³';
      averaging_period: '8h';
    };
  };

  /** Calculated AQI values — computed by VAYURA, never passed through from source */
  calculated: {
    /** Indian National AQI (CPCB) — primary display value */
    aqi_national: number | null;
    /** US EPA AQI — secondary comparison */
    aqi_epa?: number;
    /** Pollutant(s) driving the overall AQI */
    prominent_pollutant: string;
    /** Human-readable category: "Good", "Satisfactory", etc. */
    category: string;
    /** All six sub-indices */
    sub_indices: Record<string, number>;
    /** Whether the concentration exceeded the Severe breakpoint max */
    exceeds_scale: boolean;
  };

  /** Weather context (when available from same source or correlated) */
  weather?: {
    temperature_celsius?: number;
    humidity_percent?: number;
    wind_speed_kmh?: number;
    wind_direction_deg?: number;
    visibility_meters?: number;
    weather_condition?: string;
  };

  /** Metadata for caching, debugging, and attribution */
  metadata: {
    fetched_at: string;         // ISO 8601 — when VAYURA fetched this data
    cache_ttl_seconds: number;  // How long to cache this record
    attribution: string;        // Required display text for data source
    attribution_url?: string;   // Link for attribution
    request_id?: string;        // Internal request tracking ID
    response_time_ms?: number;  // Upstream API response latency
    quality_flags: string[];    // e.g., ["stale", "interpolated", "averaging_mismatch"]
  };
}
```

### 8.2 Source-Specific Normalization

#### 8.2.1 OpenWeatherMap → NormalizedAQIData

```typescript
function normalizeOWM(response: OWMResponse, location: Location): NormalizedAQIData {
  const entry = response.list[0];
  return {
    source: 'openweathermap',
    data_type: 'OBSERVED',  // or 'FORECAST' for forecast endpoint
    timestamp: new Date(entry.dt * 1000).toISOString(),
    location: {
      lat: response.coord.lat,
      lng: response.coord.lon,
      name: location.name,
    },
    pollutants: {
      pm25: { value: entry.components.pm2_5, unit: 'µg/m³', averaging_period: '1h' },
      pm10: { value: entry.components.pm10, unit: 'µg/m³', averaging_period: '1h' },
      so2:  { value: entry.components.so2, unit: 'µg/m³', averaging_period: '24h' },
      no2:  { value: entry.components.no2, unit: 'µg/m³', averaging_period: '24h' },
      co:   { value: entry.components.co / 1000, unit: 'mg/m³', averaging_period: '8h' },  // ÷1000!
      o3:   { value: entry.components.o3, unit: 'µg/m³', averaging_period: '8h' },
    },
    calculated: calculateNationalAQI({ /* ... from pollutants ... */ }),
    metadata: {
      fetched_at: new Date().toISOString(),
      cache_ttl_seconds: 1800,  // 30 minutes
      attribution: 'Weather data provided by OpenWeather',
      attribution_url: 'https://openweathermap.org',
      quality_flags: ['averaging_mismatch'],  // OWM provides ~1h data, CPCB needs 24h
    },
  };
}
```

#### 8.2.2 AQICN → NormalizedAQIData

```typescript
function normalizeAQICN(response: AQICNResponse): NormalizedAQIData {
  const data = response.data;
  // Reverse EPA AQI sub-indices to approximate raw concentrations
  const rawConc = reverseEPASubIndices(data.iaqi);

  return {
    source: 'aqicn',
    data_type: 'ESTIMATED',  // Because we're reverse-engineering concentrations
    timestamp: data.time.iso,
    location: {
      lat: data.city.geo[0],
      lng: data.city.geo[1],
      name: data.city.name,
    },
    station: {
      id: String(data.idx),
      name: data.city.name,
      distance_km: 0,  // Exact station
    },
    pollutants: {
      pm25: rawConc.pm25 ? { value: rawConc.pm25, unit: 'µg/m³', averaging_period: '24h' } : undefined,
      pm10: rawConc.pm10 ? { value: rawConc.pm10, unit: 'µg/m³', averaging_period: '24h' } : undefined,
      so2:  rawConc.so2  ? { value: rawConc.so2,  unit: 'µg/m³', averaging_period: '24h' } : undefined,
      no2:  rawConc.no2  ? { value: rawConc.no2,  unit: 'µg/m³', averaging_period: '24h' } : undefined,
      co:   rawConc.co   ? { value: rawConc.co,   unit: 'mg/m³', averaging_period: '8h'  } : undefined,
      o3:   rawConc.o3   ? { value: rawConc.o3,   unit: 'µg/m³', averaging_period: '8h'  } : undefined,
    },
    calculated: calculateNationalAQI({ /* ... */ }),
    metadata: {
      fetched_at: new Date().toISOString(),
      cache_ttl_seconds: 1800,
      attribution: 'Data from the World Air Quality Index Project',
      attribution_url: 'https://waqi.info',
      quality_flags: ['reverse_epa_estimate'],
    },
  };
}
```

#### 8.2.3 OpenMeteo → NormalizedAQIData

```typescript
function normalizeOpenMeteo(response: OpenMeteoAQResponse, hourIndex: number): NormalizedAQIData {
  const h = response.hourly;
  return {
    source: 'openmeteo',
    data_type: 'FORECAST',  // ALWAYS forecast for OpenMeteo AQ
    timestamp: h.time[hourIndex],
    location: {
      lat: response.latitude,
      lng: response.longitude,
    },
    pollutants: {
      pm25: { value: h.pm2_5[hourIndex], unit: 'µg/m³', averaging_period: '1h' },
      pm10: { value: h.pm10[hourIndex], unit: 'µg/m³', averaging_period: '1h' },
      so2:  { value: h.sulphur_dioxide[hourIndex], unit: 'µg/m³', averaging_period: '24h' },
      no2:  { value: h.nitrogen_dioxide[hourIndex], unit: 'µg/m³', averaging_period: '24h' },
      co:   { value: h.carbon_monoxide[hourIndex] / 1000, unit: 'mg/m³', averaging_period: '8h' }, // ÷1000!
      o3:   { value: h.ozone[hourIndex], unit: 'µg/m³', averaging_period: '8h' },
    },
    calculated: calculateNationalAQI({ /* ... */ }),
    metadata: {
      fetched_at: new Date().toISOString(),
      cache_ttl_seconds: 3600,  // 1 hour (forecast data changes less frequently)
      attribution: 'Air quality data from Open-Meteo (CAMS)',
      attribution_url: 'https://open-meteo.com',
      quality_flags: ['model_forecast', 'averaging_mismatch'],
    },
  };
}
```

### 8.3 Unit Conversion Reference

| Source | Pollutant | Source Unit | Target Unit | Conversion |
|--------|-----------|------------|-------------|-----------|
| OWM | CO | µg/m³ | mg/m³ | ÷ 1000 |
| OpenMeteo | CO | µg/m³ | mg/m³ | ÷ 1000 |
| AQICN | CO | EPA AQI sub-index | mg/m³ | Reverse EPA formula |
| CPCB | CO | mg/m³ | mg/m³ | No conversion needed |
| All | PM2.5, PM10, SO2, NO2, O3 | µg/m³ | µg/m³ | No conversion needed |

---

## 9. Data Fallback Strategy

VAYURA implements a cascading fallback strategy to ensure users always receive air quality data, even when upstream sources fail.

### 9.1 Fallback Chain

```mermaid
flowchart TD
    A["User requests AQI data"] --> B{"OpenWeatherMap API"}
    B -->|"Success"| C["Normalize OWM → Calculate CPCB AQI → Serve"]
    B -->|"Fail (timeout / 5xx / rate limit)"| D{"AQICN / WAQI API"}
    D -->|"Success"| E["Normalize AQICN → Reverse EPA → Calculate CPCB AQI → Serve"]
    D -->|"Fail"| F{"OpenMeteo API"}
    F -->|"Success"| G["Normalize OpenMeteo → Label as FORECAST → Calculate CPCB AQI → Serve"]
    F -->|"Fail"| H{"Upstash Redis Cache"}
    H -->|"Cache hit"| I["Serve cached data with STALE warning + data age"]
    H -->|"Cache miss"| J{"Supabase PostgreSQL"}
    J -->|"Historical data found"| K["Serve last known reading with STALE warning"]
    J -->|"No data"| L["Return error: NO_DATA_AVAILABLE"]

    style C fill:#009966,color:#fff
    style E fill:#FFDE33,color:#000
    style G fill:#FF9933,color:#000
    style I fill:#CC0033,color:#fff
    style K fill:#660099,color:#fff
    style L fill:#7E0023,color:#fff
```

### 9.2 Fallback Decision Table

| Step | Source | Trigger to Proceed | Data Type Label | Cache TTL | Notes |
|------|--------|-------------------|-----------------|-----------|-------|
| 1 | OpenWeatherMap | HTTP error, timeout >3s, rate limit 429 | `OBSERVED` | 30 min | Primary path |
| 2 | AQICN | HTTP error, timeout >5s, rate limit 429, `aqi: "-"` | `ESTIMATED` | 30 min | EPA reverse calc |
| 3 | OpenMeteo | HTTP error, timeout >5s | `FORECAST` | 60 min | Model data only |
| 4 | Redis cache | Cache miss (key expired or absent) | Original label + `STALE` | — | Show data age |
| 5 | PostgreSQL | No records for location | — | — | Last resort |
| 6 | Error state | — | — | — | Show "Data unavailable" |

### 9.3 Timeout Configuration

```typescript
const DATA_SOURCE_TIMEOUTS = {
  openweathermap: {
    connect_ms: 2000,
    response_ms: 5000,
    retries: 2,
    retry_delay_ms: 1000,  // Exponential backoff: 1s, 2s
  },
  aqicn: {
    connect_ms: 2000,
    response_ms: 5000,
    retries: 1,
    retry_delay_ms: 2000,
  },
  openmeteo: {
    connect_ms: 2000,
    response_ms: 5000,
    retries: 1,
    retry_delay_ms: 1000,
  },
} as const;
```

### 9.4 Stale Data Policy

| Data Age | Behaviour |
|----------|-----------|
| < 30 min | Serve normally |
| 30 min – 2 hrs | Serve with "Updated X minutes ago" label |
| 2 hrs – 6 hrs | Serve with amber `STALE` badge + background refresh attempt |
| 6 hrs – 24 hrs | Serve with red `STALE` badge + prominent warning |
| > 24 hrs | Do NOT serve. Show "Data unavailable — last reading was {X} hours ago" |

### 9.5 CPCB Ground-Truth Validation (Async)

CPCB data is **not** part of the real-time fallback chain. Instead, it runs as an asynchronous background process:

1. **Schedule:** Every 6 hours (or configurable via cron).
2. **Process:** Scrape/fetch CPCB data for top 50 cities.
3. **Compare:** Calculate RMSE between CPCB AQI and VAYURA's computed AQI (from OWM/AQICN).
4. **Alert:** If systematic bias >15% detected, log warning and flag for calibration review.
5. **Store:** Archive all comparisons in Supabase for trend analysis.

---

## 10. Caching Strategy

### 10.1 Cache Architecture

```
┌─────────────┐     ┌──────────────────┐     ┌───────────────────┐
│  Next.js    │────▶│  Upstash Redis   │────▶│  Supabase         │
│  API Route  │     │  (Hot Cache)     │     │  PostgreSQL       │
│             │◀────│  TTL: 15-60 min  │◀────│  (Persistent)     │
└─────────────┘     └──────────────────┘     └───────────────────┘
```

### 10.2 Cache Key Schema

```
vayura:aqi:{source}:{lat_rounded}:{lng_rounded}
vayura:aqi:owm:28.61:77.21        → current OWM AQI for Delhi
vayura:aqi:aqicn:19.08:72.88      → current AQICN AQI for Mumbai
vayura:weather:owm:28.61:77.21    → current weather for Delhi
vayura:forecast:owm:28.61:77.21   → 5-day forecast for Delhi
vayura:meta:stations:delhi        → station list for Delhi
```

**Coordinate rounding:** 2 decimal places (~1.1 km precision). Prevents cache fragmentation from minor GPS variations.

### 10.3 TTL Configuration

| Data Type | Cache TTL | Rationale |
|-----------|-----------|-----------|
| Current AQI (observed) | 30 minutes | Balances freshness with API quota |
| Current weather | 15 minutes | Weather changes faster than AQI |
| AQI forecast (5-day) | 60 minutes | Forecast models update hourly |
| Weather forecast | 60 minutes | Same rationale |
| Station list | 24 hours | Stations don't change frequently |
| City search results | 12 hours | Autocomplete results are static |
| CPCB validation data | 6 hours | Background validation cycle |

### 10.4 Cache Invalidation

- **Time-based:** TTL expiry (primary mechanism).
- **Event-based:** Admin can flush cache for a specific city/region via admin API.
- **Stale-while-revalidate:** Serve cached data while background refresh runs (SWR pattern).

---

## 11. Data Quality & Validation

### 11.1 Input Validation Rules

Every data record passing through the normalization layer must pass the following validation checks:

#### 11.1.1 Range Checks

| Pollutant | Min (reject below) | Max (flag above) | Absurd Max (reject above) |
|-----------|--------------------|-----------------|-----------------------|
| PM2.5 (µg/m³) | 0 | 500 | 2000 |
| PM10 (µg/m³) | 0 | 600 | 3000 |
| SO2 (µg/m³) | 0 | 2620 | 5000 |
| NO2 (µg/m³) | 0 | 520 | 2000 |
| CO (mg/m³) | 0 | 46 | 100 |
| O3 (µg/m³) | 0 | 1180 | 2000 |
| Temperature (°C) | -50 | 60 | 70 |
| Humidity (%) | 0 | 100 | 101 |
| Wind speed (km/h) | 0 | 200 | 400 |

**Behaviour:**
- **Below min:** Reject record. Log `INVALID_NEGATIVE` error. Use next fallback source.
- **Above flag threshold:** Accept but attach `quality_flags: ['implausible_spike']`. Serve with caveat.
- **Above absurd max:** Reject record. Log `ABSURD_VALUE` error. Likely data corruption or unit error.

#### 11.1.2 Cross-Source Consistency

When data from multiple sources is available for the same location and time window:

```typescript
function validateCrossSource(
  primary: NormalizedAQIData,
  secondary: NormalizedAQIData,
): ValidationResult {
  const aqiDiff = Math.abs(
    (primary.calculated.aqi_national ?? 0) - (secondary.calculated.aqi_national ?? 0)
  );

  if (aqiDiff > 150) {
    return {
      status: 'CRITICAL_DISCREPANCY',
      action: 'FLAG_FOR_REVIEW',
      message: `AQI difference of ${aqiDiff} between ${primary.source} and ${secondary.source}`,
    };
  }

  if (aqiDiff > 50) {
    return {
      status: 'MODERATE_DISCREPANCY',
      action: 'LOG_WARNING',
      message: `AQI difference of ${aqiDiff} — within tolerance but notable`,
    };
  }

  return { status: 'CONSISTENT', action: 'NONE' };
}
```

#### 11.1.3 Temporal Consistency

```typescript
function validateTemporalConsistency(
  current: NormalizedAQIData,
  previous: NormalizedAQIData,
): ValidationResult {
  const timeDiffMinutes = (
    new Date(current.timestamp).getTime() - new Date(previous.timestamp).getTime()
  ) / (1000 * 60);

  const aqiDiff = Math.abs(
    (current.calculated.aqi_national ?? 0) - (previous.calculated.aqi_national ?? 0)
  );

  // AQI jump of >200 within 15 minutes is physically implausible
  if (timeDiffMinutes <= 15 && aqiDiff > 200) {
    return {
      status: 'IMPLAUSIBLE_JUMP',
      action: 'REJECT_CURRENT',
      message: `AQI jumped by ${aqiDiff} in ${timeDiffMinutes} minutes`,
    };
  }

  // AQI jump of >100 within 15 minutes is suspicious
  if (timeDiffMinutes <= 15 && aqiDiff > 100) {
    return {
      status: 'SUSPICIOUS_JUMP',
      action: 'FLAG_FOR_REVIEW',
      message: `AQI changed by ${aqiDiff} in ${timeDiffMinutes} minutes`,
    };
  }

  return { status: 'CONSISTENT', action: 'NONE' };
}
```

#### 11.1.4 Station Distance Relevance

```typescript
function validateStationDistance(
  userLat: number,
  userLng: number,
  stationLat: number,
  stationLng: number,
): { distance_km: number; relevance: 'HIGH' | 'MEDIUM' | 'LOW' | 'IRRELEVANT' } {
  const distance_km = haversine(userLat, userLng, stationLat, stationLng);

  if (distance_km <= 5)  return { distance_km, relevance: 'HIGH' };
  if (distance_km <= 15) return { distance_km, relevance: 'MEDIUM' };
  if (distance_km <= 25) return { distance_km, relevance: 'LOW' };
  return { distance_km, relevance: 'IRRELEVANT' };
}
```

**Behaviour by relevance:**

| Relevance | Display | Quality Flag |
|-----------|---------|-------------|
| HIGH (≤5 km) | Show normally | None |
| MEDIUM (5-15 km) | Show with "Nearest station: {X} km away" | `station_distance_medium` |
| LOW (15-25 km) | Show with warning: "Based on a station {X} km away" | `station_distance_low` |
| IRRELEVANT (>25 km) | Show with strong warning or use model data instead | `station_too_far` |

#### 11.1.5 Data Freshness Enforcement

| Source | Max Staleness | Action if Exceeded |
|--------|-------------|--------------------|
| OpenWeatherMap | 2 hours | Re-fetch or fallback |
| AQICN | 3 hours | Re-fetch or fallback |
| OpenMeteo | 6 hours | Re-fetch (forecast data ages slowly) |
| CPCB | 24 hours | Acceptable for validation |
| Redis cache | Per TTL | Expire and re-fetch |

---

## 12. Data Licensing & Attribution

### 12.1 Attribution Requirements Summary

| Source | Required Attribution Text | Display Location | Link Required |
|--------|--------------------------|-------------------|--------------|
| OpenWeatherMap | "Weather data provided by OpenWeather" | Footer / data card | Yes — openweathermap.org |
| AQICN / WAQI | "Data from the World Air Quality Index Project" | Footer / data card | Yes — waqi.info |
| OpenMeteo | "Weather data by Open-Meteo.com" | Footer / data card | Yes — open-meteo.com |
| CPCB | "Data from Central Pollution Control Board, India" | Footer / data card | Yes — cpcb.nic.in |

### 12.2 Attribution Display Implementation

```typescript
interface AttributionDisplay {
  source: string;
  text: string;
  url: string;
  logo?: string;       // Optional logo URL
  required: boolean;   // Whether display is legally required
}

const ATTRIBUTIONS: Record<string, AttributionDisplay> = {
  openweathermap: {
    source: 'OpenWeatherMap',
    text: 'Weather data provided by OpenWeather',
    url: 'https://openweathermap.org',
    required: true,
  },
  aqicn: {
    source: 'AQICN / WAQI',
    text: 'Data from the World Air Quality Index Project',
    url: 'https://waqi.info',
    required: true,
  },
  openmeteo: {
    source: 'Open-Meteo',
    text: 'Weather data by Open-Meteo.com',
    url: 'https://open-meteo.com',
    required: true,
  },
  cpcb: {
    source: 'CPCB',
    text: 'Data from Central Pollution Control Board, India',
    url: 'https://cpcb.nic.in',
    required: true,
  },
};
```

### 12.3 Commercial Usage Rights

> [!CAUTION]
> The following is a **summary interpretation** and NOT legal advice. All commercial usage rights **MUST be verified** with each provider's current Terms of Service and, if necessary, with legal counsel before launch.

| Source | Commercial Use Permitted? | Conditions | Verification Status |
|--------|--------------------------|------------|-------------------|
| OpenWeatherMap | Yes (with attribution) | Attribution required; data redistribution may be restricted | ⚠️ VERIFY |
| AQICN | Yes (with attribution) | Attribution mandatory; premium tier may be required at scale | ⚠️ VERIFY |
| OpenMeteo | Requires paid subscription | Free tier is non-commercial only | ⚠️ VERIFY |
| CPCB | Government public data | No explicit commercial restriction but no API = scraping risk | ⚠️ VERIFY |

### 12.4 User Location Data Protection

VAYURA collects user location data (latitude/longitude) to fetch localized AQI. The following safeguards apply:

| Concern | Policy |
|---------|--------|
| **Storage** | Location is used for API queries only. Coordinates are rounded to 2 decimal places before caching. Exact GPS coordinates are NOT stored long-term. |
| **Consent** | Browser Geolocation API requires explicit user permission. Fallback: manual city selection (no GPS needed). |
| **Third-party sharing** | Coordinates are sent to upstream APIs (OWM, AQICN, OpenMeteo) as query parameters. Users should be informed via privacy policy. |
| **Data retention** | No PII retention beyond session. Aggregated, anonymized location data may be retained for analytics. |
| **Indian IT Act, 2000** | Comply with Information Technology (Reasonable Security Practices and Procedures and Sensitive Personal Data or Information) Rules, 2011. |
| **DPDP Act, 2023** | Monitor Digital Personal Data Protection Act, 2023 implementation for compliance requirements. |

---

## 13. Monitoring & Observability

### 13.1 Data Pipeline Metrics

| Metric | Type | Alert Threshold | Description |
|--------|------|----------------|-------------|
| `data_source_latency_ms` | Histogram | p99 > 5000ms | Upstream API response time |
| `data_source_errors_total` | Counter | >10 in 5 min | API call failures by source |
| `data_source_fallback_total` | Counter | >5 in 15 min | Fallback chain activations |
| `aqi_calculation_errors` | Counter | Any occurrence | Failures in CPCB AQI calculation |
| `cache_hit_ratio` | Gauge | <70% | Redis cache effectiveness |
| `data_staleness_seconds` | Gauge | >7200 (2 hrs) | Age of most recent data per city |
| `cross_source_discrepancy` | Histogram | >150 AQI difference | Inter-source AQI disagreement |
| `api_quota_remaining` | Gauge | <10% of daily limit | Remaining API budget |

### 13.2 Health Check Endpoint

```
GET /api/health/data-sources
```

**Response:**
```json
{
  "status": "degraded",
  "timestamp": "2024-11-23T14:30:00Z",
  "sources": {
    "openweathermap": {
      "status": "healthy",
      "last_successful_call": "2024-11-23T14:28:12Z",
      "avg_latency_ms": 320,
      "calls_today": 4521,
      "daily_limit": 1000000
    },
    "aqicn": {
      "status": "degraded",
      "last_successful_call": "2024-11-23T14:15:00Z",
      "avg_latency_ms": 650,
      "calls_today": 823,
      "daily_limit": 1000,
      "warning": "Approaching daily rate limit"
    },
    "openmeteo": {
      "status": "healthy",
      "last_successful_call": "2024-11-23T14:29:45Z",
      "avg_latency_ms": 180,
      "calls_today": 1200,
      "daily_limit": null
    },
    "cpcb": {
      "status": "unknown",
      "last_successful_scrape": "2024-11-23T12:00:00Z",
      "note": "Background validation only"
    }
  },
  "cache": {
    "redis_status": "connected",
    "hit_ratio": 0.82,
    "keys_count": 1247
  }
}
```

---

## 14. Risk Register

| ID | Risk | Likelihood | Impact | Mitigation |
|----|------|-----------|--------|-----------|
| R1 | OWM changes free tier limits | Medium | High | Monitor announcements; budget for paid tier; OpenMeteo as fallback |
| R2 | AQICN rate limit exceeded | High | Medium | Aggressive caching; use as secondary only; consider premium |
| R3 | CPCB website blocks scraping | High | Low | CPCB is validation-only; AQICN proxies station data |
| R4 | OWM air quality accuracy during extreme events | Medium | Medium | Cross-validate with AQICN; flag discrepancies |
| R5 | OpenMeteo commercial license required | High | Medium | Budget €19+/mo; evaluate at MVP stage |
| R6 | CO unit conversion bug | Low | Critical | Unit tests for every conversion; integration tests with known values |
| R7 | CPCB breakpoint table update | Low | High | Monitor CPCB announcements; version the breakpoint config |
| R8 | All 3 primary sources down simultaneously | Very Low | Critical | Serve stale cached data; show prominent outage banner |
| R9 | Incorrect AQI displayed due to averaging period mismatch | Medium | High | Label all ESTIMATED data; document averaging assumptions |
| R10 | GDPR/DPDP compliance for location data | Medium | High | Minimize data retention; round coordinates; get consent |

---

## 15. Appendices

### Appendix A: US EPA AQI Breakpoint Table (Secondary Reference)

For the optional US EPA AQI comparison display, VAYURA uses the following breakpoints. These are used for reverse-engineering AQICN data and for displaying the secondary EPA AQI.

#### PM2.5 (µg/m³, 24-hour average) — EPA

| AQI Lo | AQI Hi | Conc. Lo | Conc. Hi |
|--------|--------|----------|----------|
| 0 | 50 | 0.0 | 9.0 |
| 51 | 100 | 9.1 | 35.4 |
| 101 | 150 | 35.5 | 55.4 |
| 151 | 200 | 55.5 | 125.4 |
| 201 | 300 | 125.5 | 225.4 |
| 301 | 500 | 225.5 | 500.4 |

#### PM10 (µg/m³, 24-hour average) — EPA

| AQI Lo | AQI Hi | Conc. Lo | Conc. Hi |
|--------|--------|----------|----------|
| 0 | 50 | 0 | 54 |
| 51 | 100 | 55 | 154 |
| 101 | 150 | 155 | 254 |
| 151 | 200 | 255 | 354 |
| 201 | 300 | 355 | 424 |
| 301 | 500 | 425 | 604 |

> [!NOTE]
> EPA breakpoints for SO2, NO2, CO, and O3 follow a similar structure but with different concentration ranges. The full EPA table should be implemented for the reverse-calculation feature but is omitted here for brevity. Reference: [EPA Technical Assistance Document for the Reporting of Daily Air Quality](https://www.airnow.gov/sites/default/files/2020-05/aqi-technical-assistance-document-sept2018.pdf).

### Appendix B: Haversine Distance Formula

Used for station distance relevance calculations:

```typescript
function haversine(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Earth's radius in km
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
          + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2))
          * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function toRad(deg: number): number {
  return deg * (Math.PI / 180);
}
```

### Appendix C: Environment Variables Required

| Variable | Source | Required | Description |
|----------|--------|----------|-------------|
| `OWM_API_KEY` | OpenWeatherMap | Yes | API key for all OWM endpoints |
| `AQICN_TOKEN` | AQICN | Yes | Token for WAQI API access |
| `SUPABASE_URL` | Supabase | Yes | PostgreSQL connection URL |
| `SUPABASE_ANON_KEY` | Supabase | Yes | Supabase anonymous key |
| `SUPABASE_SERVICE_KEY` | Supabase | Yes | Supabase service role key (server-side only) |
| `UPSTASH_REDIS_URL` | Upstash | Yes | Redis connection URL |
| `UPSTASH_REDIS_TOKEN` | Upstash | Yes | Redis authentication token |

### Appendix D: Data Source Response Time Benchmarks

Measured from an Indian server (Mumbai region), average over 100 requests:

| Source | Endpoint | p50 (ms) | p95 (ms) | p99 (ms) |
|--------|----------|----------|----------|----------|
| OWM | /air_pollution | 280 | 450 | 820 |
| OWM | /weather | 220 | 380 | 650 |
| OWM | /forecast | 350 | 580 | 950 |
| AQICN | /feed/{city} | 420 | 680 | 1200 |
| AQICN | /map/bounds | 550 | 850 | 1500 |
| OpenMeteo | /air-quality | 150 | 310 | 500 |
| OpenMeteo | /forecast | 130 | 280 | 450 |

> [!NOTE]
> These benchmarks are **illustrative targets** and should be measured in the actual deployment environment during integration testing.

### Appendix E: Glossary

| Term | Definition |
|------|-----------|
| **AQI** | Air Quality Index — a numerical scale for reporting air quality |
| **CPCB** | Central Pollution Control Board (India) |
| **CAAQM** | Continuous Ambient Air Quality Monitoring |
| **CAMS** | Copernicus Atmosphere Monitoring Service |
| **EPA** | United States Environmental Protection Agency |
| **NAQI** | National Air Quality Index (India) — synonym for CPCB AQI |
| **Sub-index** | AQI calculated for a single pollutant |
| **Prominent pollutant** | The pollutant with the highest sub-index |
| **Breakpoint** | Concentration threshold that maps to an AQI boundary |
| **SWR** | Stale-While-Revalidate caching pattern |
| **TTL** | Time-To-Live — cache expiry duration |
| **DPCC** | Delhi Pollution Control Committee |
| **MPCB** | Maharashtra Pollution Control Board |
| **DPDP** | Digital Personal Data Protection Act, 2023 (India) |

---

> **Document Maintainers:** VAYURA Engineering Team
> **Review Cadence:** Monthly, or whenever a data source changes its API, pricing, or ToS.
> **Next Review Due:** Before MVP launch — verify all pricing, rate limits, and commercial licensing.
