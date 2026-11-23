# VAYURA — Milestone 0.1 Audit & Validation Report

> **Project:** VAYURA — Everyday Air Intelligence  
> **Milestone:** 0.1 — Security, Framework and AQI Validation  
> **Date:** 2024-11-23  
> **Auditor:** Principal Product Architect, Senior Full-Stack Engineer, Environmental Data Specialist  
> **Status:** Completed & Formally Verified  
> **Reference Document:** CPCB National AQI Guidelines (`How_AQI_Calculated.pdf`)

---

## 1. Executive Summary

Milestone 0.1 addresses two critical architectural and domain validation requirements prior to integrating external environmental APIs:
1. **Framework Security Upgrade:** Upgraded from the vulnerable Next.js `14.2.24` to the stable, supported Next.js `16.4.6` release with React 19 (`19.3.1`), eliminating core framework vulnerabilities while preserving App Router features and Turbopack builds.
2. **Scientific CPCB NAQI Audit & Correction:** Audited the implementation against official CPCB technical documentation (`https://airquality.cpcb.gov.in/ccr_docs/How_AQI_Calculated.pdf`). Corrected the distinction between pollutant averaging windows (8h for CO/O3) and the **minimum data availability requirement (16 hours out of 24 hours for all pollutants)**.
3. **Data Quality & Physical Maximum Guard:** Refactored the 5,000 µg/m³ PM2.5 boundary guard to ensure extreme but genuine readings are retained and flagged for quality review (`SUSPICIOUS_EXTREME`) with full audit traceability rather than silently discarded.

All 43 unit tests pass with **98.16% statement coverage** and **91.12% branch coverage**, TypeScript passes with 0 errors (`tsc --noEmit`), and the production build compiles cleanly (`next build`).

---

## 2. Next.js Framework & Dependency Upgrades

### 2.1 Version Transition Matrix

| Dependency | Before (Milestone 0) | After (Milestone 0.1) | Rationale & Compatibility Notes |
| :--- | :--- | :--- | :--- |
| **`next`** | `14.2.24` (deprecated/vulnerable) | **`16.4.6`** | Patched all reported framework vulnerabilities; native Turbopack compilation. |
| **`react`** | `^18.3.1` | **`^19.0.0`** (`19.3.1`) | Aligned with Next.js 16 requirements. |
| **`react-dom`** | `^18.3.1` | **`^19.0.0`** (`19.3.1`) | Aligned with React 19. |
| **`@types/react`** | `^18.3.12` | **`^19.0.0`** (`19.3.0`) | Full React 19 JSX and hook typing. |
| **`@types/react-dom`**| `^18.3.1` | **`^19.0.0`** (`19.3.0`) | Full React 19 DOM typing. |
| **`eslint`** | `^8.57.1` | **`^9.15.0`** (`9.39.5`) | Satisfies Next.js 16 peer dependency (`>=9.0.0`). |
| **`eslint-config-next`**| `14.2.24` | **`16.4.6`** | Next.js 16 linter rules. |
| **`lucide-react`** | `^0.454.0` | **`^1.78.0`** | Supports React 19 peer dependency (`^16.5.1 \|\| ^17.0.0 \|\| ^18.0.0 \|\| ^19.0.0`). |
| **`tailwindcss`** | `^3.4.14` | `^3.4.14` (Preserved) | Fully compatible with Next 16 / React 19. |
| **`vitest`** | `^2.1.4` | `^2.1.9` (Preserved) | Fully compatible with Node v26 and TS 5.6. |

### 2.2 Configuration Adjustments
- `tsconfig.json`: Automatically updated `jsx` to `react-jsx` (Next.js React automatic runtime) and included `.next/dev/types/**/*.ts`.
- `next.config.mjs`: Fully preserved with `reactStrictMode: true` and `poweredByHeader: false`.

---

## 3. CPCB Methodology Audit & Technical Corrections

### 3.1 Averaging Period vs. Minimum Data Availability
* **Problem Identified:** In Milestone 0, `CO` and `O3` had `minMeasurementDurationHours: 6` (assuming 75% of an 8-hour window).
* **Official CPCB Rule:** According to CPCB documentation (`How_AQI_Calculated.pdf`):
  > *"A minimum of 16 hours of data is considered necessary for calculating the sub-index for each pollutant."*
* **Correction:**
  * **Averaging Period (Moving Window):** Preserved as 8h for CO and O3; 24h for PM2.5, PM10, NO2, SO2, NH3, Pb.
  * **Minimum Data Availability:** Standardized to **16 hours** across **all 8 pollutants**. If fewer than 16 hours of data are available in the daily cycle, the pollutant is disqualified from overall AQI calculation and flagged as `INSUFFICIENT_DATA_AVAILABILITY`.

