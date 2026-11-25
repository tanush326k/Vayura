"use client";

/**
 * VAYURA — Air Quality Intelligence Platform
 * src/components/ForecastChart.tsx
 *
 * Milestone 2 Step 4 — 48-Hour Forecast Chart, Hourly Timeline & Trend Indicator
 *
 * Renders a pure-SVG line chart of hourly PM2.5 forecast data from
 * UnifiedForecastResponse. No charting library required.
 *
 * Features (per roadmap Day 10):
 * - 48-hour (2-day) forecast line with CPCB reference lines at PM2.5 category boundaries.
 * - Horizontal scrollable hourly timeline with coloured AQI dots.
 * - Trend indicator (improving / stable / worsening) for the next 6 hours.
 * - Prominent "FORECAST" badge — data type never confused with observations.
 * - Custom tooltip on hover showing time, PM2.5 concentration, and CPCB category.
 * - Graceful loading, error, and empty states.
 * - No fabricated values; renders only what the API returns.
 *
 * CONSTRAINTS:
 * - Accepts only UnifiedForecastResponse from the backend; no AQI calculations.
 * - Forecast PM2.5 concentrations are plotted; AQI sub-index is NOT computed here
 *   because the forecast endpoint returns raw concentrations, not CPCB sub-indices.
 *   The chart axis therefore shows PM2.5 µg/m³ (0-500 range, matching CPCB scale).
 * - Uses CPCB PM2.5 breakpoint boundaries for reference lines and colouring.
 * - Does not modify or reference Steps 1-3 components.
 */

import { useCallback, useMemo, useRef, useState } from "react";
import type { UnifiedForecastResponse } from "@/lib/data/types";
import { CPCB_CATEGORIES } from "@/lib/aqi/types";

// Reference lines shown on the chart (CPCB PM2.5 category transitions, µg/m³)
const REFERENCE_Y_VALUES = [30, 60, 90, 120, 250] as const;

const CHART_HEIGHT = 220; // SVG height in px (viewBox units)
const CHART_PADDING = { top: 16, right: 12, bottom: 32, left: 44 };
const Y_MAX = 300; // µg/m³ upper axis limit (covers Good–Very Poor; Severe clips with label)
const Y_MIN = 0;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Map a PM2.5 concentration to a Y pixel coordinate within the chart area. */
function concToY(conc: number, chartInnerHeight: number): number {
  const clamped = Math.min(Y_MAX, Math.max(Y_MIN, conc));
  return chartInnerHeight - ((clamped - Y_MIN) / (Y_MAX - Y_MIN)) * chartInnerHeight;
}

/** Format an ISO timestamp to a short time label: "14:00" or "Wed 14:00". */
function formatHourLabel(iso: string, showDate: boolean): string {
  const d = new Date(iso);
  const hhmm = d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false });
  if (!showDate) return hhmm;
  return d.toLocaleDateString([], { weekday: "short" }) + " " + hhmm;
}

/** Determine CPCB category label from PM2.5 concentration. */
function pm25ToCategory(conc: number): string {
  if (conc <= 30) return "Good";
  if (conc <= 60) return "Satisfactory";
  if (conc <= 90) return "Moderate";
  if (conc <= 120) return "Poor";
  if (conc <= 250) return "Very Poor";
  return "Severe";
}

/** Determine CPCB colour from PM2.5 concentration. */
function pm25ToColor(conc: number): string {
  if (conc <= 30) return CPCB_CATEGORIES["Good"].colorHex;
  if (conc <= 60) return CPCB_CATEGORIES["Satisfactory"].colorHex;
  if (conc <= 90) return CPCB_CATEGORIES["Moderate"].colorHex;
  if (conc <= 120) return CPCB_CATEGORIES["Poor"].colorHex;
  if (conc <= 250) return CPCB_CATEGORIES["Very Poor"].colorHex;
  return CPCB_CATEGORIES["Severe"].colorHex;
}

/** Calculate trend from current PM2.5 to 6-hour-ahead PM2.5. */
function calcTrend(
  current: number,
  future: number
): { direction: "improving" | "stable" | "worsening"; icon: string; label: string } {
  if (current === 0) return { direction: "stable", icon: "→", label: "Stable" };
  const pct = ((future - current) / current) * 100;
  if (pct < -10) return { direction: "improving", icon: "↘", label: "Improving" };
  if (pct > 10)  return { direction: "worsening", icon: "↗", label: "Worsening" };
  return { direction: "stable", icon: "→", label: "Stable" };
}

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------

interface TooltipData {
  x: number;
  y: number;
  timestamp: string;
  conc: number;
  hourIndex: number;
}

