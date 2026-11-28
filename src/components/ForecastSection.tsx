"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import type { UnifiedForecastResponse } from "@/lib/data/types";
import type { PollutantCode } from "@/lib/aqi/types";
import { CPCB_CATEGORIES } from "@/lib/aqi/types";
import { CPCB_BREAKPOINTS } from "@/lib/aqi/breakpoints";
import { getForecastHourlyReferenceBadge } from "@/lib/aqi/presentation";
import { useGemini } from "@/components/GeminiProvider";
import {
  TrendingDown,
  TrendingUp,
  Minus,
  AlertTriangle,
  Calendar,
  Sparkles,
  Flame,
  Leaf,
  RefreshCw,
} from "lucide-react";

type ForecastMetric = "PM25" | "PM10" | "O3" | "NO2";

function buildReferenceLines(
  pollutant: ForecastMetric,
  tierCount: number
): Array<{ value: number; color: string; label: string }> {
  return CPCB_BREAKPOINTS[pollutant].slice(0, tierCount).map((bp) => ({
    value: bp.concHigh,
    color: CPCB_CATEGORIES[bp.category].colorHex,
    label: bp.category,
  }));
}

const METRIC_CONFIG: Record<
  ForecastMetric,
  {
    label: string;
    formula: string;
    unit: string;
    referencePeriodLabel: string;
    strokeColor: string;
    referenceLines: Array<{ value: number; color: string; label: string }>;
  }
> = {
  PM25: {
    label: "Fine Particulates",
    formula: "PM2.5",
    unit: "µg/m³",
    referencePeriodLabel: "24h",
    strokeColor: "#7CE0C3",
    referenceLines: buildReferenceLines("PM25", 5),
  },
  PM10: {
    label: "Coarse Particulates",
    formula: "PM10",
    unit: "µg/m³",
    referencePeriodLabel: "24h",
    strokeColor: "#D6945C",
    referenceLines: buildReferenceLines("PM10", 4),
  },
  O3: {
    label: "Ground-Level Ozone",
    formula: "O₃",
    unit: "µg/m³",
    referencePeriodLabel: "8h",
    strokeColor: "#FCD34D",
    referenceLines: buildReferenceLines("O3", 3),
  },
  NO2: {
    label: "Nitrogen Dioxide",
    formula: "NO₂",
    unit: "µg/m³",
    referencePeriodLabel: "24h",
    strokeColor: "#93C5FD",
    referenceLines: buildReferenceLines("NO2", 3),
  },
};

function formatShortHour(iso: string, includeDay = false): string {
  const d = new Date(iso);
  const hhmm = d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false });
  if (!includeDay) return hhmm;
  return `${d.toLocaleDateString([], { weekday: "short" })} ${hhmm}`;
}

interface TooltipData {
  x: number;
  y: number;
  timestamp: string;
  value: number;
}

const CHART_HEIGHT = 250;
const PADDING = { top: 20, right: 16, bottom: 38, left: 48 };

