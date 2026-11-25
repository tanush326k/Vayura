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
 * - Uses inline styles only for the dynamic marker position and CPCB colours
 *   (which are defined as hex in CPCB_CATEGORIES and cannot be arbitrary
 *   Tailwind classes). All layout uses Tailwind utilities.
 */

import type { CPCBAQIResult } from "@/lib/aqi/types";
import { CPCB_CATEGORIES } from "@/lib/aqi/types";

// ---------------------------------------------------------------------------
// Constants — ordered from lowest to highest AQI boundary
// ---------------------------------------------------------------------------

const SCALE_MIN = 0;
const SCALE_MAX = 500;

/** Ordered CPCB category segments with their display ranges. */
const SEGMENTS = [
  { category: "Good",       low: 0,   high: 50,  color: CPCB_CATEGORIES["Good"].colorHex },
  { category: "Satisfactory", low: 51, high: 100, color: CPCB_CATEGORIES["Satisfactory"].colorHex },
  { category: "Moderate",   low: 101, high: 200, color: CPCB_CATEGORIES["Moderate"].colorHex },
  { category: "Poor",       low: 201, high: 300, color: CPCB_CATEGORIES["Poor"].colorHex },
  { category: "Very Poor",  low: 301, high: 400, color: CPCB_CATEGORIES["Very Poor"].colorHex },
  { category: "Severe",     low: 401, high: 500, color: CPCB_CATEGORIES["Severe"].colorHex },
] as const;

/** Total AQI range width for proportion calculations. */
const SCALE_RANGE = SCALE_MAX - SCALE_MIN;

/** Segment widths as a percentage of the full 0–500 scale. */
const SEGMENT_WIDTHS_PCT = SEGMENTS.map(
  (s) => (((s.high - s.low + 1) / SCALE_RANGE) * 100).toFixed(4) + "%"
);

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Converts an AQI value (0–500) to a percentage position (0–100%) along the
 * scale bar, clamped to stay within the bar bounds.
 */
function aqiToPercent(aqi: number): number {
  const clamped = Math.min(SCALE_MAX, Math.max(SCALE_MIN, aqi));
  return (clamped / SCALE_RANGE) * 100;
}

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

interface AQIScaleProps {
  /** Fully computed CPCB AQI result from the backend. */
  data: CPCBAQIResult;
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export default function AQIScale({ data }: AQIScaleProps) {
  // Guard: only render when AQI is successfully computed.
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
      className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
    >
      {/* Section heading */}
      <h3 className="mb-3 text-xs font-semibold uppercase tracking-widest text-slate-500">
        CPCB NAQI Scale
      </h3>

      {/* Screen-reader summary */}
      <p className="sr-only">
        Current AQI is {aqi}, which falls in the {category} category (
        {catInfo.aqiLow}–{catInfo.aqiHigh}).
      </p>

      {/*
       * Scale bar + needle wrapper.
       * position: relative on this div lets the absolute needle be contained.
       * The extra bottom padding (pb-5) gives space for the needle tip + label
       * below the bar without clipping.
       */}
      <div className="relative pb-6">
        {/* Colour segments */}
        <div
          className="flex h-4 w-full overflow-hidden rounded-full"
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

        {/*
         * Animated needle marker.
         * translateX(-50%) centres the needle on its percentage position.
         * Transition on `left` creates a smooth slide when AQI changes.
         */}
        <div
          className="absolute top-0 flex flex-col items-center transition-[left] duration-500"
          style={{
            left: `${markerPct}%`,
            transform: "translateX(-50%)",
          }}
          aria-hidden="true"
        >
          {/* Needle stem — sits on top of the colour bar */}
          <div
            className="h-4 w-0.5"
            style={{ backgroundColor: catInfo.colorHex }}
          />
          {/* Triangle pointer */}
          <div
            className="h-0 w-0"
            style={{
              borderLeft: "5px solid transparent",
              borderRight: "5px solid transparent",
              borderTop: `6px solid ${catInfo.colorHex}`,
            }}
          />
          {/* AQI value label below the pointer */}
          <span
            className="mt-0.5 rounded px-1 text-[10px] font-bold leading-tight text-white"
            style={{ backgroundColor: catInfo.colorHex }}
          >
            {aqi}
          </span>
        </div>
      </div>

      {/* Category boundary labels */}
      <div className="flex w-full" aria-hidden="true">
        {SEGMENTS.map((seg, i) => (
          <div
            key={seg.category}
            className="flex flex-col items-start"
            style={{ width: SEGMENT_WIDTHS_PCT[i] }}
          >
            <span
              className="truncate text-[9px] font-medium leading-tight"
              style={{ color: seg.color }}
              title={`${seg.category}: ${seg.low}–${seg.high}`}
            >
              {seg.category}
            </span>
            <span className="text-[9px] text-slate-400">{seg.low}</span>
          </div>
        ))}
        {/* Final boundary label: 500 */}
        <div className="shrink-0">
          <span className="text-[9px] text-slate-400">500</span>
        </div>
      </div>
    </section>
  );
}
