"use client";

import { useMemo, useRef, useState } from "react";
import type { LocationAirQualityPayload } from "@/lib/data/types";
import type { PollutantCode } from "@/lib/aqi/types";
import { useGemini } from "@/components/GeminiProvider";
import {
  Activity,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Minus,
} from "lucide-react";

type TrendMetric = "PM25" | "PM10" | "NO2" | "O3";

const TREND_LABELS: Record<TrendMetric, { formula: string; name: string; unit: string }> = {
  PM25: { formula: "PM2.5", name: "Fine Particulates", unit: "µg/m³" },
  PM10: { formula: "PM10", name: "Coarse Particulates", unit: "µg/m³" },
  NO2: { formula: "NO₂", name: "Nitrogen Dioxide", unit: "µg/m³" },
  O3: { formula: "O₃", name: "Ground-Level Ozone", unit: "µg/m³" },
};

export default function AirQualityTrend({
  payload,
}: {
  payload: LocationAirQualityPayload;
}) {
  const [metric, setMetric] = useState<TrendMetric>("PM25");
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const { openDrawer } = useGemini();

  const points = useMemo(() => {
    const raw = payload.recentHourly ?? [];
    return raw
      .map((entry) => ({
        timestamp: entry.timestamp,
        value: entry.pollutants[metric as PollutantCode] ?? null,
      }))
      .filter((p): p is { timestamp: string; value: number } =>
        p.value !== null && Number.isFinite(p.value)
      );
  }, [payload.recentHourly, metric]);

  const stats = useMemo(() => {
    if (points.length === 0) return null;
    const vals = points.map((p) => p.value);
    const min = Math.min(...vals);
    const max = Math.max(...vals);
    const avg = vals.reduce((a, b) => a + b, 0) / vals.length;
    const first = vals[0]!;
    const last = vals[vals.length - 1]!;
    const delta = last - first;
    const pct = first === 0 ? 0 : Math.round((delta / first) * 100);
    return { min, max, avg, first, last, delta, pct };
  }, [points]);

  if (points.length < 3 || !stats) {
    return null;
  }

  const cfg = TREND_LABELS[metric];
  const W = 720;
  const H = 195;
  const PAD = { top: 18, right: 16, bottom: 28, left: 42 };
  const innerW = W - PAD.left - PAD.right;
  const innerH = H - PAD.top - PAD.bottom;

  const yMax = Math.max(20, Math.ceil((stats.max * 1.15) / 10) * 10);
  const ptX = (i: number) => PAD.left + (i / Math.max(points.length - 1, 1)) * innerW;
  const ptY = (v: number) => PAD.top + innerH - (Math.min(yMax, Math.max(0, v)) / yMax) * innerH;

  const linePath = points
    .map((p, i) => `${i === 0 ? "M" : "L"} ${ptX(i).toFixed(1)} ${ptY(p.value).toFixed(1)}`)
    .join(" ");
  const areaPath =
    `${linePath} L ${ptX(points.length - 1).toFixed(1)} ${(PAD.top + innerH).toFixed(1)}` +
    ` L ${ptX(0).toFixed(1)} ${(PAD.top + innerH).toFixed(1)} Z`;

  const formatTime = (iso: string) =>
    new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false });

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return;
    const svgX = ((e.clientX - rect.left) / rect.width) * W;
    const ratio = (svgX - PAD.left) / innerW;
    const idx = Math.max(0, Math.min(points.length - 1, Math.round(ratio * (points.length - 1))));
    setHoverIdx(idx);
  };

  const activePoint = hoverIdx !== null ? points[hoverIdx] : points[points.length - 1];
  const TrendIcon =
    stats.pct > 8 ? TrendingUp : stats.pct < -8 ? TrendingDown : Minus;

  return (
    <section
      aria-label="24-hour trailing air quality trend"
      className="surface-card rounded-3xl p-6 sm:p-8 space-y-5"
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-widest text-[#829D94] flex items-center gap-1.5">
            <Activity className="w-3.5 h-3.5 text-[#7CE0C3]" />
            <span>Past {points.length} Hours · Trailing Model Trend</span>
          </span>
          <h3 className="font-editorial text-xl sm:text-2xl text-[#F3EFE6] mt-1">
            Recent {cfg.name} ({cfg.formula}) Trajectory
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="tablist"
            aria-label="24-hour trend pollutant selector"
            className="inline-flex rounded-xl bg-[#07120F] p-1 border border-white/10"
          >
            {(["PM25", "PM10", "NO2", "O3"] as TrendMetric[]).map((m) => (
              <button
                key={m}
                role="tab"
                aria-selected={metric === m}
                type="button"
                onClick={() => setMetric(m)}
                className={`rounded-lg px-3 py-1 text-xs font-semibold transition-all ${
                  metric === m
                    ? "bg-[#F3EFE6] text-[#07120F] shadow-sm"
                    : "text-[#829D94] hover:text-white"
                }`}
              >
                {TREND_LABELS[m].formula}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() =>
              openDrawer({
                initialPrompt: `Explain this trailing 24-hour ${cfg.formula} trend for my location: 24h min was ${stats.min.toFixed(1)} ${cfg.unit}, max was ${stats.max.toFixed(1)} ${cfg.unit}, and latest modeled value is ${stats.last.toFixed(1)} ${cfg.unit}. What diurnal processes drive this pattern?`,
              })
            }
            className="btn-tactile inline-flex items-center gap-1.5 rounded-xl bg-[#146E5A]/30 hover:bg-[#146E5A]/50 border border-[#7CE0C3]/35 px-3 py-1.5 text-xs font-semibold text-[#7CE0C3]"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Explain Trend</span>
          </button>
        </div>
      </div>

      {/* Stat Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        <div className="surface-inset rounded-2xl p-3.5">
          <span className="text-[#829D94]">24h Low</span>
          <div className="font-mono text-lg font-bold text-[#6EE7B7] mt-0.5 tabular-nums">
            {stats.min.toFixed(1)} <span className="text-[11px] font-normal text-[#829D94]">{cfg.unit}</span>
          </div>
        </div>
        <div className="surface-inset rounded-2xl p-3.5">
          <span className="text-[#829D94]">24h Mean</span>
          <div className="font-mono text-lg font-bold text-[#F3EFE6] mt-0.5 tabular-nums">
            {stats.avg.toFixed(1)} <span className="text-[11px] font-normal text-[#829D94]">{cfg.unit}</span>
          </div>
        </div>
        <div className="surface-inset rounded-2xl p-3.5">
          <span className="text-[#829D94]">24h Peak</span>
          <div className="font-mono text-lg font-bold text-[#FDBA74] mt-0.5 tabular-nums">
            {stats.max.toFixed(1)} <span className="text-[11px] font-normal text-[#829D94]">{cfg.unit}</span>
          </div>
        </div>
        <div className="surface-inset rounded-2xl p-3.5">
          <span className="text-[#829D94]">24h Net Shift</span>
          <div className="font-mono text-lg font-bold text-[#F3EFE6] mt-0.5 flex items-center gap-1.5 tabular-nums">
            <TrendIcon className="w-4 h-4 text-[#7CE0C3]" />
            <span>{stats.pct > 0 ? `+${stats.pct}%` : `${stats.pct}%`}</span>
          </div>
        </div>
      </div>

      {/* Interactive SVG Chart */}
      <div className="surface-inset rounded-2xl p-3.5 sm:p-5">
        <div className="flex items-center justify-between text-xs px-1 pb-2.5">
          <span className="text-[#829D94]">
            {hoverIdx !== null ? "Selected Hour:" : "Latest Modeled Hour:"}{" "}
            <strong className="font-mono text-[#F3EFE6]">
              {activePoint ? formatTime(activePoint.timestamp) : "—"}
            </strong>
          </span>
          <span className="font-mono font-bold text-[#7CE0C3]">
            {activePoint ? `${activePoint.value.toFixed(1)} ${cfg.unit}` : "—"}
          </span>
        </div>

        <svg
          ref={svgRef}
          viewBox={`0 0 ${W} ${H}`}
          onMouseMove={handleMouseMove}
          onMouseLeave={() => setHoverIdx(null)}
          className="w-full h-auto cursor-crosshair select-none"
          role="img"
          aria-label={`Trailing 24-hour ${cfg.formula} trend chart`}
        >
          <defs>
            <linearGradient id="trendGradDark" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#7CE0C3" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#7CE0C3" stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {[0, 0.5, 1].map((frac) => {
            const val = Math.round(yMax * frac);
            const y = ptY(val);
            return (
              <g key={frac}>
                <line
                  x1={PAD.left}
                  y1={y}
                  x2={W - PAD.right}
                  y2={y}
                  stroke="rgba(182, 203, 195, 0.14)"
                  strokeWidth={0.8}
                />
                <text
                  x={PAD.left - 8}
                  y={y + 3}
                  fontSize={9.5}
                  fill="#829D94"
                  textAnchor="end"
                  fontFamily="monospace"
                >
                  {val}
                </text>
              </g>
            );
          })}

          {points
            .filter((_, i) => i % 4 === 0 || i === points.length - 1)
            .map((p) => {
              const i = points.indexOf(p);
              return (
                <text
                  key={p.timestamp}
                  x={ptX(i)}
                  y={H - 6}
                  fontSize={9}
                  fill="#829D94"
                  textAnchor={i === 0 ? "start" : i === points.length - 1 ? "end" : "middle"}
                  fontFamily="monospace"
                >
                  {formatTime(p.timestamp)}
                </text>
              );
            })}

          <path d={areaPath} fill="url(#trendGradDark)" />
          <path
            d={linePath}
            fill="none"
            stroke="#7CE0C3"
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="animate-draw-line"
          />

          {activePoint &&
            (() => {
              const idx = points.indexOf(activePoint);
              const cx = ptX(idx);
              const cy = ptY(activePoint.value);
              return (
                <g>
                  <line
                    x1={cx}
                    y1={PAD.top}
                    x2={cx}
                    y2={PAD.top + innerH}
                    stroke="rgba(182, 203, 195, 0.45)"
                    strokeDasharray="3 3"
                    strokeWidth={1}
                  />
                  <circle cx={cx} cy={cy} r={5.5} fill="#7CE0C3" stroke="#07120F" strokeWidth={2.5} />
                </g>
              );
            })()}
        </svg>
      </div>
    </section>
  );
}
