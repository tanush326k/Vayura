"use client";

import type { CPCBAQIResult } from "@/lib/aqi/types";
import { CPCB_CATEGORIES } from "@/lib/aqi/types";
import { CATEGORY_PRESENTATION } from "@/lib/aqi/presentation";

const SCALE_MIN = 0;
const SCALE_MAX = 500;
const SCALE_RANGE = SCALE_MAX - SCALE_MIN;

const SEGMENTS = [
  { category: "Good", low: 0, high: 50, color: CPCB_CATEGORIES["Good"].colorHex },
  { category: "Satisfactory", low: 51, high: 100, color: CPCB_CATEGORIES["Satisfactory"].colorHex },
  { category: "Moderate", low: 101, high: 200, color: CPCB_CATEGORIES["Moderate"].colorHex },
  { category: "Poor", low: 201, high: 300, color: CPCB_CATEGORIES["Poor"].colorHex },
  { category: "Very Poor", low: 301, high: 400, color: CPCB_CATEGORIES["Very Poor"].colorHex },
  { category: "Severe", low: 401, high: 500, color: CPCB_CATEGORIES["Severe"].colorHex },
] as const;

const SEGMENT_WIDTHS_PCT = SEGMENTS.map(
  (s) => (((s.high - s.low + 1) / SCALE_RANGE) * 100).toFixed(4) + "%"
);

function aqiToPercent(aqi: number): number {
  const clamped = Math.min(SCALE_MAX, Math.max(SCALE_MIN, aqi));
  return (clamped / SCALE_RANGE) * 100;
}

export default function AQIScale({ data, dark = false }: { data: CPCBAQIResult; dark?: boolean }) {
  if (data.status !== "SUCCESS" || data.aqi === null || data.category === null) {
    return null;
  }

  const aqi = data.aqi;
  const category = data.category;
  const catInfo = CPCB_CATEGORIES[category];
  const pres = CATEGORY_PRESENTATION[category];
  const markerPct = aqiToPercent(aqi);

  return (
    <div aria-label="Air quality index scale position" className="pt-2">
      <div className="flex items-center justify-between mb-2.5 text-xs">
        <span className={`font-semibold ${dark ? "text-[#C5D6CF]" : "text-[#3A4340]"}`}>
          CPCB Scale Spectrum (0–500)
        </span>
        <span
          className="font-semibold"
          style={{ color: dark ? pres.swatchHex : pres.inkHex }}
        >
          {category} · {catInfo.aqiLow}–{catInfo.aqiHigh}
        </span>
      </div>

      <p className="sr-only">
        Current estimated AQI is {aqi}, falling in the {category} range ({catInfo.aqiLow}–{catInfo.aqiHigh}).
      </p>

      <div className="relative pt-7 pb-2">
        <div
          className="absolute top-0 flex flex-col items-center transition-[left] duration-700 ease-out z-10 pointer-events-none"
          style={{ left: `${markerPct}%`, transform: "translateX(-50%)" }}
          aria-hidden="true"
        >
          <span
            className="rounded-full px-2.5 py-0.5 text-[11px] font-bold font-mono shadow-sm border"
            style={{
              backgroundColor: pres.badgeBg,
              color: pres.inkHex,
              borderColor: pres.badgeBorder,
            }}
          >
            {aqi}
          </span>
          <div className={`w-0.5 h-3 mt-0.5 rounded-full ${dark ? "bg-[#F3EFE6]" : "bg-[#141A18]"}`} />
        </div>

        <div
          className={`flex h-3 w-full overflow-hidden rounded-full ring-1 ${
            dark ? "bg-white/10 ring-white/10" : "bg-[#E4DDD0] ring-black/5"
          }`}
          role="img"
          aria-label="AQI color scale from 0 to 500"
        >
          {SEGMENTS.map((seg, i) => (
            <div
              key={seg.category}
              style={{
                width: SEGMENT_WIDTHS_PCT[i],
                backgroundColor: seg.color,
                opacity: category === seg.category ? 1 : 0.42,
              }}
              title={`${seg.category}: ${seg.low}–${seg.high}`}
              className="h-full transition-opacity duration-300"
            />
          ))}
        </div>
      </div>

      <div className="flex w-full pt-1" aria-hidden="true">
        {SEGMENTS.map((seg, i) => {
          const isCurrent = category === seg.category;
          return (
            <div
              key={seg.category}
              className="flex flex-col items-start pr-1"
              style={{ width: SEGMENT_WIDTHS_PCT[i] }}
            >
              <span
                className={`truncate text-[10px] leading-tight ${
                  isCurrent
                    ? dark
                      ? "font-bold text-[#F7F4EC]"
                      : "font-bold text-[#141A18]"
                    : dark
                      ? "font-medium text-[#8DA89F]"
                      : "font-medium text-[#626C68]"
                }`}
              >
                {seg.category}
              </span>
              <span className={`text-[9px] font-mono ${dark ? "text-[#718B82]" : "text-[#8A918D]"}`}>
                {seg.low}
              </span>
            </div>
          );
        })}
        <div className="shrink-0 text-right">
          <span className={`text-[9px] font-mono ${dark ? "text-[#718B82]" : "text-[#8A918D]"}`}>
            500
          </span>
        </div>
      </div>
    </div>
  );
}
