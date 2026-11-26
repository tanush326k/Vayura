# VAYURA — Environmental Data Integration Log
**Milestone 1: Environmental Data Ingestion Layer**
**Date:** November 23, 2026
**Role:** Senior TypeScript Backend Engineer & Environmental Data Specialist

> **Current Production Note:** OpenAQ (`src/lib/providers/openaq.ts` and `OPENAQ_API_KEY`) was subsequently retired so the application operates cleanly without station-key setup blockers. Live air quality (`ESTIMATED`), hourly history/forecasts (`FORECAST`), weather/boundary-layer metrics, and city geocoding are served via **Open-Meteo** (`src/lib/providers/openmeteo.ts`). This log is preserved below as historical Milestone 1 context.

---

## 1. Executive Summary

Milestone 1 establishes Vayura's environmental data ingestion layer. It integrates real-world air quality observations, atmospheric chemical model forecasts, and official Indian government open data interfaces with zero synthetic data fabrication.

All ingested data strictly adheres to:
1. **Physical Ground Truth vs. Forecast Separation**: Ground observations (`OBSERVED`) and atmospheric forecasts (`FORECAST`) are strictly typed and segregated at the API and schema levels.
2. **Deterministic Indian CPCB NAQI Normalization**: All incoming pollutant measurements are canonicalized and converted to Indian standard units ($\mu\text{g/m}^3$ for particulates and gases, $\text{mg/m}^3$ for Carbon Monoxide).
3. **Transparent Data Quality Classification**: Extreme pollution values (e.g. winter smog episodes $> 1,000\ \mu\text{g/m}^3$) are retained and classified as `PLAUSIBLE_SEVERE` or `SUSPICIOUS_EXTREME` for review, while stale readings ($> 24$ hours old) are flagged as `STALE`.
4. **Resilient Bounded In-Memory Caching**: Bounded LRU caching with monotonic sequence tracking ensures memory stability and strict prevention of upstream error caching.
5. **No Endpoint Hallucination**: India Open Government Data (`data.gov.in`) adapter requires verified credentials and resource IDs, cleanly returning an unconfigured status if unverified.

---

## 2. Integrated Environmental Providers

### 2.1 OpenAQ API v3 (`src/lib/providers/openaq.ts`)
- **Base URL**: `https://api.openaq.org/v3`
- **Role**: Primary real-time physical ground station observation provider.
- **Authentication**: Optional `X-API-Key` via `OPENAQ_API_KEY` environment variable.
- **Key Methods**:
  - `getNearbyLocations(center: GeoCoordinates, radiusKm: number)`: Discovers physical monitoring stations within search radius using WGS-84 Haversine distance. Converts radius to meters as expected by OpenAQ v3.
  - `getLatestMeasurements(locationId: string)`: Fetches real-time sensor measurements, canonicalizes pollutant names (`pm25`, `pm10`, `no2`, `so2`, `co`, `o3`), validates units, and checks freshness.
- **Stale Data Guard**: If `datetime.utc` exceeds 24 hours from retrieval, `qualityStatus` is marked as `STALE`.
- **Attribution**: "OpenAQ Community Platform" under the Open Data Commons Open Database License (ODbL).

### 2.2 Open-Meteo Air Quality API (`src/lib/providers/openmeteo.ts`)
- **Base URL**: `https://air-quality-api.open-meteo.com/v1/air-quality`
- **Role**: Numerical atmospheric chemistry and transport model forecast provider.
- **Authentication**: Public non-commercial open access (no API key required).
- **Key Method**:
  - `getHourlyForecast(coords: GeoCoordinates, days: number)`: Fetches hourly forecasts for PM2.5, PM10, CO, NO2, SO2, and O3 (1–7 days).
- **Critical Unit Conversion**: Open-Meteo reports Carbon Monoxide (`carbon_monoxide`) in $\mu\text{g/m}^3$. The adapter divides by 1,000 to convert to Indian standard $\text{mg/m}^3$.
- **Strict Typing**: Payload is permanently flagged as `dataType: "FORECAST"` with explicit model disclaimer: *"Atmospheric numerical model forecast. Not a physical ground measurement."*
- **Attribution**: Open-Meteo / Copernicus Atmosphere Monitoring Service (CAMS) & ECMWF under CC BY 4.0.

### 2.3 India Open Government Data (`src/lib/providers/data-gov.ts`)
- **Base URL**: `https://api.data.gov.in/resource`
- **Role**: Official Indian Central Pollution Control Board (CPCB) and State Pollution Control Boards (SPCB) ambient air monitoring interface.
- **Architectural Policy**: Conforms to the mandate *"India Open Government Data — official Indian station data, only after verifying the actual supported API endpoint and access requirements. Do not invent endpoints."*
- **Status Verification**: Checks `DATA_GOV_IN_API_KEY` and `DATA_GOV_IN_RESOURCE_ID`. If either is missing or invalid, `getStatus()` reports `isConfigured: false` and queries return `{ status: "UNCONFIGURED" }` without issuing fake network requests.
- **Attribution**: Government Open Data License - India (GODL).

