"use client";

/**
 * VAYURA — Air Quality Intelligence Platform
 * src/components/ForecastSection.tsx
 *
 * Milestone 2 Step 4 — 48-Hour Forecast Chart, Hourly Timeline & Trend Indicator
 *
 * Renders a pure-SVG line chart of hourly PM2.5 forecast data from
 * UnifiedForecastResponse. No charting library required.
 *
 * CONSTRAINTS:
 * - No fabricated confidence bands or uncertainty intervals.
 * - Forecast PM2.5 concentrations are plotted; AQI sub-index is NOT computed here.
 * - Uses CPCB PM2.5 breakpoint boundaries for reference lines and colouring.
 * - Does not modify or reference Steps 1–3 components.
 */

import { useCallback, useMemo, useRef, useState } from "react";
import type { UnifiedForecastResponse } from "@/lib/data/types";
import { CPCB_CATEGORIES } from "@/lib/aqi/types";
import { TrendingDown, TrendingUp, Minus, AlertTriangle, Loader2 } from "lucide-react";

const REFERENCE_Y_VALUES = [30, 60, 90, 120, 250] as const;
const CHART_HEIGHT = 220;
const CHART_PADDING = { top: 16, right: 12, bottom: 36, left: 44 };
const Y_MAX = 300;
const Y_MIN = 0;

function concToY(conc: number, chartInnerHeight: number): number {
  const clamped = Math.min(Y_MAX, Math.max(Y_MIN, conc));
  return chartInnerHeight - ((clamped - Y_MIN) / (Y_MAX - Y_MIN)) * chartInnerHeight;
}

function formatHourLabel(iso: string, showDate: boolean): string {
  const d = new Date(iso);
  const hhmm = d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false });
  if (!showDate) return hhmm;
  return d.toLocaleDateString([], { weekday: "short" }) + " " + hhmm;
}

function pm25ToCategory(conc: number): string {
  if (conc <= 30) return "Good";
  if (conc <= 60) return "Satisfactory";
  if (conc <= 90) return "Moderate";
  if (conc <= 120) return "Poor";
  if (conc <= 250) return "Very Poor";
  return "Severe";
}

function pm25ToColor(conc: number): string {
  if (conc <= 30) return CPCB_CATEGORIES["Good"].colorHex;
  if (conc <= 60) return CPCB_CATEGORIES["Satisfactory"].colorHex;
  if (conc <= 90) return CPCB_CATEGORIES["Moderate"].colorHex;
  if (conc <= 120) return CPCB_CATEGORIES["Poor"].colorHex;
  if (conc <= 250) return CPCB_CATEGORIES["Very Poor"].colorHex;
  return CPCB_CATEGORIES["Severe"].colorHex;
}

function calcTrend(
  current: number,
  future: number
): { direction: "improving" | "stable" | "worsening" } {
  if (current === 0) return { direction: "stable" };
  const pct = ((future - current) / current) * 100;
  if (pct < -10) return { direction: "improving" };
  if (pct > 10) return { direction: "worsening" };
  return { direction: "stable" };
}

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
      className="pointer-events-none absolute z-10 rounded-xl border border-white/15 bg-[#0d1a3a]/95 backdrop-blur-sm px-3 py-2 shadow-xl text-xs"
      style={{ left: tip.x + 10, top: tip.y - 54 }}
    >
      <p className="font-semibold text-white/70">
        {new Date(tip.timestamp).toLocaleString([], {
          weekday: "short",
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
        })}
      </p>
      <p className="mt-0.5">
        <span className="font-black text-sm" style={{ color }}>{tip.conc.toFixed(1)}</span>
        <span className="text-white/40"> µg/m³ PM2.5</span>
      </p>
      <p style={{ color }} className="font-semibold">{category}</p>
    </div>
  );
}

interface ForecastChartProps {
  data: UnifiedForecastResponse;
}

