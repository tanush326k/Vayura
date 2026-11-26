"use client";

import Link from "next/link";
import type { LocationWeatherPayload } from "@/lib/data/types";
import { useGemini } from "@/components/GeminiProvider";
import {
  Thermometer,
  Droplets,
  Wind,
  Eye,
  Gauge,
  Layers,
  Sparkles,
  AlertTriangle,
  Cloud,
  RefreshCw,
} from "lucide-react";

interface AtmosphericContextProps {
  weather: LocationWeatherPayload | null;
  loading: boolean;
  error?: string;
  locationName?: string;
  onRetry?: () => void;
}

function cardinalDirection(deg: number | null): string {
  if (deg === null || !Number.isFinite(deg)) return "—";
  const dirs = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  const idx = Math.round((((deg % 360) + 360) % 360) / 45) % 8;
  return `${dirs[idx]} (${Math.round(deg)}°)`;
}

function stabilitySummary(blh: number | null, windKmh: number | null): {
  label: string;
  detail: string;
  badgeStyle: string;
  meterPct: number;
  meterColor: string;
} {
  if (blh === null) {
    return {
      label: "Mixing Data Unavailable",
      detail: "Vertical dispersion height is unavailable for this time slot.",
      badgeStyle: "bg-white/10 text-[#B6CBC3] border-white/15",
      meterPct: 0,
      meterColor: "#829D94",
    };
  }
  const meterPct = Math.min(100, Math.max(8, Math.round((blh / 1800) * 100)));
  if (blh < 350 || (blh < 500 && (windKmh ?? 10) < 6)) {
    return {
      label: "Shallow Mixing · High Trapping Potential",
      detail: `Low boundary layer (~${blh} m) compresses urban emissions near street height—typical during nocturnal inversions or calm mornings.`,
      badgeStyle: "bg-[#FB923C]/15 text-[#FDBA74] border-[#FB923C]/40",
      meterPct,
      meterColor: "#FB923C",
    };
  }
  if (blh < 900) {
    return {
      label: "Moderate Vertical Mixing",
      detail: `Moderate boundary layer (~${blh} m) allows partial vertical dilution; dispersion depends on local breeze.`,
      badgeStyle: "bg-[#F59E0B]/15 text-[#FCD34D] border-[#F59E0B]/40",
      meterPct,
      meterColor: "#F59E0B",
    };
  }
  return {
    label: "Deep Mixing · Favorable Dispersion",
    detail: `Elevated boundary layer (~${blh} m) supports vigorous vertical mixing and dilution of surface pollutants.`,
    badgeStyle: "bg-[#10B981]/15 text-[#6EE7B7] border-[#10B981]/40",
    meterPct,
    meterColor: "#10B981",
  };
}

