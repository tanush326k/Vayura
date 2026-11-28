import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import ForecastSection from "@/components/ForecastSection";
import type { HourlyForecastEntry, UnifiedForecastResponse } from "@/lib/data/types";
import { calculateSubIndex } from "@/lib/aqi/cpcb";
import { CPCB_CATEGORIES } from "@/lib/aqi/types";
import {
  CATEGORY_PRESENTATION,
  getForecastHourlyReferenceBadge,
} from "@/lib/aqi/presentation";

vi.mock("@/components/GeminiProvider", () => ({
  useGemini: () => ({ openDrawer: vi.fn() }),
}));

function makeForecastResponse(pm25Values: number[]): UnifiedForecastResponse {
  const baseMs = Date.UTC(2026, 10, 28, 0, 0, 0);
  const hourly: HourlyForecastEntry[] = pm25Values.map((pm25, idx) => ({
    timestamp: new Date(baseMs + idx * 3600_000).toISOString(),
    pollutants: {
      PM25: pm25,
      PM10: pm25 * 1.5,
      NO2: 20,
      O3: 35,
      SO2: null,
      CO: null,
      NH3: null,
      PB: null,
    },
    units: {
      PM25: "ug/m3",
      PM10: "ug/m3",
      NO2: "ug/m3",
      O3: "ug/m3",
      SO2: "ug/m3",
      CO: "mg/m3",
      NH3: "ug/m3",
      PB: "ug/m3",
    },
    dataType: "FORECAST",
  }));

  return {
    provider: "Open-Meteo CAMS",
    model: "cams_global",
    coordinates: { latitude: 28.6139, longitude: 77.209 },
    retrievalTimestamp: new Date(baseMs).toISOString(),
    dataType: "FORECAST",
    forecastDays: 2,
    hourly,
    attribution: {
      name: "Open-Meteo Air Quality API",
      provider: "Open-Meteo",
    },
  };
}

describe("getForecastHourlyReferenceBadge", () => {
  it("aligns strictly with calculateSubIndex and CATEGORY_PRESENTATION across all CPCB PM2.5 boundaries", () => {
    const boundarySamples = [
      0, 30, 31, 60, 61, 90, 91, 120, 121, 250, 251, 350, 600,
    ];

    for (const value of boundarySamples) {
      const sub = calculateSubIndex("PM25", value);
      expect(sub).not.toBeNull();
      const badge = getForecastHourlyReferenceBadge("PM25", value);
      expect(badge).not.toBeNull();

      const expectedStyle = CATEGORY_PRESENTATION[sub!.category];
      expect(badge).toEqual({
        category: sub!.category,
        subIndex: sub!.subIndex,
        swatchHex: CPCB_CATEGORIES[sub!.category].colorHex,
        badgeBg: expectedStyle.darkBadgeBg,
        inkHex: expectedStyle.darkInkHex,
      });
    }
  });

  it("returns null for invalid or negative concentrations", () => {
    expect(getForecastHourlyReferenceBadge("PM25", -1)).toBeNull();
    expect(getForecastHourlyReferenceBadge("PM25", Number.NaN)).toBeNull();
    expect(getForecastHourlyReferenceBadge("PM25", Number.POSITIVE_INFINITY)).toBeNull();
  });
});

describe("ForecastSection", () => {
  it("classifies 3-hour snapshot badges consistently with the rounded displayed concentration", () => {
    // Index 0 -> 30.4 displays as 30 -> Good (not Satisfactory);
    // Index 3 -> 30.6 displays as 31 -> Satisfactory.
    const data = makeForecastResponse([30.4, 25, 25, 30.6, 25, 25]);
    const html = renderToStaticMarkup(
      createElement(ForecastSection, {
        loading: false,
        data,
      })
    );

    expect(html).toContain(">30<");
    expect(html).toContain(">Good<");
    expect(html).toContain(">31<");
    expect(html).toContain(">Satisfactory<");
  });

  it("discloses 1-hour CAMS modeled forecast scope, CPCB reference period, and horizon uncertainty", () => {
    const data = makeForecastResponse([22, 24, 26, 28]);
    const html = renderToStaticMarkup(
      createElement(ForecastSection, {
        loading: false,
        data,
      })
    );

    expect(html).toContain("CAMS Modeled Forecast");
    expect(html).toContain("1-hour modeled");
    expect(html).toContain("24h CPCB NAQI thresholds for visual reference only");
    expect(html).toContain("24–48h horizon");
  });

  it("renders loading, error with retry action, null, and empty-series states safely", () => {
    const loadingHtml = renderToStaticMarkup(
      createElement(ForecastSection, {
        loading: true,
        data: null,
      })
    );
    expect(loadingHtml).toContain("animate-pulse");

    const errorHtml = renderToStaticMarkup(
      createElement(ForecastSection, {
        loading: false,
        data: null,
        error: "Upstream timeout",
        onRetry: vi.fn(),
      })
    );
    expect(errorHtml).toContain('role="alert"');
    expect(errorHtml).toContain("Upstream timeout");
    expect(errorHtml).toContain("Retry Forecast");

    const nullHtml = renderToStaticMarkup(
      createElement(ForecastSection, {
        loading: false,
        data: null,
      })
    );
    expect(nullHtml).toBe("");

    const emptySeriesHtml = renderToStaticMarkup(
      createElement(ForecastSection, {
        loading: false,
        data: makeForecastResponse([]),
      })
    );
    expect(emptySeriesHtml).toContain("forecast records available for this location");
  });
});
