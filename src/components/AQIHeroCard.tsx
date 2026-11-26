"use client";

/**
 * VAYURA — Environmental Intelligence Platform
 * src/components/AQIHeroCard.tsx
 *
 * Matte Dark Pine & Graphite Observatory Instrument:
 * - Animated SVG dual-ring gauge on a 0–500 CPCB scale.
 * - Explicitly marks Copernicus CAMS model estimates as distinct from physical sensors.
 * - Independent error state with single-click retry button.
 */

import type { LocationAirQualityPayload } from "@/lib/data/types";
import { CPCB_CATEGORIES, POLLUTANT_REGISTRY } from "@/lib/aqi/types";
import { CATEGORY_PRESENTATION } from "@/lib/aqi/presentation";
import AQIScale from "@/components/AQIScale";
import { useGemini } from "@/components/GeminiProvider";
import {
  AlertTriangle,
  Clock,
  Wind,
  Sun,
  Gauge,
  Sparkles,
  RefreshCw,
} from "lucide-react";

interface AQIHeroCardProps {
  payload: LocationAirQualityPayload | null;
  loading: boolean;
  error?: string;
  locationName?: string;
  onRetry?: () => void;
}

function SemiCircularGauge({
  value,
  swatchHex,
  category,
}: {
  value: number;
  swatchHex: string;
  category: string;
}) {
  const clamped = Math.min(500, Math.max(0, value));
  const pct = clamped / 500;
  const r = 98;
  const cx = 124;
  const cy = 116;
  const circumference = Math.PI * r;
  const dashOffset = circumference * (1 - pct);

  return (
    <div className="relative flex flex-col items-center justify-center">
      <svg
        viewBox="0 0 248 142"
        className="w-60 sm:w-68 h-auto overflow-visible"
        role="img"
        aria-label={`Estimated Model AQI gauge showing ${value}, ${category}`}
      >
        {/* Subtle inner technical ring */}
        <path
          d={`M ${cx - 80} ${cy} A 80 80 0 0 1 ${cx + 80} ${cy}`}
          fill="none"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth={1.5}
          strokeDasharray="3 5"
        />
        {/* Background track */}
        <path
          d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
          fill="none"
          stroke="rgba(255,255,255,0.11)"
          strokeWidth={14}
          strokeLinecap="round"
        />
        {/* Active progress arc */}
        <path
          d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
          fill="none"
          stroke={swatchHex}
          strokeWidth={14}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          style={{ transition: "stroke-dashoffset 850ms cubic-bezier(0.16, 1, 0.3, 1)" }}
        />
        <text x={cx - r} y={cy + 20} fontSize={10} fill="#9AB8AE" textAnchor="middle" fontFamily="monospace">
          0
        </text>
        <text x={cx + r} y={cy + 20} fontSize={10} fill="#9AB8AE" textAnchor="middle" fontFamily="monospace">
          500
        </text>
      </svg>

      {/* Center Readout */}
      <div className="absolute bottom-3 flex flex-col items-center text-center">
        <span className="text-[10px] font-bold uppercase tracking-widest text-[#9AB8AE]">
          Model AQI
        </span>
        <span
          className="text-5xl sm:text-6xl font-black font-mono tracking-tight tabular-nums leading-none mt-0.5"
          style={{ color: swatchHex }}
        >
          {value}
        </span>
      </div>
    </div>
  );
}