export function ForecastChartInner({ data }: ForecastChartProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [tooltip, setTooltip] = useState<TooltipData | null>(null);

  const series = useMemo(() => {
    return data.hourly
      .map((entry, i) => {
        const conc = entry.pollutants["PM25"] ?? null;
        return { timestamp: entry.timestamp, conc, hourIndex: i };
      })
      .filter((p): p is { timestamp: string; conc: number; hourIndex: number } =>
        p.conc !== null && Number.isFinite(p.conc)
      )
      .slice(0, 48);
  }, [data.hourly]);

  if (series.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-white/40">
        No PM2.5 forecast data available for this location.
      </p>
    );
  }

  const innerW = 600;
  const innerH = CHART_HEIGHT - CHART_PADDING.top - CHART_PADDING.bottom;
  const totalW = innerW + CHART_PADDING.left + CHART_PADDING.right;
  const xStep = innerW / Math.max(series.length - 1, 1);

  const ptX = (i: number) => CHART_PADDING.left + i * xStep;
  const ptY = (conc: number) => CHART_PADDING.top + concToY(conc, innerH);

  const linePath = series
    .map((pt, i) => `${i === 0 ? "M" : "L"} ${ptX(i).toFixed(1)} ${ptY(pt.conc).toFixed(1)}`)
    .join(" ");

  // Area fill under the line
  const areaPath = linePath +
    ` L ${ptX(series.length - 1).toFixed(1)} ${(CHART_PADDING.top + innerH).toFixed(1)}` +
    ` L ${ptX(0).toFixed(1)} ${(CHART_PADDING.top + innerH).toFixed(1)} Z`;

  const yTicks = [0, 60, 120, 180, 240, 300];
  const xTicks = series.filter((_, i) => i % 6 === 0);

  const trendFutureIndex = Math.min(6, series.length - 1);
  const trend =
    series.length >= 2
      ? calcTrend(series[0]!.conc, series[trendFutureIndex]!.conc)
      : null;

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
      setTooltip({ x: e.clientX - rect.left, y: e.clientY - rect.top, timestamp: pt.timestamp, conc: pt.conc, hourIndex: pt.hourIndex });
    },
    [series, totalW, xStep]
  );

  const handleMouseLeave = useCallback(() => setTooltip(null), []);

  const TrendIcon = trend?.direction === "improving" ? TrendingDown : trend?.direction === "worsening" ? TrendingUp : Minus;
  const trendColor = trend?.direction === "improving" ? "#34d399" : trend?.direction === "worsening" ? "#f87171" : "#94a3b8";
  const trendLabel = trend?.direction === "improving" ? "Improving" : trend?.direction === "worsening" ? "Worsening" : "Stable";

  return (
    <div className="space-y-4">
      {/* Chart header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-white/80">48-Hour PM2.5 Forecast</h3>
          <p className="text-[10px] text-white/35 mt-0.5">
            {data.provider} · {data.model ?? "Atmospheric model"} · CC BY 4.0
          </p>
        </div>
        <div className="flex items-center gap-2">
          {trend && (
            <span className="flex items-center gap-1 text-xs font-semibold" style={{ color: trendColor }} title="Trend over next 6 hours">
              <TrendIcon className="w-3.5 h-3.5" />
              {trendLabel}
            </span>
          )}
          <span className="rounded-full bg-blue-500/15 border border-blue-500/20 px-2.5 py-0.5 text-[10px] font-bold tracking-wide text-blue-300">
            FORECAST
          </span>
        </div>
      </div>

      {/* SVG chart */}
      <div className="relative select-none overflow-hidden rounded-xl border border-white/8 bg-white/3">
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
          {/* Gradient defs */}
          <defs>
            <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#6366f1" stopOpacity="0.25" />
              <stop offset="100%" stopColor="#6366f1" stopOpacity="0.02" />
            </linearGradient>
          </defs>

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
                  x1={CHART_PADDING.left} y1={y}
                  x2={totalW - CHART_PADDING.right} y2={y}
                  stroke={color} strokeWidth={0.6} strokeDasharray="4 3" opacity={0.4}
                />
                <text x={CHART_PADDING.left - 4} y={parseFloat(y) + 3} fontSize={7} fill={color} textAnchor="end" fontWeight={500} opacity={0.7}>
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
                <line x1={CHART_PADDING.left - 4} y1={y} x2={CHART_PADDING.left} y2={y} stroke="rgba(255,255,255,0.15)" strokeWidth={0.8} />
                <text x={CHART_PADDING.left - 6} y={parseFloat(y) + 3} fontSize={7} fill="rgba(255,255,255,0.3)" textAnchor="end">{v}</text>
              </g>
            );
          })}

          {/* Y-axis label */}
          <text
            x={10} y={CHART_PADDING.top + innerH / 2} fontSize={7} fill="rgba(255,255,255,0.3)"
            textAnchor="middle" transform={`rotate(-90, 10, ${CHART_PADDING.top + innerH / 2})`}
          >
            PM2.5 µg/m³
          </text>

          {/* X-axis base line */}
          <line
            x1={CHART_PADDING.left} y1={CHART_PADDING.top + innerH}
            x2={totalW - CHART_PADDING.right} y2={CHART_PADDING.top + innerH}
            stroke="rgba(255,255,255,0.08)" strokeWidth={1}
          />

          {/* X-axis ticks */}
          {xTicks.map((pt) => {
            const idx = series.indexOf(pt);
            const x = ptX(idx).toFixed(1);
            const isFirst = idx === 0;
            return (
              <g key={pt.timestamp}>
                <line x1={x} y1={CHART_PADDING.top + innerH} x2={x} y2={CHART_PADDING.top + innerH + 4} stroke="rgba(255,255,255,0.15)" strokeWidth={0.8} />
                <text x={x} y={CHART_PADDING.top + innerH + 14} fontSize={7} fill="rgba(255,255,255,0.3)" textAnchor={isFirst ? "start" : "middle"}>
                  {formatHourLabel(pt.timestamp, pt.hourIndex === 0 || pt.hourIndex % 24 < 6)}
                </text>
              </g>
            );
          })}

          {/* Area fill */}
          <path d={areaPath} fill="url(#areaGrad)" />

          {/* Forecast line */}
          <path d={linePath} fill="none" stroke="#6366f1" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />

          {/* Hover dot */}
          {tooltip && (() => {
            const hoveredIdx = series.findIndex((p) => p.timestamp === tooltip.timestamp);
            if (hoveredIdx < 0) return null;
            const pt = series[hoveredIdx]!;
            return (
              <circle cx={ptX(hoveredIdx)} cy={ptY(pt.conc)} r={5} fill={pm25ToColor(pt.conc)} stroke="white" strokeWidth={2} />
            );
          })()}
        </svg>
      </div>

      {/* Disclaimer */}
      <p className="text-[10px] text-white/25 flex items-start gap-1.5">
        <span className="mt-0.5">⚠</span>
        Atmospheric numerical model forecast — not a physical ground measurement.
        Accuracy of longer-horizon forecasts is inherently lower.
      </p>
    </div>
  );
}

