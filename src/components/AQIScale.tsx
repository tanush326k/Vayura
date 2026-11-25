"use client";

/**
 * VAYURA — Air Quality Intelligence Platform
 * src/components/AQIScale.tsx
 *
 * Milestone 2 Step 3 — AQI Scale Bar
 *
 * Renders a horizontal CPCB NAQI color bar (0–500) with:
 * - Colour segments matching the 6 official CPCB categories.
 * - Category boundary labels underneath each segment.
 * - An animated needle/marker positioned at the current AQI value.
 * - Screen-reader accessible description of the current position.
 *
 * CONSTRAINTS:
 * - Accepts only an already-computed CPCBAQIResult; performs no AQI logic.
 * - Renders nothing when data is null, status is not SUCCESS, or aqi is null.
 */

import type { CPCBAQIResult } from "@/lib/aqi/types";
import { CPCB_CATEGORIES } from "@/lib/aqi/types";

const SCALE_MIN = 0;
const SCALE_MAX = 500;

const SEGMENTS = [
  { category: "Good",         low: 0,   high: 50,  color: CPCB_CATEGORIES["Good"].colorHex },
  { category: "Satisfactory", low: 51,  high: 100, color: CPCB_CATEGORIES["Satisfactory"].colorHex },
  { category: "Moderate",     low: 101, high: 200, color: CPCB_CATEGORIES["Moderate"].colorHex },
  { category: "Poor",         low: 201, high: 300, color: CPCB_CATEGORIES["Poor"].colorHex },
  { category: "Very Poor",    low: 301, high: 400, color: CPCB_CATEGORIES["Very Poor"].colorHex },
  { category: "Severe",       low: 401, high: 500, color: CPCB_CATEGORIES["Severe"].colorHex },
] as const;

const SCALE_RANGE = SCALE_MAX - SCALE_MIN;

const SEGMENT_WIDTHS_PCT = SEGMENTS.map(
  (s) => (((s.high - s.low + 1) / SCALE_RANGE) * 100).toFixed(4) + "%"
);

function aqiToPercent(aqi: number): number {
  const clamped = Math.min(SCALE_MAX, Math.max(SCALE_MIN, aqi));
  return (clamped / SCALE_RANGE) * 100;
}

interface AQIScaleProps {
  data: CPCBAQIResult;
}

export default function AQIScale({ data }: AQIScaleProps) {
  if (data.status !== "SUCCESS" || data.aqi === null || data.category === null) {
    return null;
  }

  const aqi = data.aqi;
  const category = data.category;
  const catInfo = CPCB_CATEGORIES[category];
  const markerPct = aqiToPercent(aqi);

  return (
    <section
      aria-label="CPCB National AQI Scale"
      className="rounded-2xl border border-white/8 bg-white/3 px-5 py-4"
    >
      <h3 className="mb-4 text-xs font-semibold uppercase tracking-widest text-white/35">
        CPCB NAQI Scale
      </h3>

      <p className="sr-only">
        Current AQI is {aqi}, which falls in the {category} category (
        {catInfo.aqiLow}–{catInfo.aqiHigh}).
      </p>

      <div className="relative pb-7">
        {/* Colour segments */}
        <div
          className="flex h-3 w-full overflow-hidden rounded-full"
          role="img"
          aria-label="Horizontal AQI colour scale from 0 to 500"
        >
          {SEGMENTS.map((seg, i) => (
            <div
              key={seg.category}
              style={{ width: SEGMENT_WIDTHS_PCT[i], backgroundColor: seg.color }}
              title={`${seg.category}: ${seg.low}–${seg.high}`}
            />
          ))}
        </div>

        {/* Animated marker */}
        <div
          className="absolute top-0 flex flex-col items-center transition-[left] duration-700 ease-out"
          style={{ left: `${markerPct}%`, transform: "translateX(-50%)" }}
          aria-hidden="true"
        >
          {/* Needle stem */}
          <div className="h-3 w-px" style={{ backgroundColor: catInfo.colorHex }} />
          {/* Triangle */}
          <div
            className="h-0 w-0"
            style={{
              borderLeft: "4px solid transparent",
              borderRight: "4px solid transparent",
              borderTop: `5px solid ${catInfo.colorHex}`,
            }}
          />
          {/* AQI value pill */}
          <span
            className="mt-1 rounded-full px-2 py-0.5 text-[10px] font-bold text-white leading-tight"
            style={{ backgroundColor: catInfo.colorHex, boxShadow: `0 2px 8px ${catInfo.colorHex}60` }}
          >
            {aqi}
          </span>
        </div>
      </div>

      {/* Category labels */}
      <div className="flex w-full" aria-hidden="true">
        {SEGMENTS.map((seg, i) => (
          <div
            key={seg.category}
            className="flex flex-col items-start"
            style={{ width: SEGMENT_WIDTHS_PCT[i] }}
          >
            <span
              className="truncate text-[8px] font-medium leading-tight"
              style={{ color: seg.color }}
              title={`${seg.category}: ${seg.low}–${seg.high}`}
            >
              {seg.category}
            </span>
            <span className="text-[8px] text-white/25">{seg.low}</span>
          </div>
        ))}
        <div className="shrink-0">
          <span className="text-[8px] text-white/25">500</span>
        </div>
      </div>
    </section>
  );
}