export default function AtmosphericContext({
  weather,
  loading,
  error,
  locationName,
  onRetry,
}: AtmosphericContextProps) {
  const { openDrawer } = useGemini();

  if (loading && !weather) {
    return (
      <section
        aria-label="Loading atmospheric weather context"
        className="surface-card rounded-3xl p-6 sm:p-8 animate-pulse"
      >
        <div className="h-5 w-52 rounded bg-white/10 mb-4" />
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-24 rounded-2xl bg-white/10" />
          ))}
        </div>
      </section>
    );
  }

  if (error && !weather) {
    return (
      <section
        role="alert"
        className="surface-card rounded-3xl p-6 border-[#F43F5E]/35 flex flex-wrap items-center justify-between gap-3 text-xs text-[#FDA4AF]"
      >
        <div className="flex items-center gap-2.5">
          <AlertTriangle className="w-4 h-4 shrink-0 text-[#F43F5E]" />
          <span>Weather &amp; atmospheric stability context temporarily unavailable: {error}</span>
        </div>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="btn-tactile inline-flex items-center gap-1.5 rounded-xl bg-[#146E5A] px-3 py-1.5 text-xs font-semibold text-white"
          >
            <RefreshCw className="w-3 h-3" />
            <span>Retry Weather</span>
          </button>
        )}
      </section>
    );
  }

  if (!weather) return null;

  const cur = weather.current;
  const stability = stabilitySummary(cur.boundaryLayerHeightM, cur.windSpeedKmh);
  const visibilityKm =
    cur.visibilityMeters !== null ? (cur.visibilityMeters / 1000).toFixed(1) : null;

  return (
    <section
      aria-label="Weather and atmospheric stability context"
      className="surface-card rounded-3xl p-6 sm:p-8 space-y-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-white/10">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-widest text-[#829D94] flex items-center gap-1.5">
              <Cloud className="w-3.5 h-3.5 text-[#7CE0C3]" />
              <span>Meteorology &amp; Atmospheric Stability</span>
            </span>
            <span className="rounded-full bg-white/10 border border-white/15 px-2.5 py-0.5 text-[10px] font-semibold text-[#F3EFE6]">
              {cur.weatherLabel} · Weather Model
            </span>
          </div>
          <h3 className="font-editorial text-xl sm:text-2xl text-[#F3EFE6] mt-1">
            How Weather Is Shaping Dispersion{locationName ? ` in ${locationName}` : ""}
          </h3>
        </div>

        <button
          type="button"
          onClick={() =>
            openDrawer({
              initialPrompt:
                "How do the current humidity, wind speed, visibility, and boundary layer height on my dashboard affect air pollution dispersion today?",
            })
          }
          className="btn-tactile self-start sm:self-auto inline-flex items-center gap-1.5 rounded-xl bg-[#146E5A]/30 hover:bg-[#146E5A]/50 border border-[#7CE0C3]/35 px-3.5 py-2 text-xs font-semibold text-[#7CE0C3]"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>Analyze Meteorology</span>
        </button>
      </div>

      {/* 6 Recessed Telemetry Tiles */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="surface-inset rounded-2xl p-3.5">
          <div className="text-[11px] font-medium text-[#829D94] flex items-center gap-1">
            <Thermometer className="w-3.5 h-3.5 text-[#D6945C]" />
            <span>Temperature</span>
          </div>
          <div className="mt-1.5 text-xl font-bold font-mono text-[#F3EFE6] tabular-nums">
            {cur.temperatureC !== null ? `${cur.temperatureC.toFixed(1)}°C` : "—"}
          </div>
          <div className="text-[10px] text-[#829D94]">
            Feels {cur.apparentTemperatureC !== null ? `${cur.apparentTemperatureC.toFixed(1)}°C` : "—"}
          </div>
        </div>

        <div className="surface-inset rounded-2xl p-3.5">
          <div className="text-[11px] font-medium text-[#829D94] flex items-center gap-1">
            <Droplets className="w-3.5 h-3.5 text-[#7CE0C3]" />
            <span>Humidity</span>
          </div>
          <div className="mt-1.5 text-xl font-bold font-mono text-[#F3EFE6] tabular-nums">
            {cur.relativeHumidityPct !== null ? `${Math.round(cur.relativeHumidityPct)}%` : "—"}
          </div>
          <div className="text-[10px] text-[#829D94]">Relative (RH)</div>
        </div>

        <div className="surface-inset rounded-2xl p-3.5">
          <div className="text-[11px] font-medium text-[#829D94] flex items-center gap-1">
            <Wind className="w-3.5 h-3.5 text-[#7CE0C3]" />
            <span>Wind</span>
          </div>
          <div className="mt-1.5 text-xl font-bold font-mono text-[#F3EFE6] tabular-nums">
            {cur.windSpeedKmh !== null ? `${cur.windSpeedKmh.toFixed(1)}` : "—"}
            <span className="text-[11px] font-sans font-normal text-[#829D94] ml-1">km/h</span>
          </div>
          <div className="text-[10px] text-[#B6CBC3] flex items-center gap-1.5">
            {cur.windDirectionDeg !== null && (
              <span
                className="inline-block text-[#7CE0C3]"
                style={{ transform: `rotate(${Math.round(cur.windDirectionDeg)}deg)` }}
                aria-hidden="true"
              >
                &darr;
              </span>
            )}
            <span>{cardinalDirection(cur.windDirectionDeg)}</span>
          </div>
        </div>

        <div className="surface-inset rounded-2xl p-3.5">
          <div className="text-[11px] font-medium text-[#829D94] flex items-center gap-1">
            <Eye className="w-3.5 h-3.5 text-[#B6CBC3]" />
            <span>Visibility</span>
          </div>
          <div className="mt-1.5 text-xl font-bold font-mono text-[#F3EFE6] tabular-nums">
            {visibilityKm ?? "—"}
            <span className="text-[11px] font-sans font-normal text-[#829D94] ml-1">km</span>
          </div>
          <div className="text-[10px] text-[#829D94]">Horizontal range</div>
        </div>

        <div className="surface-inset rounded-2xl p-3.5">
          <div className="text-[11px] font-medium text-[#829D94] flex items-center gap-1">
            <Gauge className="w-3.5 h-3.5 text-[#B6CBC3]" />
            <span>Pressure</span>
          </div>
          <div className="mt-1.5 text-xl font-bold font-mono text-[#F3EFE6] tabular-nums">
            {cur.surfacePressureHpa !== null ? Math.round(cur.surfacePressureHpa) : "—"}
            <span className="text-[11px] font-sans font-normal text-[#829D94] ml-1">hPa</span>
          </div>
          <div className="text-[10px] text-[#829D94]">
            Cloud {cur.cloudCoverPct !== null ? `${Math.round(cur.cloudCoverPct)}%` : "—"}
          </div>
        </div>

        <div className="rounded-2xl bg-[#16372E] border border-[#7CE0C3]/30 p-3.5">
          <div className="text-[11px] font-medium text-[#B6CBC3] flex items-center gap-1">
            <Layers className="w-3.5 h-3.5 text-[#7CE0C3]" />
            <span>Mixing Layer</span>
          </div>
          <div className="mt-1.5 text-xl font-bold font-mono text-[#7CE0C3] tabular-nums">
            {cur.boundaryLayerHeightM !== null ? `${cur.boundaryLayerHeightM}` : "—"}
            <span className="text-[11px] font-sans font-normal text-[#B6CBC3] ml-1">m</span>
          </div>
          <div className="mt-1.5 h-1.5 w-full rounded-full bg-black/35 overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-700"
              style={{ width: `${stability.meterPct}%`, backgroundColor: stability.meterColor }}
            />
          </div>
        </div>
      </div>

      {/* Atmospheric Stability Explanation Banner */}
      <div className="surface-inset rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="space-y-1.5">
          <span
            className={`inline-block rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${stability.badgeStyle}`}
          >
            {stability.label}
          </span>
          <p className="text-xs text-[#B6CBC3] leading-relaxed">{stability.detail}</p>
        </div>
        <Link
          href="/knowledge/temperature-inversion"
          className="shrink-0 text-xs font-semibold text-[#7CE0C3] hover:underline"
        >
          Learn: Temperature Inversion &rarr;
        </Link>
      </div>
    </section>
  );
}