export interface ForecastSectionProps {
  loading: boolean;
  error?: string;
  data: UnifiedForecastResponse | null;
}

export default function ForecastSection({ loading, error, data }: ForecastSectionProps) {
  if (loading) {
    return (
      <section aria-label="Forecast loading" className="rounded-2xl border border-white/8 bg-white/3 p-5">
        <div className="mb-4 flex items-center justify-between">
          <div className="h-4 w-44 animate-pulse rounded-lg bg-white/10" />
          <div className="h-5 w-20 animate-pulse rounded-full bg-white/10" />
        </div>
        <div className="flex items-center justify-center h-[220px] gap-2.5 text-sm text-white/30">
          <Loader2 className="w-4 h-4 animate-spin" />
          Loading forecast…
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section role="alert" className="rounded-2xl border border-red-500/20 bg-red-500/8 p-5">
        <div className="flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-red-300">Could not load forecast</p>
            <p className="mt-0.5 text-xs text-red-400/70">{error}</p>
            <p className="mt-1.5 text-xs text-red-400/50">
              Open-Meteo (the forecast provider) may be temporarily slow. The forecast will be retried automatically when you change stations.
            </p>
          </div>
        </div>
      </section>
    );
  }

  if (!data) return null;

  return (
    <section
      aria-label="48-hour air quality forecast"
      className="rounded-2xl border border-white/8 bg-white/3 p-5"
    >
      <ForecastChartInner data={data} />
    </section>
  );
}