export default function AQIHeroCard({
  payload,
  loading,
  error,
  locationName,
  onRetry,
}: AQIHeroCardProps) {
  const { openDrawer } = useGemini();

  if (loading && !payload) {
    return (
      <section
        aria-label="Loading air quality visualization"
        className="surface-matte-dark rounded-3xl p-8 sm:p-10 animate-pulse text-[#F3EFE6]"
      >
        <div className="flex flex-col md:flex-row items-center justify-between gap-8">
          <div className="w-60 h-36 rounded-2xl bg-white/10" />
          <div className="flex-1 space-y-3 w-full">
            <div className="h-5 w-40 rounded-full bg-white/10" />
            <div className="h-8 w-64 rounded-lg bg-white/10" />
            <div className="h-4 w-full max-w-md rounded bg-white/10" />
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="h-16 rounded-2xl bg-white/10" />
              ))}
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (error && !payload) {
    return (
      <section
        role="alert"
        className="surface-matte-dark rounded-3xl p-8 text-center text-[#F3EFE6] space-y-3"
      >
        <AlertTriangle className="w-8 h-8 text-[#FBBF24] mx-auto" />
        <h3 className="text-base font-bold text-white">
          Air Quality Snapshot Temporarily Unavailable
        </h3>
        <p className="text-xs sm:text-sm text-[#C5D6CF] max-w-md mx-auto">{error}</p>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="btn-tactile inline-flex items-center gap-2 rounded-xl bg-[#0F5142] hover:bg-[#176D59] border border-[#8CE0C4]/30 px-4 py-2 text-xs font-semibold text-white"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Retry Air Quality</span>
          </button>
        )}
      </section>
    );
  }

  if (!payload) {
    return (
      <section className="surface-matte-dark rounded-3xl p-8 sm:p-10 text-center text-[#F3EFE6]">
        <Gauge className="w-8 h-8 text-[#8CE0C4] mx-auto mb-3 opacity-85" />
        <h3 className="text-base font-bold text-white">Choose a Region Above</h3>
        <p className="mt-1 text-sm text-[#9AB8AE] max-w-md mx-auto">
          Select an Indian city or enable GPS to initialize atmospheric air quality modeling.
        </p>
      </section>
    );
  }

  const { aqi, current, elevation, timezone } = payload;
  const hasCpcbEstimate =
    aqi.status === "SUCCESS" && aqi.aqi !== null && aqi.category !== null;

  const category = hasCpcbEstimate ? aqi.category! : null;
  const pres = category ? CATEGORY_PRESENTATION[category] : null;
  const catInfo = category ? CPCB_CATEGORIES[category] : null;

  const dominantMeta =
    aqi.dominantPollutant !== null
      ? POLLUTANT_REGISTRY[aqi.dominantPollutant]
      : null;

  return (
    <section
      aria-label="Primary air quality visualization"
      className="surface-matte-dark rounded-3xl p-6 sm:p-8 lg:p-10 relative overflow-hidden text-[#F3EFE6]"
    >
      {/* Inline subtle warning if refresh failed while showing cached last snapshot */}
      {error && (
        <div className="mb-4 rounded-2xl bg-[#FBF4E0]/10 border border-[#FBBF24]/30 px-4 py-2.5 flex items-center justify-between gap-2 text-xs text-[#FDE68A]">
          <span>Showing previous snapshot — refresh failed: {error}</span>
          {onRetry && (
            <button type="button" onClick={onRetry} className="font-semibold underline">
              Retry
            </button>
          )}
        </div>
      )}

      {/* Top Status & Provenance Row */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-6 border-b border-white/10">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 border border-white/15 px-3 py-1 text-[11px] font-semibold text-[#A7DFCD]">
            <Sparkles className="w-3 h-3" />
            <span>CAMS Atmospheric Model Estimate</span>
          </span>
          <span className="text-xs text-[#B5C8C1]">
            {locationName ? `${locationName} · ` : ""}
            CPCB-scale calculation from trailing 24h/8h modeled averages
          </span>
        </div>

        <div className="flex items-center gap-3 text-xs text-[#9AB8AE]">
          {elevation !== undefined && (
            <span className="hidden sm:inline font-mono text-[11px]">
              Elev. {Math.round(elevation)} m
            </span>
          )}
          <span className="inline-flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" />
            <time dateTime={current.timestamp}>
              {new Date(current.timestamp).toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </time>
            {timezone ? <span className="hidden md:inline opacity-75">({timezone})</span> : null}
          </span>
        </div>
      </div>

      {/* Main Split Observatory Centerpiece */}
      <div className="py-7 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Left: Semi-Circular AQI Gauge */}
        <div className="lg:col-span-5 flex flex-col items-center justify-center lg:border-r lg:border-white/10 lg:pr-8">
          {hasCpcbEstimate && pres ? (
            <>
              <SemiCircularGauge
                value={aqi.aqi!}
                swatchHex={pres.swatchHex}
                category={category!}
              />
              <div className="mt-4 flex flex-col items-center gap-2">
                <span
                  className="inline-flex items-center gap-2 rounded-full px-4 py-1 text-sm font-bold border"
                  style={{
                    backgroundColor: "rgba(255,255,255,0.08)",
                    color: "#F7F4EC",
                    borderColor: pres.swatchHex,
                  }}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: pres.swatchHex }}
                  />
                  {category}
                </span>
                {dominantMeta && (
                  <p className="text-xs text-[#C5D6CF]">
                    Primary driver:{" "}
                    <strong className="font-semibold text-white">
                      {dominantMeta.formula}
                    </strong>{" "}
                    ({dominantMeta.name})
                  </p>
                )}
              </div>
            </>
          ) : (
            <div className="py-6 text-center">
              <p className="text-sm font-semibold text-white">
                CPCB-Scale Estimate Unavailable
              </p>
              <p className="mt-1 text-xs text-[#9AB8AE] max-w-xs">{aqi.message}</p>
            </div>
          )}
        </div>

        {/* Right: Narrative Summary + Reference Atmospheric Indicators */}
        <div className="lg:col-span-7 space-y-6">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-widest text-[#8CE0C4]">
              Current Ambient Assessment
            </p>
            <h3 className="font-editorial text-2xl sm:text-3xl text-[#F7F4EC] mt-1 leading-snug">
              {catInfo
                ? catInfo.healthImpact
                : "Instantaneous model concentrations are shown below."}
            </h3>
            <p className="mt-2 text-xs text-[#9AB8AE] leading-relaxed">
              Derived from Open-Meteo Copernicus (CAMS) chemical modeling — clearly distinct from
              physical ground monitoring station instruments.
            </p>
            {hasCpcbEstimate && (
              <div className="mt-4">
                <button
                  type="button"
                  onClick={() =>
                    openDrawer({
                      initialPrompt: `Why is the modeled air quality in ${
                        locationName ?? "this location"
                      } currently ${category} (Model AQI ${aqi.aqi})${
                        dominantMeta ? ` driven by ${dominantMeta.formula}` : ""
                      }? Explain the likely atmospheric and emission factors.`,
                    })
                  }
                  className="btn-tactile inline-flex items-center gap-1.5 rounded-xl bg-[#0F5142] hover:bg-[#176D59] border border-[#8CE0C4]/30 px-4 py-2 text-xs font-semibold text-[#F7F4EC]"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#8CE0C4]" />
                  <span>Ask Gemini Why AQI Is {aqi.aqi}</span>
                </button>
              </div>
            )}
          </div>

          {/* Secondary Environmental Indicators Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-2xl bg-white/[0.06] border border-white/10 p-3.5">
              <div className="text-[11px] font-medium text-[#B5C8C1] flex items-center gap-1">
                <Gauge className="w-3.5 h-3.5 text-[#8CE0C4]" />
                <span>US EPA AQI</span>
              </div>
              <div className="mt-1.5 text-2xl font-bold font-mono text-white tabular-nums">
                {current.usAqi !== null ? Math.round(current.usAqi) : "—"}
              </div>
              <div className="text-[10px] text-[#8DA89F]">Hourly model</div>
            </div>

            <div className="rounded-2xl bg-white/[0.06] border border-white/10 p-3.5">
              <div className="text-[11px] font-medium text-[#B5C8C1] flex items-center gap-1">
                <Gauge className="w-3.5 h-3.5 text-[#8CE0C4]" />
                <span>European AQI</span>
              </div>
              <div className="mt-1.5 text-2xl font-bold font-mono text-white tabular-nums">
                {current.europeanAqi !== null ? Math.round(current.europeanAqi) : "—"}
              </div>
              <div className="text-[10px] text-[#8DA89F]">EAQI scale</div>
            </div>

            <div className="rounded-2xl bg-white/[0.06] border border-white/10 p-3.5">
              <div className="text-[11px] font-medium text-[#B5C8C1] flex items-center gap-1">
                <Sun className="w-3.5 h-3.5 text-[#FBBF24]" />
                <span>UV Index</span>
              </div>
              <div className="mt-1.5 text-2xl font-bold font-mono text-white tabular-nums">
                {current.uvIndex !== null ? current.uvIndex.toFixed(1) : "—"}
              </div>
              <div className="text-[10px] text-[#8DA89F]">Solar UV</div>
            </div>

            <div className="rounded-2xl bg-white/[0.06] border border-white/10 p-3.5">
              <div className="text-[11px] font-medium text-[#B5C8C1] flex items-center gap-1">
                <Wind className="w-3.5 h-3.5 text-[#B5C8C1]" />
                <span>Surface Dust</span>
              </div>
              <div className="mt-1.5 text-2xl font-bold font-mono text-white tabular-nums">
                {current.dust !== null ? current.dust.toFixed(1) : "—"}
              </div>
              <div className="text-[10px] text-[#8DA89F]">µg/m³</div>
            </div>
          </div>
        </div>
      </div>

      {/* Integrated CPCB Scale Spectrum */}
      {hasCpcbEstimate && (
        <div className="pt-5 border-t border-white/10">
          <AQIScale data={aqi} dark />
        </div>
      )}
    </section>
  );
}