export function ForecastChartInner({ data }: { data: UnifiedForecastResponse }) {
  const [metric, setMetric] = useState<ForecastMetric>("PM25");
  const svgRef = useRef<SVGSVGElement>(null);
  const [tooltip, setTooltip] = useState<TooltipData | null>(null);
  const { openDrawer } = useGemini();

  const cfg = METRIC_CONFIG[metric];

  const series = useMemo(() => {
    return data.hourly
      .map((entry, idx) => {
        const val = entry.pollutants[metric as PollutantCode] ?? null;
        return { timestamp: entry.timestamp, value: val, idx };
      })
      .filter((p): p is { timestamp: string; value: number; idx: number } =>
        p.value !== null && Number.isFinite(p.value)
      )
      .slice(0, 48);
  }, [data.hourly, metric]);

  const stats = useMemo(() => {
    if (series.length === 0) return null;
    let maxPt = series[0]!;
    let minPt = series[0]!;
    for (const pt of series) {
      if (pt.value > maxPt.value) maxPt = pt;
      if (pt.value < minPt.value) minPt = pt;
    }
    const first = series[0]!.value;
    const futureIdx = Math.min(6, series.length - 1);
    const future = series[futureIdx]!.value;
    const pct = first === 0 ? 0 : ((future - first) / first) * 100;
    const trend: "improving" | "stable" | "worsening" =
      pct < -10 ? "improving" : pct > 10 ? "worsening" : "stable";

    return { maxPt, minPt, trend, pct: Math.round(pct) };
  }, [series]);

  const innerW = 720;
  const totalW = innerW + PADDING.left + PADDING.right;
  const xStep = innerW / Math.max(series.length - 1, 1);

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<SVGSVGElement>) => {
      const rect = svgRef.current?.getBoundingClientRect();
      if (!rect) return;
      const svgX = ((e.clientX - rect.left) / rect.width) * totalW;
      const innerX = svgX - PADDING.left;
      const rawIdx = Math.round(innerX / xStep);
      const idx = Math.max(0, Math.min(series.length - 1, rawIdx));
      const pt = series[idx];
      if (!pt) return;
      setTooltip({
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
        timestamp: pt.timestamp,
        value: pt.value,
      });
    },
    [series, totalW, xStep]
  );

  const handleMouseLeave = useCallback(() => setTooltip(null), []);

  if (series.length === 0) {
    return (
      <p className="py-10 text-center text-sm text-[#829D94]">
        No {cfg.formula} forecast records available for this location.
      </p>
    );
  }

  const maxObserved = Math.max(...series.map((s) => s.value));
  const yMax = Math.max(60, Math.ceil((maxObserved * 1.18) / 20) * 20);
  const innerH = CHART_HEIGHT - PADDING.top - PADDING.bottom;

  const ptX = (i: number) => PADDING.left + i * xStep;
  const ptY = (val: number) =>
    PADDING.top + innerH - (Math.min(yMax, Math.max(0, val)) / yMax) * innerH;

  const linePath = series
    .map((pt, i) => `${i === 0 ? "M" : "L"} ${ptX(i).toFixed(1)} ${ptY(pt.value).toFixed(1)}`)
    .join(" ");

  const areaPath =
    linePath +
    ` L ${ptX(series.length - 1).toFixed(1)} ${(PADDING.top + innerH).toFixed(1)}` +
    ` L ${ptX(0).toFixed(1)} ${(PADDING.top + innerH).toFixed(1)} Z`;

  const yTicks = [0, Math.round(yMax * 0.25), Math.round(yMax * 0.5), Math.round(yMax * 0.75), yMax];
  const xTicks = series.filter((_, i) => i % 6 === 0);

  const TrendIcon =
    stats?.trend === "improving"
      ? TrendingDown
      : stats?.trend === "worsening"
        ? TrendingUp
        : Minus;

  const trendText =
    stats?.trend === "improving"
      ? `Improving (${stats.pct}%)`
      : stats?.trend === "worsening"
        ? `Rising (+${stats.pct}%)`
        : "Steady";

  const trendStyle =
    stats?.trend === "improving"
      ? "bg-[#10B981]/15 text-[#6EE7B7] border-[#10B981]/35"
      : stats?.trend === "worsening"
        ? "bg-[#F43F5E]/15 text-[#FDA4AF] border-[#F43F5E]/35"
        : "bg-white/10 text-[#B6CBC3] border-white/15";

  return (
    <div className="space-y-6">
      {/* Header + Metric Tabs */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-widest text-[#829D94]">
              48-Hour Forward Outlook
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#146E5A]/30 border border-[#7CE0C3]/30 px-2.5 py-0.5 text-[10px] font-bold text-[#7CE0C3]">
              <Sparkles aria-hidden="true" className="w-2.5 h-2.5" />
              CAMS Modeled Forecast
            </span>
          </div>
          <h3 className="font-editorial text-xl sm:text-2xl text-[#F3EFE6] mt-1">
            Hourly {cfg.label} Trajectory
          </h3>
          <p className="mt-1 text-xs text-[#829D94]">
            1-hour modeled {cfg.formula} concentrations ({cfg.unit}). Dashed lines indicate{" "}
            {cfg.referencePeriodLabel} CPCB NAQI thresholds for visual reference only.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start">
          <div
            role="tablist"
            aria-label="Forecast pollutant metric"
            className="inline-flex rounded-xl bg-[#07120F] p-1 border border-white/10"
          >
            {(["PM25", "PM10", "O3", "NO2"] as ForecastMetric[]).map((m) => (
              <button
                key={m}
                role="tab"
                aria-selected={metric === m}
                type="button"
                onClick={() => {
                  setMetric(m);
                  setTooltip(null);
                }}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                  metric === m
                    ? "bg-[#F3EFE6] text-[#07120F] shadow-sm"
                    : "text-[#829D94] hover:text-white"
                }`}
              >
                {METRIC_CONFIG[m].formula}
              </button>
            ))}
          </div>

          {stats && (
            <button
              type="button"
              onClick={() =>
                openDrawer({
                  initialPrompt: `Explain this 48-hour ${cfg.formula} forecast for my location: peak forecast is ${stats.maxPt.value.toFixed(1)} ${cfg.unit} (${formatShortHour(stats.maxPt.timestamp, true)}), cleanest window is ${stats.minPt.value.toFixed(1)} ${cfg.unit} (${formatShortHour(stats.minPt.timestamp, true)}), and the next 6-hour trajectory is ${stats.trend} (${stats.pct}%). How should I plan outdoor time and ventilation?`,
                })
              }
              className="btn-tactile inline-flex items-center gap-1.5 rounded-xl bg-[#146E5A]/30 hover:bg-[#146E5A]/50 border border-[#7CE0C3]/35 px-3 py-2 text-xs font-semibold text-[#7CE0C3]"
            >
              <Sparkles aria-hidden="true" className="w-3.5 h-3.5" />
              <span>Interpret Forecast</span>
            </button>
          )}
        </div>
      </div>

      {/* Insight Summary Cards */}
      {stats && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="surface-inset rounded-2xl p-4 flex items-center justify-between">
            <div>
              <div className="text-[11px] font-medium text-[#829D94] flex items-center gap-1.5">
                <Flame aria-hidden="true" className="w-3.5 h-3.5 text-[#D6945C]" />
                <span>Forecast Peak</span>
              </div>
              <div className="mt-1 text-xl font-bold font-mono text-[#F3EFE6] tabular-nums">
                {stats.maxPt.value.toFixed(1)}{" "}
                <span className="text-xs font-sans font-normal text-[#829D94]">{cfg.unit}</span>
              </div>
              <div className="text-[11px] text-[#B6CBC3] mt-0.5">
                {formatShortHour(stats.maxPt.timestamp, true)}
              </div>
            </div>
          </div>

          <div className="surface-inset rounded-2xl p-4 flex items-center justify-between">
            <div>
              <div className="text-[11px] font-medium text-[#829D94] flex items-center gap-1.5">
                <Leaf aria-hidden="true" className="w-3.5 h-3.5 text-[#6EE7B7]" />
                <span>Cleanest Window</span>
              </div>
              <div className="mt-1 text-xl font-bold font-mono text-[#6EE7B7] tabular-nums">
                {stats.minPt.value.toFixed(1)}{" "}
                <span className="text-xs font-sans font-normal text-[#829D94]">{cfg.unit}</span>
              </div>
              <div className="text-[11px] text-[#B6CBC3] mt-0.5">
                {formatShortHour(stats.minPt.timestamp, true)}
              </div>
            </div>
          </div>

          <div className="surface-inset rounded-2xl p-4 flex flex-col justify-between">
            <div className="text-[11px] font-medium text-[#829D94]">Next 6 Hours</div>
            <div className="mt-1.5">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${trendStyle}`}
              >
                <TrendIcon aria-hidden="true" className="w-3.5 h-3.5" />
                {trendText}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* SVG Forecast Chart */}
      <div className="relative surface-inset rounded-2xl p-3 sm:p-5 select-none overflow-hidden">
        {tooltip && (() => {
          const tooltipValue = Number(Math.max(0, tooltip.value).toFixed(1));
          const tooltipBadge =
            metric === "PM25" ? getForecastHourlyReferenceBadge("PM25", tooltipValue) : null;
          return (
            <div
              className="pointer-events-none absolute z-20 rounded-xl border border-[#7CE0C3]/35 bg-[#0D201B]/95 backdrop-blur-sm px-3.5 py-2.5 shadow-xl text-xs"
              style={{
                left: Math.min(Math.max(12, tooltip.x - 65), 520),
                top: Math.max(10, tooltip.y - 76),
              }}
            >
              <div className="flex items-center gap-1.5 text-[#829D94] font-medium mb-1">
                <Calendar aria-hidden="true" className="w-3 h-3 text-[#7CE0C3]" />
                <span>{formatShortHour(tooltip.timestamp, true)}</span>
              </div>
              <div className="text-base font-black font-mono text-[#F3EFE6] tabular-nums">
                {tooltipValue.toFixed(1)}{" "}
                <span className="text-xs font-sans font-medium text-[#829D94]">
                  {cfg.unit} {cfg.formula}
                </span>
              </div>
              {tooltipBadge && (
                <span
                  className="mt-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-bold"
                  style={{ backgroundColor: tooltipBadge.badgeBg, color: tooltipBadge.inkHex }}
                >
                  24h ref: {tooltipBadge.category}
                </span>
              )}
            </div>
          );
        })()}

        <svg
          ref={svgRef}
          viewBox={`0 0 ${totalW} ${CHART_HEIGHT}`}
          className="w-full h-auto cursor-crosshair"
          style={{ maxHeight: CHART_HEIGHT }}
          role="img"
          aria-label={`48-hour ${cfg.formula} forecast line chart`}
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
        >
          <defs>
            <linearGradient id="darkForecastFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={cfg.strokeColor} stopOpacity="0.28" />
              <stop offset="100%" stopColor={cfg.strokeColor} stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {cfg.referenceLines
            .filter((ref) => ref.value <= yMax)
            .map((ref) => {
              const y = ptY(ref.value);
              return (
                <g key={ref.value}>
                  <line
                    x1={PADDING.left}
                    y1={y}
                    x2={totalW - PADDING.right}
                    y2={y}
                    stroke={ref.color}
                    strokeWidth={0.9}
                    strokeDasharray="4 4"
                    opacity={0.45}
                  />
                  <text
                    x={totalW - PADDING.right - 2}
                    y={y - 4}
                    fontSize={8.5}
                    fill={ref.color}
                    textAnchor="end"
                    fontWeight={600}
                    opacity={0.9}
                  >
                    {ref.label} ({ref.value})
                  </text>
                </g>
              );
            })}

          {yTicks.map((val) => {
            const y = ptY(val);
            return (
              <g key={val}>
                <line
                  x1={PADDING.left}
                  y1={y}
                  x2={totalW - PADDING.right}
                  y2={y}
                  stroke="rgba(182, 203, 195, 0.14)"
                  strokeWidth={0.7}
                />
                <text
                  x={PADDING.left - 8}
                  y={y + 3}
                  fontSize={9}
                  fill="#829D94"
                  textAnchor="end"
                  fontFamily="monospace"
                >
                  {val}
                </text>
              </g>
            );
          })}

          <text
            x={13}
            y={PADDING.top + innerH / 2}
            fontSize={9}
            fill="#829D94"
            textAnchor="middle"
            transform={`rotate(-90, 13, ${PADDING.top + innerH / 2})`}
          >
            {cfg.formula} ({cfg.unit})
          </text>

          {xTicks.map((pt) => {
            const idx = series.indexOf(pt);
            const x = ptX(idx);
            const isFirst = idx === 0;
            return (
              <g key={pt.timestamp}>
                <line
                  x1={x}
                  y1={PADDING.top + innerH}
                  x2={x}
                  y2={PADDING.top + innerH + 5}
                  stroke="rgba(182, 203, 195, 0.25)"
                />
                <text
                  x={x}
                  y={PADDING.top + innerH + 17}
                  fontSize={9}
                  fill="#829D94"
                  textAnchor={isFirst ? "start" : "middle"}
                  fontFamily="monospace"
                >
                  {formatShortHour(pt.timestamp, idx === 0 || idx % 24 === 0)}
                </text>
              </g>
            );
          })}

          <path d={areaPath} fill="url(#darkForecastFill)" />
          <path
            d={linePath}
            fill="none"
            stroke={cfg.strokeColor}
            strokeWidth={2.5}
            strokeLinejoin="round"
            strokeLinecap="round"
            className="animate-draw-line"
          />

          {tooltip &&
            (() => {
              const idx = series.findIndex((p) => p.timestamp === tooltip.timestamp);
              if (idx < 0) return null;
              const cx = ptX(idx);
              const cy = ptY(series[idx]!.value);
              return (
                <g>
                  <line
                    x1={cx}
                    y1={PADDING.top}
                    x2={cx}
                    y2={PADDING.top + innerH}
                    stroke="rgba(182, 203, 195, 0.45)"
                    strokeDasharray="3 3"
                  />
                  <circle cx={cx} cy={cy} r={5.5} fill={cfg.strokeColor} stroke="#07120F" strokeWidth={2.5} />
                </g>
              );
            })()}
        </svg>
      </div>

      {/* Interactive Hourly Snapshots */}
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#829D94] mb-2">
          Hourly Snapshots (3h Intervals · Click to Inspect)
        </p>
        <div className="flex gap-2 overflow-x-auto pb-2">
          {series
            .filter((_, i) => i % 3 === 0)
            .map((pt) => {
              const displayedValue = Number(Math.max(0, pt.value).toFixed(0));
              const badge =
                metric === "PM25"
                  ? getForecastHourlyReferenceBadge("PM25", displayedValue)
                  : null;
              const isSelected = tooltip?.timestamp === pt.timestamp;
              return (
                <button
                  key={pt.timestamp}
                  type="button"
                  onClick={() => {
                    const idx = series.indexOf(pt);
                    setTooltip({
                      x: (ptX(idx) / totalW) * 640,
                      y: ptY(pt.value),
                      timestamp: pt.timestamp,
                      value: pt.value,
                    });
                  }}
                  className={`btn-tactile shrink-0 w-24 rounded-2xl border p-3 text-center ${
                    isSelected
                      ? "border-[#7CE0C3] bg-[#146E5A]/35 ring-1 ring-[#7CE0C3]"
                      : "border-white/10 bg-[#07120F]/75 hover:bg-white/[0.08]"
                  }`}
                >
                  <div className="text-[10px] font-mono text-[#B6CBC3]">
                    {formatShortHour(pt.timestamp, false)}
                  </div>
                  <div className="text-[9px] text-[#829D94]">
                    {new Date(pt.timestamp).toLocaleDateString([], { weekday: "short" })}
                  </div>
                  <div className="mt-1.5 text-base font-bold font-mono text-[#F3EFE6] tabular-nums">
                    {displayedValue}
                  </div>
                  {badge ? (
                    <span
                      className="mt-1 inline-block rounded-full px-2 py-0.5 text-[9px] font-bold"
                      style={{ backgroundColor: badge.badgeBg, color: badge.inkHex }}
                    >
                      {badge.category}
                    </span>
                  ) : (
                    <span className="text-[9px] text-[#829D94]">{cfg.unit}</span>
                  )}
                </button>
              );
            })}
        </div>
        <p className="mt-2.5 text-[11px] leading-relaxed text-[#829D94]">
          1-hour CAMS modeled forecast values differ from physical monitoring stations and
          official {cfg.referencePeriodLabel} CPCB NAQI compliance averages. Shifting wind and
          mixing conditions increase forecast uncertainty across the 24–48h horizon.
        </p>
      </div>
    </div>
  );
}

export interface ForecastSectionProps {
  loading: boolean;
  error?: string;
  data: UnifiedForecastResponse | null;
  onRetry?: () => void;
}

export default function ForecastSection({ loading, error, data, onRetry }: ForecastSectionProps) {
  if (loading && !data) {
    return (
      <section
        aria-label="Loading 48-hour forecast"
        className="surface-card rounded-3xl p-6 sm:p-8 animate-pulse"
      >
        <div className="h-5 w-48 rounded bg-white/10 mb-3" />
        <div className="h-7 w-72 rounded bg-white/10 mb-6" />
        <div className="h-[240px] w-full rounded-2xl bg-white/10" />
      </section>
    );
  }

  if (error && !data) {
    return (
      <section
        role="alert"
        className="surface-card rounded-3xl p-6 sm:p-8 border-[#F43F5E]/35"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <AlertTriangle aria-hidden="true" className="w-5 h-5 text-[#F43F5E] shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-bold text-[#FDA4AF]">
                48-Hour Forecast Temporarily Unavailable
              </h3>
              <p className="mt-1 text-xs text-[#FDA4AF]/80">{error}</p>
            </div>
          </div>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="btn-tactile inline-flex items-center gap-1.5 rounded-xl bg-[#146E5A] px-3.5 py-2 text-xs font-semibold text-white"
            >
              <RefreshCw aria-hidden="true" className="w-3.5 h-3.5" />
              <span>Retry Forecast</span>
            </button>
          )}
        </div>
      </section>
    );
  }

  if (!data) return null;

  return (
    <section
      aria-label="48-hour air quality forecast"
      className="surface-card rounded-3xl p-6 sm:p-8"
    >
      <ForecastChartInner data={data} />
    </section>
  );
}