---

## 3. Unified Data Architecture & Geographic Utilities

### 3.1 Unified Schema (`src/lib/data/types.ts`)
- `UnifiedObservation`: Standardized physical observation schema containing pollutant code, concentration, CPCB standard unit, source provider, station coordinates, measurement timestamp, retrieval timestamp, data type (`OBSERVED`), averaging period, quality status (`VALID`, `PLAUSIBLE_SEVERE`, `SUSPICIOUS_EXTREME`, `STALE`), and licensing attribution.
- `StationMetadata`: Standardized station metadata with geographic coordinates, distance in km, city, state, country, monitored pollutants, and last updated timestamp.
- `HourlyForecastEntry` & `UnifiedForecastResponse`: Timeseries forecast schema strictly typed with `dataType: "FORECAST"`.
- Query Validation Schemas:
  - `StationsQuerySchema`: Validates `lat` ($-90$ to $90$), `lon` ($-180$ to $180$), `radius` ($0$ to $100$ km, default $25$).
  - `AirQualityQuerySchema`: Requires either `stationId` or both `lat` and `lon`.
  - `ForecastQuerySchema`: Validates `lat`, `lon`, and `days` ($1$ to $7$, default $2$).

### 3.2 Geographic Utilities (`src/lib/data/geo.ts`)
- Coordinate validity checking with finite number and range boundaries.
- **Haversine Distance**: Computes great-circle distance on WGS-84 sphere ($R = 6,371\text{ km}$) with bounding checks and floating-point clamping.
- **Bounding Box Calculation**: Derives coordinate bounds for spatial queries, handling boundary conditions near the poles.
- **Proximity Sorting**: Orders stations in ascending order of distance from the user's location.

---

## 4. Bounded In-Memory TTL Cache (`src/lib/cache/cache-manager.ts`)

### 4.1 Design & Capabilities
- **Bounded Capacity**: Default maximum entries ($500$) prevents memory exhaustion on Vercel serverless lambdas and Node.js runtimes.
- **Monotonic Sequence LRU**: Includes an atomic sequence counter (`accessSeq`) ensuring deterministic Least-Recently-Used eviction even in sub-millisecond execution loops where `Date.now()` is identical.
- **Production TTLs**:
  - Stations metadata: $24\text{ hours}$ ($86,400\text{ s}$)
  - Atmospheric model forecasts: $60\text{ minutes}$ ($3,600\text{ s}$)
  - Real-time station observations: $15\text{ minutes}$ ($900\text{ s}$)
- **Deterministic Key Generator**: Normalizes parameters alphabetically and rounds float coordinates to 3 decimal places (~$110\text{ m}$ spatial resolution) to optimize cache hit rates across nearby queries.

### 4.2 Error Non-Caching Guarantee
If an upstream provider call throws an exception (HTTP 429 rate limit, 502/504 gateway timeout, network failure), `getOrSet` lets the error reject naturally. **Failures are never cached**, allowing immediate recovery on subsequent requests.

---

## 5. API Route Handlers

| Route | Method | Query Parameters | Description |
|---|---|---|---|
| `/api/stations` | `GET` | `lat`, `lon`, `radius` (km) | Discovers nearby stations within radius, sorted by distance. |
| `/api/air-quality` | `GET` | `lat`, `lon` OR `stationId`, `radius` | Retrieves latest ground observations and computes deterministic CPCB NAQI with sub-index breakdown. |
| `/api/forecast` | `GET` | `lat`, `lon`, `days` (1-7) | Delivers hourly model forecasts, clearly segregated as `FORECAST`. |

---

## 6. Test Suites and Coverage Verification

All 9 test suites pass with zero failures:

```
Test Files  9 passed (9)
     Tests  96 passed (96)

Coverage Summary:
- Statements: 98.65%
- Branches:   87.23%
- Functions:  100.00%
- Lines:      98.65%
```

### Breakdown by Module:
- `src/lib/aqi/breakpoints.ts`: 97.95% statements, 95% branches
- `src/lib/aqi/cpcb.ts`: 97.16% statements, 92.53% branches
- `src/lib/aqi/normalize.ts`: 98.26% statements, 92.92% branches
- `src/lib/aqi/types.ts`: 100% statements, 100% branches
- `src/lib/cache/cache-manager.ts`: 97.14% statements, 97.72% branches
- `src/lib/data/geo.ts`: 100% statements, 96.96% branches
- `src/lib/data/types.ts`: 100% statements, 100% branches
- `src/lib/providers/data-gov.ts`: 97.58% statements, 68.08% branches
- `src/lib/providers/openaq.ts`: 100% statements, 66% branches
- `src/lib/providers/openmeteo.ts`: 100% statements, 90% branches

Production build verification passed (`next build` compiled successfully in 3.8s, Turbopack, dynamic route generation verified).
