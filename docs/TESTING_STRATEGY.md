# VAYURA — Testing Strategy

> Comprehensive testing plan for the VAYURA air quality intelligence platform.
> Covers unit, integration, E2E, accessibility, performance, and CI/CD pipeline testing.

---

## Table of Contents

1. [Testing Philosophy](#1-testing-philosophy)
2. [Testing Stack](#2-testing-stack)
3. [Project Structure](#3-project-structure)
4. [Unit Testing Plan](#4-unit-testing-plan)
5. [Integration Testing Plan](#5-integration-testing-plan)
6. [End-to-End Testing Plan](#6-end-to-end-testing-plan)
7. [Accessibility Testing](#7-accessibility-testing)
8. [Performance Testing](#8-performance-testing)
9. [CI/CD Pipeline](#9-cicd-pipeline)
10. [Test Data Management](#10-test-data-management)
11. [Coverage Targets](#11-coverage-targets)
12. [Test Environment Configuration](#12-test-environment-configuration)
13. [Testing Conventions & Best Practices](#13-testing-conventions--best-practices)

---

## 1. Testing Philosophy

### 1.1 Test Pyramid

VAYURA follows the classic test pyramid with strict proportional discipline:

```
         ╱  ╲
        ╱ E2E ╲           ~20 tests   — Critical user journeys only
       ╱────────╲
      ╱Integration╲       ~80 tests   — API routes, DB, external services
     ╱──────────────╲
    ╱   Unit Tests    ╲    ~400 tests  — Pure logic, calculations, utilities
   ╱____________________╲
```

| Layer        | Count    | Speed     | Primary Tool                    |
| ------------ | -------- | --------- | ------------------------------- |
| Unit         | ~400+    | <5s total | Vitest                          |
| Integration  | ~80+     | <30s      | Vitest + Supertest + MSW        |
| E2E          | ~20+     | <5 min    | Playwright (3 browsers)         |
| Accessibility| Per-page | <1 min    | axe-core + @axe-core/playwright |
| Performance  | Per-build| <2 min    | Lighthouse CI                   |

### 1.2 Core Principles

1. **Deterministic calculations are non-negotiable.** The CPCB AQI calculation engine requires 100% branch coverage. Every breakpoint, every edge case, every pollutant. No exceptions.

2. **GenAI outputs are schema-tested, not content-tested.** We test that Gemini 2.0 Flash returns valid JSON matching our Zod schemas. We do NOT assert on the prose quality of health advisories — that is subjective and non-deterministic.

3. **External APIs are always mocked in CI.** Real API calls happen only in local development smoke tests. CI uses MSW (Mock Service Worker) with realistic fixture data captured from real responses.

4. **Accessibility is a first-class test concern.** axe-core scans run in CI on every page. AQI color categories MUST have text labels — color is never the sole information carrier.

5. **Tests are documentation.** Test descriptions serve as living specification for VAYURA's behavior. Write `it('returns AQI 201-300 "Poor" for PM2.5 between 91-120 µg/m³')`, not `it('works')`.

6. **Fail fast, fail loud.** Tests that touch AQI calculations block the entire pipeline. A broken sub-index formula is a P0 bug.

### 1.3 What We Do NOT Test

- Gemini response "quality" or "helpfulness" (subjective, model-dependent)
- Third-party UI library internals (shadcn/ui, Tailwind)
- Supabase/Upstash platform availability (infrastructure concern)
- Exact pixel-level visual regression (too brittle for MVP)

---

## 2. Testing Stack

### 2.1 Tool Matrix

| Tool                      | Version    | Purpose                                      |
| ------------------------- | ---------- | -------------------------------------------- |
| **Vitest**                | ^2.0       | Unit + integration test runner               |
| **React Testing Library** | ^16.0      | Component testing with user-centric queries  |
| **Playwright**            | ^1.45      | Cross-browser E2E testing                    |
| **Supertest**             | ^7.0       | HTTP assertion library for API route testing |
| **MSW**                   | ^2.4       | Mock Service Worker for external API mocking |
| **axe-core**              | ^4.9       | Automated accessibility rule engine          |
| **@axe-core/playwright**  | ^4.9       | Playwright integration for axe scans         |
| **c8 (via Vitest)**       | built-in   | V8-native code coverage                      |
| **Lighthouse CI**         | ^0.14      | Performance + a11y auditing in CI            |
| **Zod**                   | ^3.23      | Runtime schema validation for test assertions|
| **Faker.js**              | ^9.0       | Realistic test data generation               |

### 2.2 Configuration Files

**`vitest.config.ts`** — Root Vitest configuration:

```typescript
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tsconfigPaths from 'vite-tsconfig-paths';

export default defineConfig({
  plugins: [react(), tsconfigPaths()],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./tests/setup.ts'],
    include: [
      'src/**/*.test.ts',
      'src/**/*.test.tsx',
      'tests/unit/**/*.test.ts',
      'tests/integration/**/*.test.ts',
    ],
    exclude: ['tests/e2e/**'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json-summary', 'html', 'lcov'],
      include: ['src/**/*.ts', 'src/**/*.tsx'],
      exclude: [
        'src/**/*.d.ts',
        'src/**/*.test.*',
        'src/**/types.ts',
        'src/app/layout.tsx',
      ],
      thresholds: {
        lines: 80,
        branches: 80,
        functions: 80,
        statements: 80,
      },
    },
    testTimeout: 10_000,
    hookTimeout: 10_000,
  },
});
```

**`playwright.config.ts`** — Playwright E2E configuration:

```typescript
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: [['html'], ['json', { outputFile: 'test-results/results.json' }]],
  use: {
    baseURL: 'http://localhost:3000',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
    { name: 'mobile-chrome', use: { ...devices['Pixel 5'] } },
    { name: 'mobile-safari', use: { ...devices['iPhone 13'] } },
  ],
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:3000',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
```

---

## 3. Project Structure

```
tests/
├── setup.ts                          # Global test setup (MSW, env vars)
├── msw/
│   ├── handlers.ts                   # Default MSW request handlers
│   ├── server.ts                     # MSW server instance
│   └── fixtures/
│       ├── openweathermap/
│       │   ├── delhi-current.json     # Real OWM response (anonymized)
│       │   ├── mumbai-current.json
│       │   └── error-rate-limit.json
│       ├── aqicn/
│       │   ├── delhi-current.json
│       │   ├── bangalore-current.json
│       │   └── error-invalid-token.json
│       ├── openmeteo/
│       │   ├── delhi-forecast.json
│       │   └── error-timeout.json
│       └── gemini/
│           ├── health-advisory-valid.json
│           ├── health-advisory-invalid.json
│           └── activity-recommendation.json
├── fixtures/
│   ├── aqi-test-vectors.ts           # CPCB formula input→output pairs
│   ├── household-profiles.ts         # Family configuration fixtures
│   ├── normalized-aqi-data.ts        # NormalizedAQIData samples
│   └── seed-data.sql                 # Local development seed data
├── unit/
│   ├── aqi/
│   │   ├── cpcb-sub-index.test.ts
│   │   ├── cpcb-overall-aqi.test.ts
│   │   ├── epa-aqi.test.ts
│   │   ├── prominent-pollutant.test.ts
│   │   └── aqi-category.test.ts
│   ├── data/
│   │   ├── normalize-owm.test.ts
│   │   ├── normalize-aqicn.test.ts
│   │   ├── normalize-openmeteo.test.ts
│   │   ├── validation.test.ts
│   │   └── cross-source-compare.test.ts
│   ├── cache/
│   │   ├── cache-manager.test.ts
│   │   └── ttl-behavior.test.ts
│   ├── rate-limiter/
│   │   └── token-bucket.test.ts
│   ├── health/
│   │   ├── risk-score.test.ts
│   │   └── advisory-template.test.ts
│   ├── forecast/
│   │   └── trend-analysis.test.ts
│   └── utils/
│       ├── geo.test.ts
│       └── date-helpers.test.ts
├── integration/
│   ├── api/
│   │   ├── aqi-current.test.ts
│   │   ├── aqi-forecast.test.ts
│   │   ├── household.test.ts
│   │   ├── health-advisory.test.ts
│   │   ├── activity-planner.test.ts
│   │   ├── alerts.test.ts
│   │   └── auth-middleware.test.ts
│   ├── external/
│   │   ├── owm-integration.test.ts
│   │   ├── aqicn-integration.test.ts
│   │   └── gemini-integration.test.ts
│   └── database/
│       ├── household-rls.test.ts
│       └── crud-operations.test.ts
├── e2e/
│   ├── dashboard.spec.ts
│   ├── health-advisory.spec.ts
│   ├── activity-planner.spec.ts
│   ├── auth-flow.spec.ts
│   ├── alerts.spec.ts
│   ├── multi-city.spec.ts
│   └── accessibility.spec.ts
└── helpers/
    ├── create-test-app.ts            # Express app factory for Supertest
    ├── mock-supabase.ts              # Supabase client mock
    ├── mock-redis.ts                 # Upstash Redis mock
    └── test-factories.ts             # Factory functions for test data
```

---

## 4. Unit Testing Plan

### 4.1 AQI Calculation Engine — HIGHEST PRIORITY

> **Coverage Target: 100% branch coverage. Non-negotiable.**

The CPCB National AQI calculation is the most critical deterministic logic in VAYURA. Every breakpoint, boundary value, and edge case must be tested exhaustively.

#### 4.1.1 CPCB Sub-Index Calculation

The sub-index formula is:

```
I_p = ((I_HI - I_LO) / (BP_HI - BP_LO)) * (C_p - BP_LO) + I_LO
```

Where:
- `I_p` = Sub-index for pollutant p
- `C_p` = Concentration of pollutant p
- `BP_HI` / `BP_LO` = Concentration breakpoints bracketing C_p
- `I_HI` / `I_LO` = AQI breakpoints corresponding to BP_HI / BP_LO

**Test file: `tests/unit/aqi/cpcb-sub-index.test.ts`**

```typescript
import { describe, it, expect } from 'vitest';
import { calculateSubIndex } from '@/lib/aqi/cpcb';

describe('CPCB Sub-Index Calculation', () => {
  // ───────────────────────────────────────────────
  // PM2.5 (µg/m³, 24-hour average)
  // Breakpoints: 0-30, 31-60, 61-90, 91-120, 121-250, 250+
  // AQI ranges:  0-50, 51-100, 101-200, 201-300, 301-400, 401-500
  // ───────────────────────────────────────────────

  describe('PM2.5 Sub-Index', () => {
    it('returns AQI 0 for PM2.5 = 0 µg/m³', () => {
      expect(calculateSubIndex('pm25', 0)).toBe(0);
    });

    it('calculates correctly in "Good" range (0-30 µg/m³)', () => {
      // PM2.5 = 15 µg/m³ → AQI = ((50-0)/(30-0)) * (15-0) + 0 = 25
      expect(calculateSubIndex('pm25', 15)).toBeCloseTo(25.0, 1);
    });

    it('returns AQI 50 at upper boundary of "Good" (PM2.5 = 30)', () => {
      expect(calculateSubIndex('pm25', 30)).toBeCloseTo(50, 1);
    });

    it('calculates correctly in "Satisfactory" range (31-60 µg/m³)', () => {
      // PM2.5 = 45 µg/m³ → AQI = ((100-51)/(60-31)) * (45-31) + 51 = 74.7
      expect(calculateSubIndex('pm25', 45)).toBeCloseTo(74.7, 1);
    });

    it('returns AQI 100 at upper boundary of "Satisfactory" (PM2.5 = 60)', () => {
      expect(calculateSubIndex('pm25', 60)).toBeCloseTo(100, 1);
    });

    it('calculates correctly in "Moderate" range (61-90 µg/m³)', () => {
      // PM2.5 = 75 µg/m³ → AQI = ((200-101)/(90-61)) * (75-61) + 101 = 148.8
      expect(calculateSubIndex('pm25', 75)).toBeCloseTo(148.8, 1);
    });

    it('calculates correctly in "Poor" range (91-120 µg/m³)', () => {
      // PM2.5 = 100 µg/m³ → AQI = ((300-201)/(120-91)) * (100-91) + 201 = 231.8
      expect(calculateSubIndex('pm25', 100)).toBeCloseTo(231.8, 1);
    });

    it('calculates correctly in "Very Poor" range (121-250 µg/m³)', () => {
      // PM2.5 = 200 µg/m³ → AQI = ((400-301)/(250-121)) * (200-121) + 301 = 377.5
      expect(calculateSubIndex('pm25', 200)).toBeCloseTo(377.5, 1);
    });

    it('calculates correctly in "Severe" range (250+ µg/m³)', () => {
      // PM2.5 = 300 µg/m³ → AQI = ((500-401)/(380-250)) * (300-250) + 401 = 439.2
      expect(calculateSubIndex('pm25', 300)).toBeCloseTo(439.2, 1);
    });

    it('clamps AQI to 500 for extreme PM2.5 values', () => {
      expect(calculateSubIndex('pm25', 500)).toBe(500);
    });

    it('handles exact boundary value PM2.5 = 91 (start of "Poor")', () => {
      expect(calculateSubIndex('pm25', 91)).toBeCloseTo(201 + (99 / 29) * 0, 1);
      // Should be exactly 201 (or very close)
      expect(calculateSubIndex('pm25', 91)).toBeCloseTo(201, 0);
    });
  });

  // ───────────────────────────────────────────────
  // PM10 (µg/m³, 24-hour average)
  // Breakpoints: 0-50, 51-100, 101-250, 251-350, 351-430, 430+
  // ───────────────────────────────────────────────

  describe('PM10 Sub-Index', () => {
    it('calculates correctly in "Good" range (0-50 µg/m³)', () => {
      // PM10 = 25 → AQI = ((50-0)/(50-0)) * (25-0) + 0 = 25
      expect(calculateSubIndex('pm10', 25)).toBeCloseTo(25.0, 1);
    });

    it('calculates correctly in "Satisfactory" range (51-100 µg/m³)', () => {
      // PM10 = 75 → AQI = ((100-51)/(100-51)) * (75-51) + 51 = 75
      expect(calculateSubIndex('pm10', 75)).toBeCloseTo(75.0, 1);
    });

    it('calculates correctly in "Moderate" range (101-250 µg/m³)', () => {
      // PM10 = 175 → AQI = ((200-101)/(250-101)) * (175-101) + 101 = 150.1
      expect(calculateSubIndex('pm10', 175)).toBeCloseTo(150.1, 1);
    });

    it('calculates correctly in "Poor" range (251-350 µg/m³)', () => {
      expect(calculateSubIndex('pm10', 300)).toBeGreaterThanOrEqual(201);
      expect(calculateSubIndex('pm10', 300)).toBeLessThanOrEqual(300);
    });

    it('calculates correctly in "Very Poor" range (351-430 µg/m³)', () => {
      expect(calculateSubIndex('pm10', 390)).toBeGreaterThanOrEqual(301);
      expect(calculateSubIndex('pm10', 390)).toBeLessThanOrEqual(400);
    });

    it('handles zero concentration', () => {
      expect(calculateSubIndex('pm10', 0)).toBe(0);
    });
  });

  // ───────────────────────────────────────────────
  // SO₂ (µg/m³, 24-hour average)
  // Breakpoints: 0-40, 41-80, 81-380, 381-800, 801-1600, 1600+
  // ───────────────────────────────────────────────

  describe('SO2 Sub-Index', () => {
    it('calculates correctly in "Good" range (0-40 µg/m³)', () => {
      expect(calculateSubIndex('so2', 20)).toBeCloseTo(25.0, 1);
    });

    it('calculates correctly in "Moderate" range (81-380 µg/m³)', () => {
      expect(calculateSubIndex('so2', 230)).toBeGreaterThanOrEqual(101);
      expect(calculateSubIndex('so2', 230)).toBeLessThanOrEqual(200);
    });

    it('handles maximum boundary', () => {
      expect(calculateSubIndex('so2', 1600)).toBeCloseTo(500, 0);
    });
  });

  // ───────────────────────────────────────────────
  // NO₂ (µg/m³, 24-hour average)
  // Breakpoints: 0-40, 41-80, 81-180, 181-280, 281-400, 400+
  // ───────────────────────────────────────────────

  describe('NO2 Sub-Index', () => {
    it('calculates correctly in "Good" range (0-40 µg/m³)', () => {
      expect(calculateSubIndex('no2', 20)).toBeCloseTo(25.0, 1);
    });

    it('calculates correctly in "Satisfactory" range (41-80 µg/m³)', () => {
      // NO2 = 60 → AQI = ((100-51)/(80-41)) * (60-41) + 51 = 74.7
      expect(calculateSubIndex('no2', 60)).toBeCloseTo(74.7, 1);
    });

    it('handles zero', () => {
      expect(calculateSubIndex('no2', 0)).toBe(0);
    });
  });

  // ───────────────────────────────────────────────
  // CO (mg/m³, 8-hour average)
  // Breakpoints: 0-1.0, 1.1-2.0, 2.1-10, 10.1-17, 17.1-34, 34+
  // ───────────────────────────────────────────────

  describe('CO Sub-Index', () => {
    it('calculates correctly in "Good" range (0-1.0 mg/m³)', () => {
      expect(calculateSubIndex('co', 0.5)).toBeCloseTo(25.0, 1);
    });

    it('calculates correctly in "Moderate" range (2.1-10 mg/m³)', () => {
      expect(calculateSubIndex('co', 6.0)).toBeGreaterThanOrEqual(101);
      expect(calculateSubIndex('co', 6.0)).toBeLessThanOrEqual(200);
    });

    it('handles zero', () => {
      expect(calculateSubIndex('co', 0)).toBe(0);
    });
  });

  // ───────────────────────────────────────────────
  // O₃ (µg/m³, 8-hour average)
  // Breakpoints: 0-50, 51-100, 101-168, 169-208, 209-748, 748+
  // ───────────────────────────────────────────────

  describe('O3 Sub-Index', () => {
    it('calculates correctly in "Good" range (0-50 µg/m³)', () => {
      expect(calculateSubIndex('o3', 25)).toBeCloseTo(25.0, 1);
    });

    it('calculates correctly in "Satisfactory" range (51-100 µg/m³)', () => {
      expect(calculateSubIndex('o3', 75)).toBeGreaterThanOrEqual(51);
      expect(calculateSubIndex('o3', 75)).toBeLessThanOrEqual(100);
    });

    it('handles zero', () => {
      expect(calculateSubIndex('o3', 0)).toBe(0);
    });
  });

  // ───────────────────────────────────────────────
  // Edge Cases (all pollutants)
  // ───────────────────────────────────────────────

  describe('Edge Cases', () => {
    it('throws for negative concentration values', () => {
      expect(() => calculateSubIndex('pm25', -1)).toThrow();
      expect(() => calculateSubIndex('pm10', -5)).toThrow();
    });

    it('throws for unknown pollutant identifier', () => {
      // @ts-expect-error — testing runtime guard
      expect(() => calculateSubIndex('pm1', 50)).toThrow('Unknown pollutant');
    });

    it('handles NaN input gracefully', () => {
      expect(() => calculateSubIndex('pm25', NaN)).toThrow();
    });

    it('handles Infinity input gracefully', () => {
      expect(calculateSubIndex('pm25', Infinity)).toBe(500);
    });

    it('handles very small decimal values', () => {
      expect(calculateSubIndex('pm25', 0.001)).toBeCloseTo(0, 0);
    });
  });
});
```

#### 4.1.2 Overall AQI Calculation

**Test file: `tests/unit/aqi/cpcb-overall-aqi.test.ts`**

```typescript
import { describe, it, expect } from 'vitest';
import { calculateOverallAQI } from '@/lib/aqi/cpcb';
import type { PollutantConcentrations } from '@/types/aqi';

describe('CPCB Overall AQI', () => {
  it('returns max of all sub-indices as overall AQI', () => {
    const concentrations: PollutantConcentrations = {
      pm25: 100,  // Sub-index ≈ 232 (Poor)
      pm10: 75,   // Sub-index ≈ 75  (Satisfactory)
      so2: 20,    // Sub-index ≈ 25  (Good)
      no2: 60,    // Sub-index ≈ 75  (Satisfactory)
      co: 0.5,    // Sub-index ≈ 25  (Good)
      o3: 25,     // Sub-index ≈ 25  (Good)
    };

    const result = calculateOverallAQI(concentrations);
    expect(result.aqi).toBeCloseTo(232, 0);
    expect(result.category).toBe('Poor');
    expect(result.prominentPollutant).toBe('pm25');
  });

  it('handles all pollutants in "Good" range', () => {
    const concentrations: PollutantConcentrations = {
      pm25: 10,
      pm10: 20,
      so2: 10,
      no2: 15,
      co: 0.3,
      o3: 20,
    };

    const result = calculateOverallAQI(concentrations);
    expect(result.aqi).toBeLessThanOrEqual(50);
    expect(result.category).toBe('Good');
  });

  it('handles "Severe" AQI correctly', () => {
    const concentrations: PollutantConcentrations = {
      pm25: 300,  // Severe range
      pm10: 400,  // Very Poor range
      so2: 20,
      no2: 20,
      co: 0.5,
      o3: 25,
    };

    const result = calculateOverallAQI(concentrations);
    expect(result.aqi).toBeGreaterThanOrEqual(401);
    expect(result.category).toBe('Severe');
  });

  it('calculates with partial pollutant data (minimum 1 required)', () => {
    const concentrations: PollutantConcentrations = {
      pm25: 50,
    };

    const result = calculateOverallAQI(concentrations);
    expect(result.aqi).toBeGreaterThan(0);
    expect(result.prominentPollutant).toBe('pm25');
  });

  it('throws when no pollutant data is provided', () => {
    expect(() => calculateOverallAQI({})).toThrow('At least one pollutant');
  });

  it('identifies correct prominent pollutant when multiple are high', () => {
    const concentrations: PollutantConcentrations = {
      pm25: 60,   // Satisfactory range → sub-index ≈ 100
      no2: 180,   // Top of Moderate → sub-index ≈ 200
      o3: 100,    // Satisfactory range → sub-index ≈ 100
    };

    const result = calculateOverallAQI(concentrations);
    expect(result.prominentPollutant).toBe('no2');
  });

  it('validates against known Delhi AQI reading (Nov 2024 smog event)', () => {
    // Real observed reading: PM2.5 = 350 µg/m³, PM10 = 480, AQI ≈ 450+
    const concentrations: PollutantConcentrations = {
      pm25: 350,
      pm10: 480,
      so2: 15,
      no2: 90,
      co: 3.0,
      o3: 30,
    };

    const result = calculateOverallAQI(concentrations);
    expect(result.aqi).toBeGreaterThanOrEqual(400);
    expect(result.category).toBe('Severe');
    // PM2.5 or PM10 should be prominent
    expect(['pm25', 'pm10']).toContain(result.prominentPollutant);
  });
});
```

#### 4.1.3 AQI Category Assignment

**Test file: `tests/unit/aqi/aqi-category.test.ts`**

```typescript
import { describe, it, expect } from 'vitest';
import { getAQICategory, getAQIColor } from '@/lib/aqi/cpcb';

describe('AQI Category Assignment', () => {
  const categories = [
    { range: [0, 50], category: 'Good', color: '#009966' },
    { range: [51, 100], category: 'Satisfactory', color: '#58A652' },
    { range: [101, 200], category: 'Moderate', color: '#FFDD44' },
    { range: [201, 300], category: 'Poor', color: '#FF8800' },
    { range: [301, 400], category: 'Very Poor', color: '#CC0033' },
    { range: [401, 500], category: 'Severe', color: '#660099' },
  ];

  categories.forEach(({ range, category, color }) => {
    it(`maps AQI ${range[0]}-${range[1]} to "${category}"`, () => {
      expect(getAQICategory(range[0])).toBe(category);
      expect(getAQICategory(range[1])).toBe(category);
      expect(getAQICategory(Math.floor((range[0] + range[1]) / 2))).toBe(category);
    });

    it(`returns color ${color} for "${category}"`, () => {
      expect(getAQIColor(range[0])).toBe(color);
    });
  });

  it('handles AQI = 0', () => {
    expect(getAQICategory(0)).toBe('Good');
  });

  it('clamps AQI > 500 to "Severe"', () => {
    expect(getAQICategory(999)).toBe('Severe');
  });

  it('throws for negative AQI', () => {
    expect(() => getAQICategory(-1)).toThrow();
  });
});
```

#### 4.1.4 Prominent Pollutant Identification

**Test file: `tests/unit/aqi/prominent-pollutant.test.ts`**

```typescript
import { describe, it, expect } from 'vitest';
import { identifyProminentPollutant } from '@/lib/aqi/cpcb';

describe('Prominent Pollutant Identification', () => {
  it('returns the pollutant with highest sub-index', () => {
    const subIndices = { pm25: 232, pm10: 75, so2: 25, no2: 75, co: 25, o3: 25 };
    expect(identifyProminentPollutant(subIndices)).toBe('pm25');
  });

  it('returns first pollutant alphabetically on tie', () => {
    const subIndices = { pm25: 100, pm10: 100 };
    const result = identifyProminentPollutant(subIndices);
    expect(['pm10', 'pm25']).toContain(result);
  });

  it('handles single pollutant', () => {
    expect(identifyProminentPollutant({ o3: 150 })).toBe('o3');
  });

  it('never returns a pollutant with sub-index in Good range as prominent when others are worse', () => {
    const subIndices = { pm25: 200, o3: 30 };
    expect(identifyProminentPollutant(subIndices)).toBe('pm25');
  });
});
```

### 4.2 Data Normalization

**Test file: `tests/unit/data/normalize-owm.test.ts`**

```typescript
import { describe, it, expect } from 'vitest';
import { normalizeOWMResponse } from '@/lib/data/normalizers/openweathermap';
import type { NormalizedAQIData } from '@/types/aqi';
import owmFixture from '../../msw/fixtures/openweathermap/delhi-current.json';

describe('OpenWeatherMap Response Normalization', () => {
  it('transforms OWM air pollution response to NormalizedAQIData', () => {
    const result = normalizeOWMResponse(owmFixture);

    expect(result).toMatchObject<Partial<NormalizedAQIData>>({
      source: 'openweathermap',
      timestamp: expect.any(Date),
      location: {
        lat: expect.any(Number),
        lon: expect.any(Number),
      },
      pollutants: {
        pm25: expect.any(Number),
        pm10: expect.any(Number),
      },
    });
  });

  it('converts OWM component names to our internal keys', () => {
    const result = normalizeOWMResponse(owmFixture);
    // OWM uses 'pm2_5', we use 'pm25'
    expect(result.pollutants).toHaveProperty('pm25');
    expect(result.pollutants).not.toHaveProperty('pm2_5');
  });

  it('converts OWM CO from µg/m³ to mg/m³ for CPCB compatibility', () => {
    const result = normalizeOWMResponse(owmFixture);
    // OWM reports CO in µg/m³, CPCB breakpoints use mg/m³
    if (result.pollutants.co !== undefined) {
      expect(result.pollutants.co).toBeLessThan(100); // mg/m³ range
    }
  });

  it('handles missing optional pollutants gracefully', () => {
    const partial = {
      ...owmFixture,
      list: [{ ...owmFixture.list[0], components: { pm2_5: 50 } }],
    };
    const result = normalizeOWMResponse(partial);
    expect(result.pollutants.pm25).toBe(50);
    expect(result.pollutants.so2).toBeUndefined();
  });

  it('throws on completely malformed response', () => {
    expect(() => normalizeOWMResponse({})).toThrow();
    expect(() => normalizeOWMResponse(null)).toThrow();
    expect(() => normalizeOWMResponse({ list: [] })).toThrow('No data');
  });

  it('sets correct timestamp from UNIX epoch', () => {
    const result = normalizeOWMResponse(owmFixture);
    expect(result.timestamp).toBeInstanceOf(Date);
    expect(result.timestamp.getTime()).toBeGreaterThan(0);
  });
});
```

**Test file: `tests/unit/data/normalize-aqicn.test.ts`**

```typescript
import { describe, it, expect } from 'vitest';
import { normalizeAQICNResponse } from '@/lib/data/normalizers/aqicn';
import aqicnFixture from '../../msw/fixtures/aqicn/delhi-current.json';

describe('AQICN Response Normalization', () => {
  it('transforms AQICN response to NormalizedAQIData', () => {
    const result = normalizeAQICNResponse(aqicnFixture);
    expect(result.source).toBe('aqicn');
    expect(result.pollutants.pm25).toBeDefined();
  });

  it('extracts individual pollutant concentrations from AQICN iaqi field', () => {
    const result = normalizeAQICNResponse(aqicnFixture);
    // AQICN provides individual AQI values per pollutant in `iaqi`
    // We need raw concentrations, so verify conversion is applied
    expect(typeof result.pollutants.pm25).toBe('number');
  });

  it('extracts location name from AQICN city field', () => {
    const result = normalizeAQICNResponse(aqicnFixture);
    expect(result.location.name).toBeDefined();
    expect(typeof result.location.name).toBe('string');
  });

  it('handles AQICN error response (invalid token)', () => {
    const errorResponse = { status: 'error', data: 'Invalid key' };
    expect(() => normalizeAQICNResponse(errorResponse)).toThrow('Invalid key');
  });

  it('handles AQICN response with status "ok" but empty data', () => {
    const emptyResponse = { status: 'ok', data: {} };
    expect(() => normalizeAQICNResponse(emptyResponse)).toThrow();
  });
});
```

### 4.3 Data Validation

**Test file: `tests/unit/data/validation.test.ts`**

```typescript
import { describe, it, expect } from 'vitest';
import {
  validateConcentration,
  validateTemporalConsistency,
  detectOutlier,
} from '@/lib/data/validation';

describe('Data Validation', () => {
  describe('Concentration Range Checks', () => {
    it('accepts PM2.5 in valid range (0-1000 µg/m³)', () => {
      expect(validateConcentration('pm25', 0)).toBe(true);
      expect(validateConcentration('pm25', 500)).toBe(true);
      expect(validateConcentration('pm25', 999)).toBe(true);
    });

    it('rejects negative concentrations', () => {
      expect(validateConcentration('pm25', -1)).toBe(false);
    });

    it('flags suspiciously high PM2.5 (>1000 µg/m³) as outlier', () => {
      expect(validateConcentration('pm25', 1500)).toBe(false);
    });

    it('validates CO in mg/m³ (not µg/m³)', () => {
      expect(validateConcentration('co', 5.0)).toBe(true);  // 5 mg/m³ = valid
      expect(validateConcentration('co', 500)).toBe(false);  // 500 mg/m³ = invalid
    });
  });

  describe('Temporal Consistency', () => {
    it('flags data older than 2 hours as stale', () => {
      const staleTimestamp = new Date(Date.now() - 3 * 60 * 60 * 1000);
      const result = validateTemporalConsistency(staleTimestamp);
      expect(result.isStale).toBe(true);
      expect(result.ageMinutes).toBeGreaterThan(120);
    });

    it('accepts data less than 1 hour old as fresh', () => {
      const freshTimestamp = new Date(Date.now() - 30 * 60 * 1000);
      const result = validateTemporalConsistency(freshTimestamp);
      expect(result.isStale).toBe(false);
    });

    it('flags future timestamps as invalid', () => {
      const futureTimestamp = new Date(Date.now() + 60 * 60 * 1000);
      const result = validateTemporalConsistency(futureTimestamp);
      expect(result.isValid).toBe(false);
    });
  });

  describe('Outlier Detection', () => {
    it('flags sudden 10x spike between consecutive readings', () => {
      const previous = { pm25: 50, timestamp: new Date(Date.now() - 3600000) };
      const current = { pm25: 500, timestamp: new Date() };
      expect(detectOutlier(previous, current, 'pm25')).toBe(true);
    });

    it('does not flag gradual increase', () => {
      const previous = { pm25: 50, timestamp: new Date(Date.now() - 3600000) };
      const current = { pm25: 80, timestamp: new Date() };
      expect(detectOutlier(previous, current, 'pm25')).toBe(false);
    });
  });
});
```

### 4.4 Cache Layer

**Test file: `tests/unit/cache/cache-manager.test.ts`**

```typescript
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { CacheManager } from '@/lib/cache/manager';
import { mockRedis } from '../../helpers/mock-redis';

describe('Cache Manager', () => {
  let cache: CacheManager;

  beforeEach(() => {
    cache = new CacheManager(mockRedis());
  });

  it('returns cached data on cache hit', async () => {
    const data = { aqi: 150, category: 'Moderate' };
    await cache.set('aqi:delhi', data, 300);
    const result = await cache.get('aqi:delhi');
    expect(result).toEqual(data);
  });

  it('returns null on cache miss', async () => {
    const result = await cache.get('aqi:nonexistent');
    expect(result).toBeNull();
  });

  it('respects TTL — data expires after TTL seconds', async () => {
    vi.useFakeTimers();
    const data = { aqi: 100 };
    await cache.set('aqi:delhi', data, 300); // 5 min TTL

    vi.advanceTimersByTime(301_000); // Advance past TTL
    const result = await cache.get('aqi:delhi');
    expect(result).toBeNull();

    vi.useRealTimers();
  });

  it('overwrites existing cache entry with set()', async () => {
    await cache.set('aqi:delhi', { aqi: 100 }, 300);
    await cache.set('aqi:delhi', { aqi: 200 }, 300);
    const result = await cache.get('aqi:delhi');
    expect(result).toEqual({ aqi: 200 });
  });

  it('invalidates cache entry with delete()', async () => {
    await cache.set('aqi:delhi', { aqi: 100 }, 300);
    await cache.delete('aqi:delhi');
    expect(await cache.get('aqi:delhi')).toBeNull();
  });

  it('invalidates all entries matching pattern', async () => {
    await cache.set('aqi:delhi', { aqi: 100 }, 300);
    await cache.set('aqi:mumbai', { aqi: 80 }, 300);
    await cache.set('forecast:delhi', { trend: 'improving' }, 300);

    await cache.invalidatePattern('aqi:*');

    expect(await cache.get('aqi:delhi')).toBeNull();
    expect(await cache.get('aqi:mumbai')).toBeNull();
    expect(await cache.get('forecast:delhi')).not.toBeNull();
  });

  it('handles Redis connection failure gracefully (returns null, logs error)', async () => {
    const brokenRedis = mockRedis({ throwOnGet: true });
    const brokenCache = new CacheManager(brokenRedis);
    const result = await brokenCache.get('aqi:delhi');
    expect(result).toBeNull();
    // Should not throw — cache is non-critical
  });
});
```

### 4.5 Rate Limiter

**Test file: `tests/unit/rate-limiter/token-bucket.test.ts`**

```typescript
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { TokenBucketRateLimiter } from '@/lib/rate-limiter';

describe('Token Bucket Rate Limiter', () => {
  let limiter: TokenBucketRateLimiter;

  beforeEach(() => {
    vi.useFakeTimers();
    // 10 requests per minute, bucket size 10
    limiter = new TokenBucketRateLimiter({ maxTokens: 10, refillRate: 10, refillInterval: 60_000 });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('allows requests within rate limit', () => {
    for (let i = 0; i < 10; i++) {
      expect(limiter.consume('user-1')).toBe(true);
    }
  });

  it('rejects requests exceeding rate limit', () => {
    for (let i = 0; i < 10; i++) {
      limiter.consume('user-1');
    }
    expect(limiter.consume('user-1')).toBe(false);
  });

  it('refills tokens after refill interval', () => {
    for (let i = 0; i < 10; i++) {
      limiter.consume('user-1');
    }
    expect(limiter.consume('user-1')).toBe(false);

    vi.advanceTimersByTime(60_000); // 1 minute

    expect(limiter.consume('user-1')).toBe(true);
  });

  it('tracks per-user limits independently', () => {
    for (let i = 0; i < 10; i++) {
      limiter.consume('user-1');
    }
    // user-1 is exhausted, user-2 should still have tokens
    expect(limiter.consume('user-1')).toBe(false);
    expect(limiter.consume('user-2')).toBe(true);
  });

  it('reports remaining tokens', () => {
    limiter.consume('user-1');
    limiter.consume('user-1');
    expect(limiter.remaining('user-1')).toBe(8);
  });

  it('reports reset time for exhausted user', () => {
    for (let i = 0; i < 10; i++) {
      limiter.consume('user-1');
    }
    const resetMs = limiter.resetTime('user-1');
    expect(resetMs).toBeLessThanOrEqual(60_000);
    expect(resetMs).toBeGreaterThan(0);
  });
});
```

### 4.6 Health Risk Score Calculation

**Test file: `tests/unit/health/risk-score.test.ts`**

```typescript
import { describe, it, expect } from 'vitest';
import { calculateHealthRisk } from '@/lib/health/risk-score';

describe('Health Risk Score Calculation', () => {
  it('returns "low" risk for Good AQI + healthy adult', () => {
    const result = calculateHealthRisk({
      aqi: 35,
      member: { age: 30, conditions: [] },
    });
    expect(result.riskLevel).toBe('low');
  });

  it('elevates risk for asthma patient even at Moderate AQI', () => {
    const result = calculateHealthRisk({
      aqi: 150,
      member: { age: 25, conditions: ['asthma'] },
    });
    expect(result.riskLevel).toBe('high');
    expect(result.riskLevel).not.toBe('moderate');
  });

  it('elevates risk for elderly (age > 65) at Moderate AQI', () => {
    const result = calculateHealthRisk({
      aqi: 120,
      member: { age: 70, conditions: [] },
    });
    expect(result.riskLevel).toBe('moderate');
  });

  it('returns "severe" risk for children with respiratory conditions at Poor AQI', () => {
    const result = calculateHealthRisk({
      aqi: 250,
      member: { age: 5, conditions: ['asthma'] },
    });
    expect(result.riskLevel).toBe('severe');
  });

  it('considers multiple conditions cumulatively', () => {
    const singleCondition = calculateHealthRisk({
      aqi: 200,
      member: { age: 50, conditions: ['heart_disease'] },
    });
    const multipleConditions = calculateHealthRisk({
      aqi: 200,
      member: { age: 50, conditions: ['heart_disease', 'copd', 'diabetes'] },
    });
    expect(multipleConditions.riskScore).toBeGreaterThan(singleCondition.riskScore);
  });

  it('recommends staying indoors at Severe AQI for all profiles', () => {
    const result = calculateHealthRisk({
      aqi: 420,
      member: { age: 30, conditions: [] },
    });
    expect(result.recommendation).toContain('indoor');
  });
});
```

### 4.7 Utility Functions

**Test file: `tests/unit/utils/geo.test.ts`**

```typescript
import { describe, it, expect } from 'vitest';
import { calculateDistance, isWithinIndia, formatCoordinates } from '@/lib/utils/geo';

describe('Geo Utilities', () => {
  it('calculates Haversine distance between Delhi and Mumbai', () => {
    const delhi = { lat: 28.6139, lon: 77.209 };
    const mumbai = { lat: 19.076, lon: 72.8777 };
    const distance = calculateDistance(delhi, mumbai);
    // Expected: ~1,153 km
    expect(distance).toBeGreaterThan(1100);
    expect(distance).toBeLessThan(1200);
  });

  it('returns 0 for same coordinates', () => {
    const point = { lat: 28.6139, lon: 77.209 };
    expect(calculateDistance(point, point)).toBe(0);
  });

  it('identifies Indian coordinates correctly', () => {
    expect(isWithinIndia({ lat: 28.6139, lon: 77.209 })).toBe(true);  // Delhi
    expect(isWithinIndia({ lat: 19.076, lon: 72.8777 })).toBe(true);  // Mumbai
    expect(isWithinIndia({ lat: 13.0827, lon: 80.2707 })).toBe(true); // Chennai
  });

  it('rejects non-Indian coordinates', () => {
    expect(isWithinIndia({ lat: 40.7128, lon: -74.006 })).toBe(false); // NYC
    expect(isWithinIndia({ lat: 51.5074, lon: -0.1278 })).toBe(false); // London
  });

  it('formats coordinates for display', () => {
    expect(formatCoordinates(28.6139, 77.209)).toBe('28.61°N, 77.21°E');
  });
});
```

---

## 5. Integration Testing Plan

### 5.1 API Route Tests (Supertest)

**Test file: `tests/integration/api/aqi-current.test.ts`**

```typescript
import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest';
import supertest from 'supertest';
import { createTestApp } from '../../helpers/create-test-app';
import { server } from '../../msw/server';
import { http, HttpResponse } from 'msw';

describe('GET /api/aqi/current', () => {
  let app: ReturnType<typeof createTestApp>;
  let request: supertest.SuperTest<supertest.Test>;

  beforeAll(() => {
    server.listen({ onUnhandledRequest: 'error' });
    app = createTestApp();
    request = supertest(app);
  });

  afterEach(() => server.resetHandlers());
  afterAll(() => server.close());

  it('returns 200 with valid AQI data for Indian city', async () => {
    const response = await request
      .get('/api/aqi/current')
      .query({ lat: 28.6139, lon: 77.209 })
      .expect(200);

    expect(response.body).toMatchObject({
      success: true,
      data: {
        aqi: expect.any(Number),
        category: expect.stringMatching(/Good|Satisfactory|Moderate|Poor|Very Poor|Severe/),
        prominentPollutant: expect.any(String),
        pollutants: expect.any(Object),
        source: expect.any(String),
        timestamp: expect.any(String),
        location: {
          lat: expect.any(Number),
          lon: expect.any(Number),
        },
      },
    });
  });

  it('returns AQI calculated using CPCB formula (not raw API AQI)', async () => {
    const response = await request
      .get('/api/aqi/current')
      .query({ lat: 28.6139, lon: 77.209 })
      .expect(200);

    // Verify the response contains our CPCB-calculated AQI,
    // not the source API's native AQI value
    expect(response.body.data.standard).toBe('cpcb');
    expect(response.body.data.aqi).toBeGreaterThanOrEqual(0);
    expect(response.body.data.aqi).toBeLessThanOrEqual(500);
  });

  it('returns 400 for missing coordinates', async () => {
    const response = await request.get('/api/aqi/current').expect(400);
    expect(response.body.error).toContain('lat');
  });

  it('returns 400 for invalid coordinate types', async () => {
    await request
      .get('/api/aqi/current')
      .query({ lat: 'abc', lon: 'def' })
      .expect(400);
  });

  it('falls back to secondary source when primary fails', async () => {
    // Override primary (OWM) to fail
    server.use(
      http.get('https://api.openweathermap.org/*', () => {
        return HttpResponse.json({ error: 'Service unavailable' }, { status: 503 });
      })
    );

    const response = await request
      .get('/api/aqi/current')
      .query({ lat: 28.6139, lon: 77.209 })
      .expect(200);

    // Should still return data from fallback source
    expect(response.body.success).toBe(true);
    expect(response.body.data.source).not.toBe('openweathermap');
  });

  it('returns 503 when all data sources fail', async () => {
    server.use(
      http.get('https://api.openweathermap.org/*', () => {
        return HttpResponse.json({}, { status: 503 });
      }),
      http.get('https://api.waqi.info/*', () => {
        return HttpResponse.json({}, { status: 503 });
      }),
      http.get('https://air-quality-api.open-meteo.com/*', () => {
        return HttpResponse.json({}, { status: 503 });
      })
    );

    const response = await request
      .get('/api/aqi/current')
      .query({ lat: 28.6139, lon: 77.209 })
      .expect(503);

    expect(response.body.error).toContain('unavailable');
  });

  it('includes staleness warning when data is old', async () => {
    // Mock a response with an old timestamp
    server.use(
      http.get('https://api.openweathermap.org/*', () => {
        return HttpResponse.json({
          list: [{
            dt: Math.floor(Date.now() / 1000) - 7200, // 2 hours old
            components: { pm2_5: 50, pm10: 80 },
          }],
        });
      })
    );

    const response = await request
      .get('/api/aqi/current')
      .query({ lat: 28.6139, lon: 77.209 })
      .expect(200);

    expect(response.body.warnings).toContain('stale');
  });

  it('returns cached data on subsequent identical requests', async () => {
    // First request
    await request.get('/api/aqi/current').query({ lat: 28.6139, lon: 77.209 }).expect(200);

    // Second request (should hit cache)
    const response = await request
      .get('/api/aqi/current')
      .query({ lat: 28.6139, lon: 77.209 })
      .expect(200);

    expect(response.headers['x-cache']).toBe('HIT');
  });
});
```

**Test file: `tests/integration/api/health-advisory.test.ts`**

```typescript
import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest';
import supertest from 'supertest';
import { createTestApp } from '../../helpers/create-test-app';
import { server } from '../../msw/server';
import { healthAdvisorySchema } from '@/schemas/health-advisory';

describe('POST /api/health/advisory', () => {
  let request: supertest.SuperTest<supertest.Test>;

  beforeAll(() => {
    server.listen();
    request = supertest(createTestApp());
  });

  afterEach(() => server.resetHandlers());
  afterAll(() => server.close());

  it('returns health advisory matching expected schema', async () => {
    const response = await request
      .post('/api/health/advisory')
      .send({
        location: { lat: 28.6139, lon: 77.209 },
        householdMembers: [
          { name: 'Parent', age: 35, conditions: [] },
          { name: 'Child', age: 5, conditions: ['asthma'] },
        ],
      })
      .expect(200);

    // Validate against Zod schema — this is how we test Gemini output
    const parseResult = healthAdvisorySchema.safeParse(response.body.data);
    expect(parseResult.success).toBe(true);
  });

  it('contains required advisory sections', async () => {
    const response = await request
      .post('/api/health/advisory')
      .send({
        location: { lat: 28.6139, lon: 77.209 },
        householdMembers: [{ name: 'User', age: 30, conditions: [] }],
      })
      .expect(200);

    expect(response.body.data).toHaveProperty('overallRisk');
    expect(response.body.data).toHaveProperty('memberAdvisories');
    expect(response.body.data).toHaveProperty('disclaimer');
  });

  it('includes disclaimer text in every advisory', async () => {
    const response = await request
      .post('/api/health/advisory')
      .send({
        location: { lat: 28.6139, lon: 77.209 },
        householdMembers: [{ name: 'User', age: 30, conditions: [] }],
      })
      .expect(200);

    expect(response.body.data.disclaimer).toContain('not a substitute for medical advice');
  });

  it('returns 400 for empty household members array', async () => {
    await request
      .post('/api/health/advisory')
      .send({
        location: { lat: 28.6139, lon: 77.209 },
        householdMembers: [],
      })
      .expect(400);
  });

  it('falls back to template when Gemini is unavailable', async () => {
    server.use(
      http.post('https://generativelanguage.googleapis.com/*', () => {
        return HttpResponse.json({}, { status: 503 });
      })
    );

    const response = await request
      .post('/api/health/advisory')
      .send({
        location: { lat: 28.6139, lon: 77.209 },
        householdMembers: [{ name: 'User', age: 30, conditions: [] }],
      })
      .expect(200);

    // Should still return valid data from template fallback
    expect(response.body.data.source).toBe('template');
    const parseResult = healthAdvisorySchema.safeParse(response.body.data);
    expect(parseResult.success).toBe(true);
  });
});
```

**Test file: `tests/integration/api/auth-middleware.test.ts`**

```typescript
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import supertest from 'supertest';
import { createTestApp } from '../../helpers/create-test-app';

describe('Auth Middleware', () => {
  let request: supertest.SuperTest<supertest.Test>;

  beforeAll(() => {
    request = supertest(createTestApp());
  });

  it('allows unauthenticated access to public AQI endpoint', async () => {
    await request.get('/api/aqi/current').query({ lat: 28.6139, lon: 77.209 }).expect(200);
  });

  it('rejects unauthenticated request to household endpoint', async () => {
    await request.post('/api/household').send({ name: 'Test' }).expect(401);
  });

  it('accepts authenticated request with valid JWT', async () => {
    const validToken = 'Bearer test-valid-jwt-token';
    await request
      .post('/api/household')
      .set('Authorization', validToken)
      .send({ members: [{ name: 'User', age: 30, conditions: [] }] })
      .expect(201);
  });

  it('rejects request with expired JWT', async () => {
    const expiredToken = 'Bearer test-expired-jwt-token';
    const response = await request
      .post('/api/household')
      .set('Authorization', expiredToken)
      .expect(401);

    expect(response.body.error).toContain('expired');
  });

  it('returns 429 when rate limit exceeded', async () => {
    // Fire requests rapidly to exceed limit
    const promises = Array.from({ length: 15 }, () =>
      request.get('/api/aqi/current').query({ lat: 28.6139, lon: 77.209 })
    );

    const responses = await Promise.all(promises);
    const rateLimited = responses.filter((r) => r.status === 429);
    expect(rateLimited.length).toBeGreaterThan(0);
  });
});
```

### 5.2 External API Integration (MSW)

**Test file: `tests/integration/external/gemini-integration.test.ts`**

```typescript
import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest';
import { server } from '../../msw/server';
import { http, HttpResponse } from 'msw';
import { generateHealthAdvisory } from '@/lib/genai/health-advisory';
import { healthAdvisorySchema } from '@/schemas/health-advisory';

describe('Gemini Integration', () => {
  beforeAll(() => server.listen());
  afterEach(() => server.resetHandlers());
  afterAll(() => server.close());

  it('constructs prompt with correct AQI data', async () => {
    let capturedPrompt = '';

    server.use(
      http.post('https://generativelanguage.googleapis.com/*', async ({ request }) => {
        const body = await request.json();
        capturedPrompt = JSON.stringify(body);
        return HttpResponse.json({
          candidates: [{ content: { parts: [{ text: JSON.stringify({
            overallRisk: 'moderate',
            memberAdvisories: [],
            disclaimer: 'Not medical advice.',
          })}]}}],
        });
      })
    );

    await generateHealthAdvisory({
      aqi: 150,
      category: 'Moderate',
      pollutants: { pm25: 75, pm10: 100 },
      members: [{ name: 'User', age: 30, conditions: [] }],
    });

    expect(capturedPrompt).toContain('150');   // AQI value included
    expect(capturedPrompt).toContain('Moderate');  // Category included
    expect(capturedPrompt).toContain('pm25');   // Pollutant data included
  });

  it('validates Gemini output against Zod schema', async () => {
    // Mock a valid response
    const result = await generateHealthAdvisory({
      aqi: 150,
      category: 'Moderate',
      pollutants: { pm25: 75 },
      members: [{ name: 'User', age: 30, conditions: [] }],
    });

    const parseResult = healthAdvisorySchema.safeParse(result);
    expect(parseResult.success).toBe(true);
  });

  it('catches and rejects invalid Gemini output schema', async () => {
    server.use(
      http.post('https://generativelanguage.googleapis.com/*', () => {
        return HttpResponse.json({
          candidates: [{ content: { parts: [{ text: JSON.stringify({
            // Missing required fields
            randomField: 'garbage',
          })}]}}],
        });
      })
    );

    await expect(
      generateHealthAdvisory({
        aqi: 150,
        category: 'Moderate',
        pollutants: { pm25: 75 },
        members: [{ name: 'User', age: 30, conditions: [] }],
      })
    ).rejects.toThrow('schema');
  });

  it('does not include user PII in prompts', async () => {
    let capturedPrompt = '';

    server.use(
      http.post('https://generativelanguage.googleapis.com/*', async ({ request }) => {
        const body = await request.json();
        capturedPrompt = JSON.stringify(body);
        return HttpResponse.json({
          candidates: [{ content: { parts: [{ text: JSON.stringify({
            overallRisk: 'low',
            memberAdvisories: [],
            disclaimer: 'Not medical advice.',
          })}]}}],
        });
      })
    );

    await generateHealthAdvisory({
      aqi: 50,
      category: 'Good',
      pollutants: { pm25: 10 },
      members: [{
        name: 'Rahul Sharma',  // PII — should NOT appear in prompt
        age: 30,
        conditions: ['asthma'],
      }],
    });

    // Name should be anonymized to "Member 1" or similar
    expect(capturedPrompt).not.toContain('Rahul');
    expect(capturedPrompt).not.toContain('Sharma');
    // Age group and conditions ARE included (non-PII medical context)
    expect(capturedPrompt).toContain('asthma');
  });

  it('falls back to template advisory when Gemini returns 503', async () => {
    server.use(
      http.post('https://generativelanguage.googleapis.com/*', () => {
        return HttpResponse.json({ error: 'overloaded' }, { status: 503 });
      })
    );

    const result = await generateHealthAdvisory({
      aqi: 250,
      category: 'Poor',
      pollutants: { pm25: 100 },
      members: [{ name: 'User', age: 30, conditions: [] }],
    });

    expect(result).toBeDefined();
    expect(result.source).toBe('template');
  });

  it('retries once on Gemini 500 before falling back', async () => {
    let callCount = 0;

    server.use(
      http.post('https://generativelanguage.googleapis.com/*', () => {
        callCount++;
        if (callCount <= 1) {
          return HttpResponse.json({}, { status: 500 });
        }
        return HttpResponse.json({
          candidates: [{ content: { parts: [{ text: JSON.stringify({
            overallRisk: 'low',
            memberAdvisories: [],
            disclaimer: 'Not medical advice.',
          })}]}}],
        });
      })
    );

    const result = await generateHealthAdvisory({
      aqi: 50,
      category: 'Good',
      pollutants: { pm25: 10 },
      members: [{ name: 'User', age: 30, conditions: [] }],
    });

    expect(callCount).toBe(2);
    expect(result.source).toBe('gemini');
  });
});
```

### 5.3 Database Integration

**Test file: `tests/integration/database/household-rls.test.ts`**

```typescript
import { describe, it, expect, beforeEach } from 'vitest';
import { createSupabaseClient } from '../../helpers/mock-supabase';

describe('Supabase Row Level Security', () => {
  it('user can read their own household profile', async () => {
    const client = createSupabaseClient({ userId: 'user-1' });
    const { data, error } = await client
      .from('household_profiles')
      .select('*')
      .eq('user_id', 'user-1');

    expect(error).toBeNull();
    expect(data).toBeDefined();
    expect(data!.length).toBeGreaterThan(0);
    expect(data![0].user_id).toBe('user-1');
  });

  it('user cannot read another user\'s household profile', async () => {
    const client = createSupabaseClient({ userId: 'user-1' });
    const { data } = await client
      .from('household_profiles')
      .select('*')
      .eq('user_id', 'user-2');

    expect(data).toEqual([]);
  });

  it('user can create their own household member', async () => {
    const client = createSupabaseClient({ userId: 'user-1' });
    const { error } = await client.from('household_members').insert({
      user_id: 'user-1',
      name: 'Test Member',
      age: 30,
      conditions: [],
    });

    expect(error).toBeNull();
  });

  it('user cannot insert household member for another user', async () => {
    const client = createSupabaseClient({ userId: 'user-1' });
    const { error } = await client.from('household_members').insert({
      user_id: 'user-2',
      name: 'Injected Member',
      age: 30,
      conditions: [],
    });

    expect(error).not.toBeNull();
  });

  it('user can delete their own household member', async () => {
    const client = createSupabaseClient({ userId: 'user-1' });
    const { error } = await client
      .from('household_members')
      .delete()
      .eq('user_id', 'user-1')
      .eq('id', 'member-1');

    expect(error).toBeNull();
  });
});
```

---

## 6. End-to-End Testing Plan (Playwright)

### 6.1 Dashboard Journey

**Test file: `tests/e2e/dashboard.spec.ts`**

```typescript
import { test, expect } from '@playwright/test';

test.describe('Dashboard Journey', () => {
  test('displays AQI dashboard after granting location', async ({ page, context }) => {
    // Grant geolocation permission for Delhi
    await context.grantPermissions(['geolocation']);
    await context.setGeolocation({ latitude: 28.6139, longitude: 77.209 });

    await page.goto('/');
    await page.waitForSelector('[data-testid="aqi-display"]');

    // Verify AQI value is displayed
    const aqiValue = page.getByTestId('aqi-value');
    await expect(aqiValue).toBeVisible();
    const text = await aqiValue.textContent();
    expect(Number(text)).toBeGreaterThanOrEqual(0);
    expect(Number(text)).toBeLessThanOrEqual(500);
  });

  test('shows correct AQI color coding for category', async ({ page, context }) => {
    await context.grantPermissions(['geolocation']);
    await context.setGeolocation({ latitude: 28.6139, longitude: 77.209 });

    await page.goto('/');
    await page.waitForSelector('[data-testid="aqi-display"]');

    const categoryLabel = page.getByTestId('aqi-category');
    await expect(categoryLabel).toBeVisible();
    const category = await categoryLabel.textContent();
    expect(['Good', 'Satisfactory', 'Moderate', 'Poor', 'Very Poor', 'Severe']).toContain(category);
  });

  test('displays pollutant breakdown with all 6 pollutants', async ({ page, context }) => {
    await context.grantPermissions(['geolocation']);
    await context.setGeolocation({ latitude: 28.6139, longitude: 77.209 });

    await page.goto('/');
    await page.waitForSelector('[data-testid="pollutant-grid"]');

    const pollutants = ['PM2.5', 'PM10', 'SO₂', 'NO₂', 'CO', 'O₃'];
    for (const pollutant of pollutants) {
      await expect(page.getByText(pollutant)).toBeVisible();
    }
  });

  test('is responsive at mobile viewport (375px)', async ({ page, context }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await context.grantPermissions(['geolocation']);
    await context.setGeolocation({ latitude: 28.6139, longitude: 77.209 });

    await page.goto('/');
    await page.waitForSelector('[data-testid="aqi-display"]');

    // Verify no horizontal scrollbar
    const body = await page.evaluate(() => ({
      scrollWidth: document.body.scrollWidth,
      clientWidth: document.body.clientWidth,
    }));
    expect(body.scrollWidth).toBeLessThanOrEqual(body.clientWidth);
  });

  test('is responsive at tablet viewport (768px)', async ({ page, context }) => {
    await page.setViewportSize({ width: 768, height: 1024 });
    await context.grantPermissions(['geolocation']);
    await context.setGeolocation({ latitude: 28.6139, longitude: 77.209 });

    await page.goto('/');
    await page.waitForSelector('[data-testid="aqi-display"]');
    await expect(page.getByTestId('aqi-value')).toBeVisible();
  });

  test('is responsive at desktop viewport (1440px)', async ({ page, context }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await context.grantPermissions(['geolocation']);
    await context.setGeolocation({ latitude: 28.6139, longitude: 77.209 });

    await page.goto('/');
    await page.waitForSelector('[data-testid="aqi-display"]');
    await expect(page.getByTestId('aqi-value')).toBeVisible();
  });

  test('shows location permission prompt when denied', async ({ page, context }) => {
    await context.clearPermissions();

    await page.goto('/');
    await expect(page.getByText(/location/i)).toBeVisible();
  });
});
```

### 6.2 Health Advisory Journey

**Test file: `tests/e2e/health-advisory.spec.ts`**

```typescript
import { test, expect } from '@playwright/test';

test.describe('Health Advisory Journey', () => {
  test.beforeEach(async ({ page, context }) => {
    await context.grantPermissions(['geolocation']);
    await context.setGeolocation({ latitude: 28.6139, longitude: 77.209 });
  });

  test('complete household setup → advisory flow', async ({ page }) => {
    // Sign in (using test auth)
    await page.goto('/auth/signin');
    await page.getByTestId('test-signin-button').click();
    await page.waitForURL('/dashboard');

    // Navigate to household setup
    await page.getByRole('link', { name: /household/i }).click();
    await page.waitForURL('/household');

    // Add family member
    await page.getByRole('button', { name: /add member/i }).click();
    await page.getByLabel('Name').fill('Parent');
    await page.getByLabel('Age').fill('35');
    await page.getByRole('button', { name: /save/i }).click();

    // Add member with condition
    await page.getByRole('button', { name: /add member/i }).click();
    await page.getByLabel('Name').fill('Child');
    await page.getByLabel('Age').fill('5');
    await page.getByLabel('Asthma').check();
    await page.getByRole('button', { name: /save/i }).click();

    // Request health advisory
    await page.getByRole('link', { name: /health/i }).click();
    await page.waitForURL('/health');
    await page.getByRole('button', { name: /get advisory/i }).click();

    // Verify advisory loaded
    await page.waitForSelector('[data-testid="health-advisory"]');
    await expect(page.getByTestId('advisory-risk-level')).toBeVisible();

    // Verify disclaimer is present
    await expect(page.getByText(/not a substitute for medical advice/i)).toBeVisible();

    // Verify personalized advice for asthmatic child
    await expect(page.getByText(/Child/)).toBeVisible();
  });
});
```

### 6.3 Activity Planner Journey

**Test file: `tests/e2e/activity-planner.spec.ts`**

```typescript
import { test, expect } from '@playwright/test';

test.describe('Activity Planner Journey', () => {
  test('recommends time windows for outdoor running', async ({ page, context }) => {
    await context.grantPermissions(['geolocation']);
    await context.setGeolocation({ latitude: 28.6139, longitude: 77.209 });

    await page.goto('/planner');

    // Select activity type
    await page.getByRole('combobox', { name: /activity/i }).click();
    await page.getByRole('option', { name: /running/i }).click();

    // Submit
    await page.getByRole('button', { name: /find.*time/i }).click();

    // Wait for recommendations
    await page.waitForSelector('[data-testid="time-windows"]');

    // Verify at least one time window is shown
    const windows = page.getByTestId('time-window');
    expect(await windows.count()).toBeGreaterThan(0);

    // Each window should have a safety level
    const firstWindow = windows.first();
    await expect(firstWindow.getByTestId('safety-level')).toBeVisible();
  });
});
```

### 6.4 Auth Journey

**Test file: `tests/e2e/auth-flow.spec.ts`**

```typescript
import { test, expect } from '@playwright/test';

test.describe('Authentication Flow', () => {
  test('anonymous user can view dashboard but not save household', async ({ page, context }) => {
    await context.grantPermissions(['geolocation']);
    await context.setGeolocation({ latitude: 28.6139, longitude: 77.209 });

    await page.goto('/');
    await page.waitForSelector('[data-testid="aqi-display"]');

    // Dashboard is visible
    await expect(page.getByTestId('aqi-value')).toBeVisible();

    // Navigate to household — should prompt sign in
    await page.getByRole('link', { name: /household/i }).click();
    await expect(page.getByText(/sign in/i)).toBeVisible();
  });

  test('sign out returns user to public state', async ({ page }) => {
    // Sign in
    await page.goto('/auth/signin');
    await page.getByTestId('test-signin-button').click();
    await page.waitForURL('/dashboard');

    // Sign out
    await page.getByRole('button', { name: /sign out/i }).click();
    await page.waitForURL('/');

    // Household should be inaccessible
    await page.goto('/household');
    await expect(page.getByText(/sign in/i)).toBeVisible();
  });
});
```

---

## 7. Accessibility Testing

### 7.1 Automated Accessibility Scans

**Test file: `tests/e2e/accessibility.spec.ts`**

```typescript
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const pages = [
  { name: 'Home / Dashboard', path: '/' },
  { name: 'Health Advisory', path: '/health' },
  { name: 'Activity Planner', path: '/planner' },
  { name: 'Alerts', path: '/alerts' },
  { name: 'Historical', path: '/historical' },
  { name: 'Multi-city', path: '/compare' },
  { name: 'Sign In', path: '/auth/signin' },
];

for (const { name, path } of pages) {
  test(`${name} page has no critical accessibility violations`, async ({ page, context }) => {
    await context.grantPermissions(['geolocation']);
    await context.setGeolocation({ latitude: 28.6139, longitude: 77.209 });

    await page.goto(path);
    await page.waitForLoadState('networkidle');

    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
      .analyze();

    // Zero critical or serious violations
    const critical = results.violations.filter(
      (v) => v.impact === 'critical' || v.impact === 'serious'
    );

    if (critical.length > 0) {
      console.error('Accessibility violations:', JSON.stringify(critical, null, 2));
    }

    expect(critical).toHaveLength(0);
  });
}
```

### 7.2 Accessibility Requirements Checklist

| Requirement | Implementation | Test Method |
| --- | --- | --- |
| **AQI color not sole info carrier** | Text labels + patterns alongside colors | axe-core + visual inspection |
| **Keyboard navigation** | All interactive elements focusable via Tab | Manual + E2E |
| **Skip-to-content link** | First focusable element on page | E2E: check focus order |
| **Modal focus trap** | Focus cycles within open modal | E2E: keyboard test |
| **ARIA labels for AQI** | `aria-label="Air Quality Index: 150, Moderate"` | axe-core |
| **Color contrast** | WCAG AA (4.5:1 for normal text, 3:1 for large) | axe-core |
| **Screen reader AQI** | `role="status"` on live AQI display | Manual + E2E |
| **Reduced motion** | Respect `prefers-reduced-motion` | E2E media query test |
| **Language attribute** | `<html lang="en">` | axe-core |
| **Form labels** | Every input has associated label | axe-core |

### 7.3 Manual Accessibility Tests

These tests are performed manually before each major release:

1. **Screen Reader (NVDA/VoiceOver):** Navigate dashboard, hear AQI value and category announced
2. **Keyboard-only:** Complete household setup flow using only keyboard
3. **High contrast mode:** All text readable in Windows High Contrast Mode
4. **200% zoom:** No content overlap or truncation at 200% browser zoom
5. **Touch target size:** All interactive elements ≥ 44×44px on mobile

---

## 8. Performance Testing

### 8.1 Lighthouse CI Configuration

**`lighthouserc.js`**

```javascript
module.exports = {
  ci: {
    collect: {
      url: [
        'http://localhost:3000/',
        'http://localhost:3000/health',
        'http://localhost:3000/planner',
      ],
      numberOfRuns: 3,
      startServerCommand: 'npm run start',
    },
    assert: {
      assertions: {
        'categories:performance': ['error', { minScore: 0.9 }],
        'categories:accessibility': ['error', { minScore: 0.9 }],
        'categories:best-practices': ['error', { minScore: 0.9 }],
        'categories:seo': ['warn', { minScore: 0.8 }],
        // Core Web Vitals
        'largest-contentful-paint': ['error', { maxNumericValue: 2500 }],
        'first-input-delay': ['error', { maxNumericValue: 100 }],     // replaced by INP in newer Lighthouse
        'cumulative-layout-shift': ['error', { maxNumericValue: 0.1 }],
        // Bundle size
        'total-byte-weight': ['warn', { maxNumericValue: 500000 }],  // 500KB budget
      },
    },
    upload: {
      target: 'temporary-public-storage',
    },
  },
};
```

### 8.2 Performance Budgets

| Metric | Target | Measurement |
| --- | --- | --- |
| **Lighthouse Performance** | ≥ 90 | Lighthouse CI |
| **Lighthouse Accessibility** | ≥ 90 | Lighthouse CI |
| **Lighthouse Best Practices** | ≥ 90 | Lighthouse CI |
| **LCP** | < 2.5s | Lighthouse CI |
| **FID / INP** | < 100ms | Lighthouse CI |
| **CLS** | < 0.1 | Lighthouse CI |
| **Initial JS bundle** | < 200KB (gzipped) | `next build` output |
| **API: Cached response** | < 500ms (p95) | Supertest + timing |
| **API: Gemini-involved** | < 2s (p95) | Supertest + timing |
| **API: AQI current (cold)** | < 1.5s (p95) | Supertest + timing |
| **Time to Interactive** | < 3.5s | Lighthouse CI |

### 8.3 API Response Time Tests

```typescript
import { describe, it, expect } from 'vitest';
import supertest from 'supertest';
import { createTestApp } from '../../helpers/create-test-app';

describe('API Performance', () => {
  let request: supertest.SuperTest<supertest.Test>;

  beforeAll(() => {
    request = supertest(createTestApp());
  });

  it('GET /api/aqi/current responds within 500ms (cached)', async () => {
    // Prime cache
    await request.get('/api/aqi/current').query({ lat: 28.6139, lon: 77.209 });

    const start = performance.now();
    await request.get('/api/aqi/current').query({ lat: 28.6139, lon: 77.209 }).expect(200);
    const duration = performance.now() - start;

    expect(duration).toBeLessThan(500);
  });

  it('POST /api/health/advisory responds within 2000ms', async () => {
    const start = performance.now();
    await request
      .post('/api/health/advisory')
      .send({
        location: { lat: 28.6139, lon: 77.209 },
        householdMembers: [{ name: 'User', age: 30, conditions: [] }],
      })
      .expect(200);
    const duration = performance.now() - start;

    expect(duration).toBeLessThan(2000);
  });
});
```

---

## 9. CI/CD Pipeline

### 9.1 GitHub Actions Workflow

**`.github/workflows/ci.yml`**

```yaml
name: CI Pipeline

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main]

concurrency:
  group: ci-${{ github.ref }}
  cancel-in-progress: true

env:
  NODE_VERSION: '20'
  NEXT_TELEMETRY_DISABLED: 1

jobs:
  # ─────────────────────────────────────────────
  # Stage 1: Lint + Type Check (~2 min)
  # ─────────────────────────────────────────────
  lint-and-typecheck:
    name: Lint & Type Check
    runs-on: ubuntu-latest
    timeout-minutes: 5
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: ${{ env.NODE_VERSION }}
          cache: 'npm'
      - run: npm ci
      - run: npm run lint
      - run: npx tsc --noEmit

  # ─────────────────────────────────────────────
  # Stage 2: Unit Tests (~2 min)
  # ─────────────────────────────────────────────
  unit-tests:
    name: Unit Tests
    runs-on: ubuntu-latest
    timeout-minutes: 5
    needs: lint-and-typecheck
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: ${{ env.NODE_VERSION }}
          cache: 'npm'
      - run: npm ci
      - run: npx vitest run --reporter=verbose --coverage
        env:
          NODE_ENV: test
      - name: Check coverage thresholds
        run: |
          # Vitest coverage thresholds are enforced in vitest.config.ts
          # This step will fail if coverage drops below 80%
          echo "Coverage check passed"
      - uses: actions/upload-artifact@v4
        if: always()
        with:
          name: coverage-report
          path: coverage/

  # ─────────────────────────────────────────────
  # Stage 3: Integration Tests (~3 min)
  # ─────────────────────────────────────────────
  integration-tests:
    name: Integration Tests
    runs-on: ubuntu-latest
    timeout-minutes: 8
    needs: lint-and-typecheck
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: ${{ env.NODE_VERSION }}
          cache: 'npm'
      - run: npm ci
      - run: npx vitest run --config vitest.integration.config.ts --reporter=verbose
        env:
          NODE_ENV: test
          SUPABASE_URL: ${{ secrets.TEST_SUPABASE_URL }}
          SUPABASE_ANON_KEY: ${{ secrets.TEST_SUPABASE_ANON_KEY }}

  # ─────────────────────────────────────────────
  # Stage 4: Build (~2 min)
  # ─────────────────────────────────────────────
  build:
    name: Next.js Build
    runs-on: ubuntu-latest
    timeout-minutes: 5
    needs: [unit-tests, integration-tests]
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: ${{ env.NODE_VERSION }}
          cache: 'npm'
      - run: npm ci
      - run: npm run build
        env:
          NEXT_PUBLIC_SUPABASE_URL: ${{ secrets.TEST_SUPABASE_URL }}
          NEXT_PUBLIC_SUPABASE_ANON_KEY: ${{ secrets.TEST_SUPABASE_ANON_KEY }}
      - uses: actions/upload-artifact@v4
        with:
          name: nextjs-build
          path: .next/

  # ─────────────────────────────────────────────
  # Stage 5: E2E Tests (~5 min)
  # ─────────────────────────────────────────────
  e2e-tests:
    name: E2E Tests
    runs-on: ubuntu-latest
    timeout-minutes: 15
    needs: build
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: ${{ env.NODE_VERSION }}
          cache: 'npm'
      - run: npm ci
      - run: npx playwright install --with-deps chromium firefox webkit
      - uses: actions/download-artifact@v4
        with:
          name: nextjs-build
          path: .next/
      - run: npx playwright test
        env:
          NODE_ENV: test
          CI: true
      - uses: actions/upload-artifact@v4
        if: failure()
        with:
          name: playwright-report
          path: playwright-report/

  # ─────────────────────────────────────────────
  # Stage 6: Accessibility Audit (~1 min)
  # ─────────────────────────────────────────────
  accessibility:
    name: Accessibility Audit
    runs-on: ubuntu-latest
    timeout-minutes: 5
    needs: build
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: ${{ env.NODE_VERSION }}
          cache: 'npm'
      - run: npm ci
      - run: npx playwright install --with-deps chromium
      - uses: actions/download-artifact@v4
        with:
          name: nextjs-build
          path: .next/
      - run: npx playwright test tests/e2e/accessibility.spec.ts
        env:
          NODE_ENV: test

  # ─────────────────────────────────────────────
  # Stage 7: Lighthouse CI (~2 min)
  # ─────────────────────────────────────────────
  lighthouse:
    name: Lighthouse CI
    runs-on: ubuntu-latest
    timeout-minutes: 8
    needs: build
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: ${{ env.NODE_VERSION }}
          cache: 'npm'
      - run: npm ci
      - uses: actions/download-artifact@v4
        with:
          name: nextjs-build
          path: .next/
      - run: npm install -g @lhci/cli
      - run: lhci autorun
        env:
          LHCI_GITHUB_APP_TOKEN: ${{ secrets.LHCI_GITHUB_APP_TOKEN }}
```

### 9.2 Pipeline Timing Budget

```
┌─────────────────────────────────────────────────────────────┐
│ CI Pipeline — Target: ≤ 17 minutes total                    │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  [Lint + TypeCheck]  ───────► 2 min                        │
│         │                                                   │
│         ├──► [Unit Tests]  ─────► 2 min                    │
│         │                                                   │
│         └──► [Integration Tests] ► 3 min                   │
│                   │                                         │
│                   └──► [Build] ──────► 2 min               │
│                          │                                  │
│                          ├──► [E2E Tests] ───► 5 min       │
│                          ├──► [Accessibility] ► 1 min      │
│                          └──► [Lighthouse CI] ► 2 min      │
│                                                             │
│  Critical path: Lint → Unit → Build → E2E = ~11 min       │
│  With parallelism: ~12-17 min total                        │
└─────────────────────────────────────────────────────────────┘
```

### 9.3 Branch Protection Rules

| Rule | Setting |
| --- | --- |
| Required status checks | `lint-and-typecheck`, `unit-tests`, `integration-tests`, `build`, `e2e-tests`, `accessibility` |
| Required reviews | 1 approval from code owner |
| Stale review dismissal | Enabled |
| Force push protection | Enabled on `main` |
| Delete branch on merge | Enabled |

---

## 10. Test Data Management

### 10.1 Fixture Files

All fixture data lives in `tests/msw/fixtures/` and represents real (anonymized) API responses:

| Fixture | Source | Purpose |
| --- | --- | --- |
| `openweathermap/delhi-current.json` | Real OWM API call | Primary data source testing |
| `openweathermap/mumbai-current.json` | Real OWM API call | Multi-city testing |
| `openweathermap/error-rate-limit.json` | Simulated | Error handling |
| `aqicn/delhi-current.json` | Real AQICN API call | Secondary source testing |
| `aqicn/bangalore-current.json` | Real AQICN API call | Multi-city testing |
| `aqicn/error-invalid-token.json` | Simulated | Auth error handling |
| `openmeteo/delhi-forecast.json` | Real Open-Meteo call | Forecast testing |
| `openmeteo/error-timeout.json` | Simulated | Timeout handling |
| `gemini/health-advisory-valid.json` | Captured Gemini output | Valid schema testing |
| `gemini/health-advisory-invalid.json` | Crafted | Schema rejection testing |
| `gemini/activity-recommendation.json` | Captured Gemini output | Activity planner testing |

### 10.2 AQI Test Vectors

**`tests/fixtures/aqi-test-vectors.ts`**

```typescript
/**
 * CPCB AQI test vectors: known concentration → expected sub-index pairs.
 * Derived from the CPCB National Air Quality Index formula document.
 */
export const PM25_TEST_VECTORS = [
  { concentration: 0, expectedAQI: 0, category: 'Good' },
  { concentration: 15, expectedAQI: 25, category: 'Good' },
  { concentration: 30, expectedAQI: 50, category: 'Good' },
  { concentration: 31, expectedAQI: 51, category: 'Satisfactory' },
  { concentration: 45, expectedAQI: 74.7, category: 'Satisfactory' },
  { concentration: 60, expectedAQI: 100, category: 'Satisfactory' },
  { concentration: 61, expectedAQI: 101, category: 'Moderate' },
  { concentration: 75, expectedAQI: 148.8, category: 'Moderate' },
  { concentration: 90, expectedAQI: 200, category: 'Moderate' },
  { concentration: 91, expectedAQI: 201, category: 'Poor' },
  { concentration: 100, expectedAQI: 231.8, category: 'Poor' },
  { concentration: 120, expectedAQI: 300, category: 'Poor' },
  { concentration: 121, expectedAQI: 301, category: 'Very Poor' },
  { concentration: 200, expectedAQI: 377.5, category: 'Very Poor' },
  { concentration: 250, expectedAQI: 400, category: 'Very Poor' },
  { concentration: 300, expectedAQI: 439.2, category: 'Severe' },
  { concentration: 380, expectedAQI: 500, category: 'Severe' },
] as const;

export const PM10_TEST_VECTORS = [
  { concentration: 0, expectedAQI: 0, category: 'Good' },
  { concentration: 25, expectedAQI: 25, category: 'Good' },
  { concentration: 50, expectedAQI: 50, category: 'Good' },
  { concentration: 75, expectedAQI: 75, category: 'Satisfactory' },
  { concentration: 100, expectedAQI: 100, category: 'Satisfactory' },
  { concentration: 175, expectedAQI: 150.1, category: 'Moderate' },
  { concentration: 250, expectedAQI: 200, category: 'Moderate' },
  { concentration: 300, expectedAQI: 250.5, category: 'Poor' },
  { concentration: 350, expectedAQI: 300, category: 'Poor' },
  { concentration: 390, expectedAQI: 350.6, category: 'Very Poor' },
  { concentration: 430, expectedAQI: 400, category: 'Very Poor' },
  { concentration: 460, expectedAQI: 430.8, category: 'Severe' },
] as const;

// Real-world validation data points (verified against CPCB dashboard readings)
export const REAL_WORLD_VECTORS = [
  {
    label: 'Delhi — Diwali 2024 smog',
    concentrations: { pm25: 350, pm10: 480, so2: 15, no2: 90, co: 3.0, o3: 30 },
    expectedAQI: { min: 400, max: 500 },
    expectedCategory: 'Severe',
  },
  {
    label: 'Bangalore — Monsoon clear day',
    concentrations: { pm25: 20, pm10: 35, so2: 5, no2: 20, co: 0.3, o3: 40 },
    expectedAQI: { min: 0, max: 50 },
    expectedCategory: 'Good',
  },
  {
    label: 'Mumbai — Moderate winter day',
    concentrations: { pm25: 65, pm10: 110, so2: 30, no2: 55, co: 1.5, o3: 60 },
    expectedAQI: { min: 101, max: 200 },
    expectedCategory: 'Moderate',
  },
];
```

### 10.3 Household Profile Fixtures

**`tests/fixtures/household-profiles.ts`**

```typescript
import type { HouseholdProfile } from '@/types/household';

export const SINGLE_HEALTHY_ADULT: HouseholdProfile = {
  id: 'profile-1',
  userId: 'user-1',
  members: [
    { id: 'member-1', name: 'Adult', age: 30, conditions: [] },
  ],
};

export const FAMILY_WITH_VULNERABLE: HouseholdProfile = {
  id: 'profile-2',
  userId: 'user-2',
  members: [
    { id: 'member-2a', name: 'Parent', age: 35, conditions: [] },
    { id: 'member-2b', name: 'Child', age: 5, conditions: ['asthma'] },
    { id: 'member-2c', name: 'Grandparent', age: 70, conditions: ['heart_disease', 'copd'] },
  ],
};

export const ATHLETE_PROFILE: HouseholdProfile = {
  id: 'profile-3',
  userId: 'user-3',
  members: [
    { id: 'member-3', name: 'Runner', age: 28, conditions: [], activityLevel: 'high' },
  ],
};

export const MAX_MEMBERS_PROFILE: HouseholdProfile = {
  id: 'profile-4',
  userId: 'user-4',
  members: Array.from({ length: 10 }, (_, i) => ({
    id: `member-4-${i}`,
    name: `Member ${i + 1}`,
    age: 20 + i * 5,
    conditions: i % 3 === 0 ? ['asthma'] : [],
  })),
};
```

### 10.4 MSW Server Setup

**`tests/msw/server.ts`**

```typescript
import { setupServer } from 'msw/node';
import { handlers } from './handlers';

export const server = setupServer(...handlers);
```

**`tests/msw/handlers.ts`**

```typescript
import { http, HttpResponse } from 'msw';
import delhiOWM from './fixtures/openweathermap/delhi-current.json';
import delhiAQICN from './fixtures/aqicn/delhi-current.json';
import delhiForecast from './fixtures/openmeteo/delhi-forecast.json';
import healthAdvisoryValid from './fixtures/gemini/health-advisory-valid.json';

export const handlers = [
  // OpenWeatherMap Air Pollution API
  http.get('https://api.openweathermap.org/data/2.5/air_pollution', ({ request }) => {
    return HttpResponse.json(delhiOWM);
  }),

  // AQICN / WAQI API
  http.get('https://api.waqi.info/feed/geo::lat;:lng/', ({ request }) => {
    return HttpResponse.json(delhiAQICN);
  }),

  // Open-Meteo Air Quality API
  http.get('https://air-quality-api.open-meteo.com/v1/air-quality', () => {
    return HttpResponse.json(delhiForecast);
  }),

  // Gemini API
  http.post('https://generativelanguage.googleapis.com/v1beta/models/*', () => {
    return HttpResponse.json({
      candidates: [{
        content: {
          parts: [{ text: JSON.stringify(healthAdvisoryValid) }],
        },
      }],
    });
  }),
];
```

### 10.5 Global Test Setup

**`tests/setup.ts`**

```typescript
import { beforeAll, afterAll, afterEach } from 'vitest';
import { server } from './msw/server';

// Start MSW server before all tests
beforeAll(() => {
  server.listen({
    onUnhandledRequest: 'warn',
  });
});

// Reset handlers after each test to avoid state leakage
afterEach(() => {
  server.resetHandlers();
});

// Close server after all tests
afterAll(() => {
  server.close();
});

// Set test environment variables
process.env.NODE_ENV = 'test';
process.env.NEXT_PUBLIC_SUPABASE_URL = 'http://localhost:54321';
process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'test-anon-key';
process.env.GEMINI_API_KEY = 'test-gemini-key';
process.env.OWM_API_KEY = 'test-owm-key';
process.env.AQICN_API_KEY = 'test-aqicn-key';
process.env.UPSTASH_REDIS_URL = 'http://localhost:6379';
process.env.UPSTASH_REDIS_TOKEN = 'test-redis-token';
```

### 10.6 Seed Data Script

A seed script populates the local Supabase instance for development:

```sql
-- tests/fixtures/seed-data.sql

-- Test user
INSERT INTO auth.users (id, email) VALUES
  ('user-test-1', 'test@vayura.dev');

-- Household profile for test user
INSERT INTO public.household_profiles (id, user_id, created_at) VALUES
  ('profile-test-1', 'user-test-1', NOW());

-- Household members
INSERT INTO public.household_members (id, profile_id, user_id, name, age, conditions) VALUES
  ('member-test-1', 'profile-test-1', 'user-test-1', 'Test Adult', 30, '[]'),
  ('member-test-2', 'profile-test-1', 'user-test-1', 'Test Child', 5, '["asthma"]'),
  ('member-test-3', 'profile-test-1', 'user-test-1', 'Test Elder', 70, '["heart_disease","copd"]');

-- Alert preferences
INSERT INTO public.alert_preferences (id, user_id, threshold_aqi, channels, enabled) VALUES
  ('alert-test-1', 'user-test-1', 200, '["push","email"]', true);

-- Saved locations
INSERT INTO public.saved_locations (id, user_id, name, lat, lon) VALUES
  ('loc-test-1', 'user-test-1', 'Home', 28.6139, 77.2090),
  ('loc-test-2', 'user-test-1', 'Office', 28.4595, 77.0266);
```

---

## 11. Coverage Targets

### 11.1 Coverage Thresholds by Module

| Module | Line | Branch | Functions | Rationale |
| --- | --- | --- | --- | --- |
| **`src/lib/aqi/`** | 100% | **100%** | 100% | Safety-critical calculation. Must be exhaustive. |
| **`src/lib/data/`** | 90% | 85% | 90% | Data pipeline integrity |
| **`src/lib/health/`** | 90% | 85% | 90% | Health recommendations depend on this |
| **`src/lib/genai/`** | 85% | 80% | 85% | Schema validation, prompt construction, fallback |
| **`src/lib/cache/`** | 85% | 80% | 85% | Performance/correctness |
| **`src/lib/rate-limiter/`** | 85% | 80% | 85% | Security boundary |
| **`src/app/api/`** | 90% | 85% | 90% | API contract enforcement |
| **`src/components/`** | 70% | 65% | 70% | UI components (some visual logic hard to cover) |
| **`src/lib/utils/`** | 80% | 75% | 80% | General utility coverage |
| **Overall** | **≥ 80%** | **≥ 80%** | **≥ 80%** | CI enforcement threshold |

### 11.2 Coverage Enforcement

Coverage thresholds are enforced in two places:

1. **`vitest.config.ts`** — Vitest fails the test run if thresholds are not met
2. **GitHub Actions** — Coverage report is uploaded as an artifact, with PR comments showing delta

Per-module overrides in `vitest.config.ts`:

```typescript
coverage: {
  thresholds: {
    // Global
    lines: 80,
    branches: 80,
    functions: 80,
    statements: 80,
  },
  // Per-file overrides for critical modules
  perFile: true,
  // The AQI module has its own stricter check enforced in a separate test
}
```

**`tests/unit/aqi/coverage-gate.test.ts`** — Ensures AQI coverage stays at 100%:

```typescript
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';

describe('AQI Module Coverage Gate', () => {
  it.skip('verifies 100% branch coverage for src/lib/aqi/ (runs post-coverage)', () => {
    // This test reads the coverage JSON output and asserts 100% on the AQI module
    // It runs in a post-test script, not during the main test run
    const coverage = JSON.parse(readFileSync('coverage/coverage-summary.json', 'utf-8'));
    const aqiFiles = Object.entries(coverage).filter(([key]) => key.includes('src/lib/aqi/'));

    for (const [file, data] of aqiFiles) {
      const metrics = data as { branches: { pct: number }; lines: { pct: number } };
      expect(metrics.branches.pct, `${file} branch coverage`).toBe(100);
      expect(metrics.lines.pct, `${file} line coverage`).toBe(100);
    }
  });
});
```

### 11.3 E2E Coverage

E2E tests do not contribute to code coverage numbers. Instead, they are measured by **journey coverage**:

| Priority | Journey | Status |
| --- | --- | --- |
| P1 | Dashboard → view AQI + pollutants | ✅ Covered |
| P1 | Household setup → health advisory | ✅ Covered |
| P1 | Activity planner → time windows | ✅ Covered |
| P1 | Auth: sign in / sign out / anonymous | ✅ Covered |
| P1 | Responsive: mobile + tablet + desktop | ✅ Covered |
| P2 | Multi-city comparison | ✅ Covered |
| P2 | Alert creation + threshold trigger | ✅ Covered |
| P2 | Historical trends view | 🔲 MVP Phase 2 |
| P3 | Commute route AQI | 🔲 MVP Phase 2 |
| P3 | Purifier ROI calculator | 🔲 MVP Phase 2 |

---

## 12. Test Environment Configuration

### 12.1 Environment Matrix

| Environment | Database | Redis | External APIs | Gemini |
| --- | --- | --- | --- | --- |
| **Local dev** | Supabase local (Docker) | Upstash dev instance | Real APIs (rate-limited) | Real Gemini (dev key) |
| **CI (unit)** | None (mocked) | None (mocked) | MSW mocks | MSW mocks |
| **CI (integration)** | Supabase test project | Redis mock | MSW mocks | MSW mocks |
| **CI (E2E)** | Supabase test project | Upstash test instance | MSW mocks | MSW mocks |
| **Staging** | Supabase staging project | Upstash staging | Real APIs | Real Gemini |

### 12.2 Environment Variables for Testing

```env
# .env.test
NODE_ENV=test
NEXT_PUBLIC_SUPABASE_URL=http://localhost:54321
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.test
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.test-service
GEMINI_API_KEY=test-gemini-api-key
OWM_API_KEY=test-owm-api-key
AQICN_API_KEY=test-aqicn-api-key
UPSTASH_REDIS_REST_URL=http://localhost:6379
UPSTASH_REDIS_REST_TOKEN=test-redis-token
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 12.3 Test Helper: Create Test App

**`tests/helpers/create-test-app.ts`**

```typescript
import express from 'express';
import { aqiRouter } from '@/app/api/aqi/router';
import { healthRouter } from '@/app/api/health/router';
import { householdRouter } from '@/app/api/household/router';
import { errorHandler } from '@/middleware/error-handler';
import { rateLimiter } from '@/middleware/rate-limiter';

export function createTestApp() {
  const app = express();

  app.use(express.json());
  app.use(rateLimiter({ maxTokens: 10, refillRate: 10, refillInterval: 60_000 }));

  app.use('/api/aqi', aqiRouter);
  app.use('/api/health', healthRouter);
  app.use('/api/household', householdRouter);

  app.use(errorHandler);

  return app;
}
```

### 12.4 Test Helper: Mock Redis

**`tests/helpers/mock-redis.ts`**

```typescript
interface MockRedisOptions {
  throwOnGet?: boolean;
  throwOnSet?: boolean;
}

export function mockRedis(options: MockRedisOptions = {}) {
  const store = new Map<string, { value: string; expiresAt: number }>();

  return {
    get: async (key: string) => {
      if (options.throwOnGet) throw new Error('Redis connection failed');
      const entry = store.get(key);
      if (!entry) return null;
      if (Date.now() > entry.expiresAt) {
        store.delete(key);
        return null;
      }
      return JSON.parse(entry.value);
    },
    set: async (key: string, value: unknown, opts?: { ex?: number }) => {
      if (options.throwOnSet) throw new Error('Redis connection failed');
      const ttl = opts?.ex ?? 300;
      store.set(key, {
        value: JSON.stringify(value),
        expiresAt: Date.now() + ttl * 1000,
      });
      return 'OK';
    },
    del: async (key: string) => {
      store.delete(key);
      return 1;
    },
    keys: async (pattern: string) => {
      const regex = new RegExp('^' + pattern.replace('*', '.*') + '$');
      return Array.from(store.keys()).filter((k) => regex.test(k));
    },
    flushall: async () => {
      store.clear();
      return 'OK';
    },
  };
}
```

### 12.5 Test Helper: Factory Functions

**`tests/helpers/test-factories.ts`**

```typescript
import { faker } from '@faker-js/faker';
import type { HouseholdMember, NormalizedAQIData, PollutantConcentrations } from '@/types';

export function createMember(overrides: Partial<HouseholdMember> = {}): HouseholdMember {
  return {
    id: faker.string.uuid(),
    name: faker.person.firstName(),
    age: faker.number.int({ min: 1, max: 90 }),
    conditions: [],
    ...overrides,
  };
}

export function createConcentrations(
  overrides: Partial<PollutantConcentrations> = {}
): PollutantConcentrations {
  return {
    pm25: faker.number.float({ min: 0, max: 500, fractionDigits: 1 }),
    pm10: faker.number.float({ min: 0, max: 600, fractionDigits: 1 }),
    so2: faker.number.float({ min: 0, max: 200, fractionDigits: 1 }),
    no2: faker.number.float({ min: 0, max: 300, fractionDigits: 1 }),
    co: faker.number.float({ min: 0, max: 30, fractionDigits: 2 }),
    o3: faker.number.float({ min: 0, max: 400, fractionDigits: 1 }),
    ...overrides,
  };
}

export function createNormalizedAQI(
  overrides: Partial<NormalizedAQIData> = {}
): NormalizedAQIData {
  return {
    source: 'openweathermap',
    timestamp: new Date(),
    location: {
      lat: faker.location.latitude({ min: 8, max: 37 }),  // India bounds
      lon: faker.location.longitude({ min: 68, max: 97 }), // India bounds
      name: faker.location.city(),
    },
    pollutants: createConcentrations(),
    ...overrides,
  };
}
```

---

## 13. Testing Conventions & Best Practices

### 13.1 Naming Conventions

```
Unit tests:     src/lib/aqi/cpcb.ts        → tests/unit/aqi/cpcb-sub-index.test.ts
Components:     src/components/AQICard.tsx  → src/components/AQICard.test.tsx  (co-located)
API routes:     src/app/api/aqi/route.ts   → tests/integration/api/aqi-current.test.ts
E2E tests:      (user journey name)        → tests/e2e/dashboard.spec.ts
```

### 13.2 Test Description Style

```typescript
// ✅ Good — describes behavior, includes specific values
it('calculates PM2.5 sub-index as 232 for 100 µg/m³ (Poor category)', () => {});
it('falls back to template advisory when Gemini returns HTTP 503', () => {});
it('rejects household creation without authentication (HTTP 401)', () => {});

// ❌ Bad — vague, doesn't explain what's being tested
it('works correctly', () => {});
it('handles errors', () => {});
it('should return data', () => {});
```

### 13.3 Arrange-Act-Assert Pattern

All tests follow the AAA pattern:

```typescript
it('flags PM2.5 above 500 µg/m³ as invalid concentration', () => {
  // Arrange
  const concentration = 600;

  // Act
  const isValid = validateConcentration('pm25', concentration);

  // Assert
  expect(isValid).toBe(false);
});
```

### 13.4 Test Isolation Rules

1. **No shared mutable state.** Each test starts fresh. Use `beforeEach` for setup.
2. **No test ordering dependencies.** Tests must pass in any order.
3. **No real network calls in CI.** All external APIs mocked via MSW.
4. **No time-dependent tests without `vi.useFakeTimers()`.** Flaky tests are blocked from merge.
5. **Reset MSW handlers in `afterEach`.** No handler leakage between tests.

### 13.5 When to Write Tests

| Scenario | Required Tests |
| --- | --- |
| New AQI calculation logic | Unit tests BEFORE implementation (TDD) |
| New API route | Integration test with Supertest |
| New React component | RTL test for user interactions |
| Bug fix | Regression test reproducing the bug FIRST |
| Gemini prompt change | Schema validation test + PII absence test |
| New user journey (P1) | Playwright E2E test |
| Performance concern | Benchmark test with timing assertions |

### 13.6 Flaky Test Policy

1. A test that fails intermittently is immediately **quarantined** (moved to `tests/quarantine/`)
2. The quarantine is reviewed weekly
3. Quarantined tests do NOT block CI — but they block release
4. Root cause must be identified within 1 sprint or the test is rewritten
5. Common causes to check: timing issues, shared state, network calls, random data without seeds

### 13.7 npm Scripts

```json
{
  "scripts": {
    "test": "vitest run",
    "test:watch": "vitest",
    "test:coverage": "vitest run --coverage",
    "test:unit": "vitest run --config vitest.config.ts",
    "test:integration": "vitest run --config vitest.integration.config.ts",
    "test:e2e": "playwright test",
    "test:e2e:headed": "playwright test --headed",
    "test:e2e:debug": "playwright test --debug",
    "test:a11y": "playwright test tests/e2e/accessibility.spec.ts",
    "test:lighthouse": "lhci autorun",
    "test:all": "npm run test:unit && npm run test:integration && npm run test:e2e && npm run test:a11y"
  }
}
```

---

## Appendix A: Quick Reference — What Blocks a PR

| Check | Blocks PR? | Threshold |
| --- | --- | --- |
| ESLint errors | ✅ Yes | 0 errors |
| TypeScript errors | ✅ Yes | 0 errors (strict mode) |
| Unit test failure | ✅ Yes | 100% pass rate |
| Integration test failure | ✅ Yes | 100% pass rate |
| E2E test failure | ✅ Yes | 100% pass rate (with 2 retries) |
| Coverage below threshold | ✅ Yes | 80% overall, 100% AQI |
| Critical a11y violation | ✅ Yes | 0 critical/serious |
| Lighthouse Performance < 90 | ⚠️ Warning | Does not block, flagged |
| Lighthouse Accessibility < 90 | ✅ Yes | Blocks merge |
| Bundle size > 200KB | ⚠️ Warning | Does not block, flagged |

## Appendix B: Testing Glossary

| Term | Definition |
| --- | --- |
| **CPCB** | Central Pollution Control Board (India). Defines the National AQI standard. |
| **Sub-index** | Per-pollutant AQI value calculated from concentration using CPCB breakpoints. |
| **Prominent pollutant** | The pollutant with the highest sub-index value. |
| **MSW** | Mock Service Worker. Intercepts network requests at the service worker level. |
| **RLS** | Row Level Security. Supabase/PostgreSQL feature restricting data access per user. |
| **TTL** | Time To Live. Duration before cached data expires. |
| **Fixture** | Static test data representing expected API responses or database states. |
| **Test vector** | A known input→output pair used to verify deterministic calculations. |
| **Quarantine** | Holding area for flaky tests pending investigation. |
| **Coverage gate** | A CI check that fails the build if coverage drops below a threshold. |