### 3.2 Pollutant Sub-indices Transparency
* **Verification:** Even when overall AQI cannot be officially declared (e.g. fewer than 3 pollutants or missing particulate matter), individual pollutant sub-indices are calculated, categorized, and returned in `subIndices` so users can inspect them transparently without guessing.

### 3.3 Dominant Pollutant Identification & Tie-Breaking
* **Verification:** When multiple pollutants share the highest sub-index, all are recorded in `dominantPollutants: PollutantCode[]`, and the primary is recorded in `dominantPollutant`.

### 3.4 Upper Breakpoint Ranges & Severe Clamping
* **Verification:** Concentrations exceeding the highest defined breakpoint (Severe) are clamped to 500, setting `isClamped: true` as mandated by CPCB guidelines.

---

## 4. Data Quality & Physical Maximum Guard

### 4.1 Refactoring the 5,000 µg/m³ Guard
* **Problem Identified:** In Milestone 0, concentrations exceeding 5,000 µg/m³ for PM2.5 were returned as `null`, silently dropping the reading.
* **Correction:** Implemented a multi-tiered data quality classification:
  1. `VALID`: Concentrations within standard ambient ranges (e.g. PM2.5 $\le 1000\ \mu\text{g/m}^3$).
  2. `PLAUSIBLE_SEVERE`: High concentrations documented during extreme winter smog or biomass burning episodes ($1000 < C \le 5000\ \mu\text{g/m}^3$).
  3. `SUSPICIOUS_EXTREME`: Concentrations $> 5000\ \mu\text{g/m}^3$ (PM2.5). **Never silently discarded.** Retained with:
     - `qualityStatus: "SUSPICIOUS_EXTREME"`
     - `isExtremeValue: true`
     - `qualityNotes: "Concentration (X µg/m³) exceeds plausible physical threshold (5000 µg/m³). Retained and flagged for quality review."`
     - `hasFlaggedReadings: true` in overall AQI result.

Only mathematically impossible values (negative concentrations $< 0$, `NaN`, `Infinity`, non-numeric) are discarded.

---

## 5. Test & Coverage Results

All 43 unit tests passed:

```
 RUN  v2.1.9 D:/Vayura
      Coverage enabled with v8

 ✓ tests/unit/aqi/breakpoints.test.ts (6 tests)
 ✓ tests/unit/aqi/normalize.test.ts (18 tests)
 ✓ tests/unit/aqi/cpcb.test.ts (19 tests)

 Test Files  3 passed (3)
      Tests  43 passed (43)
   Duration  1.53s
```

### Coverage Breakdown:

| File | Statements | Branches | Functions | Lines | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `src/lib/aqi/types.ts` | **100.00%** | **100.00%** | **100.00%** | **100.00%** | ✅ PASS |
| `src/lib/aqi/breakpoints.ts` | **97.95%** | **94.73%** | **100.00%** | **97.95%** | ✅ PASS |
| `src/lib/aqi/cpcb.ts` | **97.16%** | **88.88%** | **100.00%** | **97.16%** | ✅ PASS |
| `src/lib/aqi/normalize.ts` | **98.26%** | **91.95%** | **100.00%** | **98.26%** | ✅ PASS |
| **Total** | **98.16%** | **91.12%** | **100.00%** | **98.16%** | ✅ PASS |

---

## 6. Build and Security Audit

### 6.1 TypeScript Check (`tsc --noEmit`)
* **Status:** Passed cleanly with exit code 0.

### 6.2 Production Build (`next build` on Next 16)
* **Status:** Passed cleanly with Turbopack in 5.2s (exit code 0).

### 6.3 Security Findings (`npm audit`)
- **Next.js:** The Next.js 14 vulnerability is **fully resolved** by upgrading to `16.4.6`.
- **Remaining Ecosystem Findings (11 total: 6 moderate, 2 high, 3 critical):**
  - `tinypool` / `esbuild` / `@vitest/mocker`: Transitive devDependencies of Vitest 2.1. Upgrading to Vitest 5 would introduce breaking changes to test execution; contained to local dev/test environment.
  - `zod < 4.6.6`: Advisory GHSA-mrhx-c7xc-m3w5 (oversized constrained collections memory exhaustion). Zod 4 is a major breaking change; our Zod schemas validate small, strictly bounded payloads.

---

## 7. Remaining Limitations

1. External environmental API connections (OpenWeatherMap, Open-Meteo, AQICN) remain unintegrated until Milestone 1.
2. GenAI Gemini integration is deferred to Milestone 3 as per plan.
3. Interactive UI cards, gauges, and Leaflet maps are scheduled for Milestone 2.