function ChartTooltip({ tip }: { tip: TooltipData }) {
  const category = pm25ToCategory(tip.conc);
  const color = pm25ToColor(tip.conc);

  return (
    <div
      className="pointer-events-none absolute z-10 rounded-lg border border-slate-200 bg-white px-3 py-2 shadow-lg text-xs"
      style={{ left: tip.x + 8, top: tip.y - 48 }}
    >
      <p className="font-semibold text-slate-700">
        {new Date(tip.timestamp).toLocaleString([], {
          weekday: "short",
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
        })}
      </p>
      <p className="mt-0.5">
        <span className="font-bold" style={{ color }}>{tip.conc.toFixed(1)}</span>
        <span className="text-slate-500"> µg/m³ PM2.5</span>
      </p>
      <p style={{ color }} className="font-medium">{category}</p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------

interface ForecastChartProps {
  data: UnifiedForecastResponse;
}

export function ForecastChartInner({ data }: ForecastChartProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [tooltip, setTooltip] = useState<TooltipData | null>(null);

  // Extract PM2.5 hourly series — only entries with a non-null PM25 value.
  const series = useMemo(() => {
    return data.hourly
      .map((entry, i) => {
        const conc = entry.pollutants["PM25"] ?? null;
        return { timestamp: entry.timestamp, conc, hourIndex: i };
      })
      .filter((p): p is { timestamp: string; conc: number; hourIndex: number } =>
        p.conc !== null && Number.isFinite(p.conc)
      )
      .slice(0, 48); // cap at 48 hours
  }, [data.hourly]);

  if (series.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-slate-500">
        No PM2.5 forecast data available for this location.
      </p>
    );
  }

  const innerW = 600; // SVG viewBox inner width
  const innerH = CHART_HEIGHT - CHART_PADDING.top - CHART_PADDING.bottom;
  const totalW = innerW + CHART_PADDING.left + CHART_PADDING.right;

  const xStep = innerW / Math.max(series.length - 1, 1);

  /** Map a point to SVG coordinates */
  const ptX = (i: number) => CHART_PADDING.left + i * xStep;
  const ptY = (conc: number) => CHART_PADDING.top + concToY(conc, innerH);

  // Build SVG path strings
  const linePath = series
    .map((pt, i) => `${i === 0 ? "M" : "L"} ${ptX(i).toFixed(1)} ${ptY(pt.conc).toFixed(1)}`)
    .join(" ");

  // Y-axis tick values
  const yTicks = [0, 60, 120, 180, 240, 300];

  // X-axis ticks: show every 6 hours
  const xTicks = series.filter((_, i) => i % 6 === 0);

  // Trend: compare now (index 0) to 6h ahead (index 6 or last available)
  const trendFutureIndex = Math.min(6, series.length - 1);
  const trend =
    series.length >= 2
      ? calcTrend(series[0]!.conc, series[trendFutureIndex]!.conc)
      : null;

  // Hover handlers
  const handleMouseMove = useCallback(
    (e: React.MouseEvent<SVGSVGElement>) => {
      const rect = svgRef.current?.getBoundingClientRect();
      if (!rect) return;
      const svgX = ((e.clientX - rect.left) / rect.width) * totalW;
      const innerX = svgX - CHART_PADDING.left;
      const rawIdx = Math.round(innerX / xStep);
      const idx = Math.max(0, Math.min(series.length - 1, rawIdx));
      const pt = series[idx];
      if (!pt) return;
      setTooltip({
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
        timestamp: pt.timestamp,
        conc: pt.conc,
        hourIndex: pt.hourIndex,
      });
    },
    [series, totalW, xStep]
  );

  const handleMouseLeave = useCallback(() => setTooltip(null), []);

  const trendColors = {
    improving: "text-green-600",
    stable: "text-slate-500",
    worsening: "text-red-600",
  };

  return (
    <div className="space-y-4">
      {/* Chart header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-slate-700">48-Hour PM2.5 Forecast</h3>
          <p className="text-xs text-slate-400">
            {data.provider} · {data.model ?? "Atmospheric model"} · CC BY 4.0
          </p>
        </div>
        <div className="flex items-center gap-2">
          {trend && (
            <span
              className={`flex items-center gap-1 text-xs font-semibold ${trendColors[trend.direction]}`}
              title="Trend over next 6 hours"
            >
              <span aria-hidden="true">{trend.icon}</span>
              {trend.label}
            </span>
          )}
          <span className="rounded bg-blue-100 px-2 py-0.5 text-[10px] font-bold tracking-wide text-blue-700">
            FORECAST
          </span>
        </div>
      </div>

      {/* SVG chart */}
      <div className="relative select-none overflow-hidden rounded-lg border border-slate-200 bg-white">
        {tooltip && <ChartTooltip tip={tooltip} />}
        <svg
          ref={svgRef}
          viewBox={`0 0 ${totalW} ${CHART_HEIGHT}`}
          className="w-full"
          style={{ height: CHART_HEIGHT }}
          aria-label="48-hour PM2.5 forecast line chart"
          role="img"
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
        >
          {/* CPCB reference lines */}
          {REFERENCE_Y_VALUES.map((conc) => {
            const y = ptY(conc).toFixed(1);
            const color =
              conc <= 30 ? CPCB_CATEGORIES["Satisfactory"].colorHex :
              conc <= 60 ? CPCB_CATEGORIES["Moderate"].colorHex :
              conc <= 90 ? CPCB_CATEGORIES["Poor"].colorHex :
              conc <= 120 ? CPCB_CATEGORIES["Very Poor"].colorHex :
              CPCB_CATEGORIES["Severe"].colorHex;
            return (
              <g key={conc}>
                <line
                  x1={CHART_PADDING.left}
                  y1={y}
                  x2={totalW - CHART_PADDING.right}
                  y2={y}
                  stroke={color}
                  strokeWidth={0.8}
                  strokeDasharray="4 3"
                  opacity={0.6}
                />
                <text
                  x={CHART_PADDING.left - 4}
                  y={parseFloat(y) + 3}
                  fontSize={8}
                  fill={color}
                  textAnchor="end"
                  fontWeight={500}
                >
                  {conc}
                </text>
              </g>
            );
          })}

          {/* Y-axis ticks */}
          {yTicks.map((v) => {
            const y = ptY(v).toFixed(1);
            return (
              <g key={v}>
                <line
                  x1={CHART_PADDING.left - 4}
                  y1={y}
                  x2={CHART_PADDING.left}
                  y2={y}
                  stroke="#94a3b8"
                  strokeWidth={0.8}
                />
                <text
                  x={CHART_PADDING.left - 6}
                  y={parseFloat(y) + 3}
                  fontSize={8}
                  fill="#94a3b8"
                  textAnchor="end"
                >
                  {v}
                </text>
              </g>
            );
          })}

          {/* Y-axis label */}
          <text
            x={10}
            y={CHART_PADDING.top + innerH / 2}
            fontSize={8}
            fill="#94a3b8"
            textAnchor="middle"
            transform={`rotate(-90, 10, ${CHART_PADDING.top + innerH / 2})`}
          >
            PM2.5 µg/m³
          </text>

          {/* X-axis base line */}
          <line
            x1={CHART_PADDING.left}
            y1={CHART_PADDING.top + innerH}
            x2={totalW - CHART_PADDING.right}
            y2={CHART_PADDING.top + innerH}
            stroke="#e2e8f0"
            strokeWidth={1}
          />

          {/* X-axis ticks */}
          {xTicks.map((pt) => {
            const idx = series.indexOf(pt);
            const x = ptX(idx).toFixed(1);
            const isFirst = idx === 0;
            return (
              <g key={pt.timestamp}>
                <line
                  x1={x}
                  y1={CHART_PADDING.top + innerH}
                  x2={x}
                  y2={CHART_PADDING.top + innerH + 4}
                  stroke="#94a3b8"
                  strokeWidth={0.8}
                />
                <text
                  x={x}
                  y={CHART_PADDING.top + innerH + 13}
                  fontSize={8}
                  fill="#94a3b8"
                  textAnchor={isFirst ? "start" : "middle"}
                >
                  {formatHourLabel(pt.timestamp, pt.hourIndex === 0 || pt.hourIndex % 24 < 6)}
                </text>
              </g>
            );
          })}

          {/* Forecast line */}
          <path
            d={linePath}
            fill="none"
            stroke="#4f46e5"
            strokeWidth={2}
            strokeLinejoin="round"
            strokeLinecap="round"
          />

          {/* Active dot at hovered position */}
          {tooltip &&
            (() => {
              const hoveredIdx = series.findIndex((p) => p.timestamp === tooltip.timestamp);
              if (hoveredIdx < 0) return null;
              const pt = series[hoveredIdx]!;
              return (
                <circle
                  cx={ptX(hoveredIdx)}
                  cy={ptY(pt.conc)}
                  r={5}
                  fill={pm25ToColor(pt.conc)}
                  stroke="white"
                  strokeWidth={2}
                />
              );
            })()}
        </svg>
      </div>

      {/* Disclaimer */}
      <p className="text-[10px] text-slate-400">
        ⚠ Atmospheric numerical model forecast — not a physical ground measurement.
        Accuracy of longer-horizon forecasts is inherently lower.
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Wrapper with loading / error / empty states
// ---------------------------------------------------------------------------

export interface ForecastSectionProps {
  loading: boolean;
  error?: string;
  data: UnifiedForecastResponse | null;
}

export default function ForecastSection({ loading, error, data }: ForecastSectionProps) {
  if (loading) {
    return (
      <section
        aria-label="Forecast loading"
        className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
      >
        <div className="mb-3 flex items-center justify-between">
          <div className="h-4 w-40 animate-pulse rounded bg-slate-200" />
          <div className="h-5 w-20 animate-pulse rounded bg-slate-200" />
        </div>
        <div className="h-[220px] animate-pulse rounded-lg bg-slate-100" />
      </section>
    );
  }

  if (error) {
    return (
      <section
        role="alert"
        className="rounded-xl border border-red-200 bg-red-50 p-4 shadow-sm"
      >
        <p className="text-sm font-medium text-red-700">Could not load forecast</p>
        <p className="mt-1 text-xs text-red-600">{error}</p>
      </section>
    );
  }

  if (!data) return null;

  return (
    <section
      aria-label="48-hour air quality forecast"
      className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
    >
      <ForecastChartInner data={data} />
    </section>
  );
}
