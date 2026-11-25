"use client";

/**
 * VAYURA — Air Quality Intelligence Platform
 * src/components/AQIHeroCard.tsx
 *
 * Displays the current CPCB AQI prominently.
 * - Shows AQI only when the backend result status is SUCCESS and aqi is non-null.
 * - Uses the existing CPCB category and colour mapping (CPCB_CATEGORIES).
 * - Clearly distinguishes: loading, error, insufficient data, and valid readings.
 * - Does NOT perform AQI calculations; renders the backend result verbatim.
 */

import type { CPCBAQIResult } from '@/lib/aqi/types';
import { CPCB_CATEGORIES, POLLUTANT_REGISTRY } from '@/lib/aqi/types';
import { MapPin, AlertTriangle, Activity } from 'lucide-react';

interface AQIHeroCardProps {
  data: CPCBAQIResult | null;
  loading: boolean;
  error?: string;
}

function LoadingSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading air quality data"
      className="rounded-2xl border border-white/8 bg-white/4 p-8 text-center"
    >
      <div className="mx-auto h-4 w-28 rounded-lg bg-white/10 mb-6 animate-pulse" />
      <div className="mx-auto h-24 w-28 rounded-2xl bg-white/10 mb-5 animate-pulse" />
      <div className="mx-auto h-7 w-36 rounded-full bg-white/10 mb-3 animate-pulse" />
      <div className="mx-auto h-4 w-56 rounded-lg bg-white/10 animate-pulse" />
    </div>
  );
}

export default function AQIHeroCard({ data, loading, error }: AQIHeroCardProps) {
  if (loading) return <LoadingSkeleton />;

  if (error) {
    return (
      <div
        role="alert"
        className="rounded-2xl border border-red-500/20 bg-red-500/8 p-8 text-center"
      >
        <AlertTriangle className="w-8 h-8 text-red-400 mx-auto mb-3" />
        <p className="text-red-300 font-semibold">Could not load air quality data</p>
        <p className="mt-1.5 text-sm text-red-400/70">{error}</p>
        <p className="mt-3 text-xs text-red-400/50">
          This may be due to a slow data provider. The page will retry automatically.
        </p>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="rounded-2xl border border-white/8 bg-white/3 p-10 text-center">
        <div className="w-14 h-14 rounded-full bg-white/6 flex items-center justify-center mx-auto mb-4">
          <MapPin className="w-6 h-6 text-white/30" />
        </div>
        <p className="text-white/40 font-medium">Select a monitoring station</p>
        <p className="mt-1 text-sm text-white/25">
          Your nearest stations will appear above once location access is granted.
        </p>
      </div>
    );
  }

  // Non-success statuses
  if (data.status !== 'SUCCESS' || data.aqi === null || data.category === null) {
    return (
      <div className="rounded-2xl border border-amber-500/20 bg-amber-500/6 p-8 text-center">
        <Activity className="w-7 h-7 text-amber-400 mx-auto mb-3" />
        <p className="text-amber-300 font-semibold">AQI Unavailable</p>
        <p className="mt-2 text-sm text-amber-400/70">{data.message}</p>
        <p className="mt-2 text-xs text-amber-400/50">
          Status: <span className="font-mono">{data.status}</span>
          {' · '}{data.availablePollutantsCount} pollutant
          {data.availablePollutantsCount !== 1 ? 's' : ''} available
        </p>
        <p className="mt-2 text-xs text-amber-400/40">
          Calculated at{' '}
          <time dateTime={data.timestamp}>{new Date(data.timestamp).toLocaleString()}</time>
        </p>
      </div>
    );
  }

  const catInfo = CPCB_CATEGORIES[data.category];
  const dominantLabel =
    data.dominantPollutant !== null
      ? POLLUTANT_REGISTRY[data.dominantPollutant]?.formula ?? data.dominantPollutant
      : null;

  // Convert hex to rgba for glass glow
  const glowColor = catInfo.colorHex + '22';

  return (
    <article
      aria-label={`Current AQI: ${data.aqi}, ${data.category}`}
      className="rounded-2xl border p-8 relative overflow-hidden"
      style={{
        borderColor: catInfo.colorHex + '40',
        background: `radial-gradient(ellipse at 50% 0%, ${catInfo.colorHex}12 0%, transparent 70%), rgba(255,255,255,0.03)`,
      }}
    >
      {/* Subtle top glow */}
      <div
        className="absolute top-0 left-1/2 -translate-x-1/2 w-48 h-1 rounded-full blur-sm"
        style={{ backgroundColor: catInfo.colorHex }}
        aria-hidden="true"
      />

      <div className="text-center">
        <p className="text-xs font-semibold uppercase tracking-widest text-white/40 mb-5">
          Current AQI · CPCB NAQI
        </p>

        {/* AQI number */}
        <p
          className="text-8xl font-black leading-none mb-4 tabular-nums"
          style={{ color: catInfo.colorHex }}
          aria-label={`AQI ${data.aqi}`}
        >
          {data.aqi}
        </p>

        {/* Category badge */}
        <span
          className="inline-block rounded-full px-5 py-1.5 text-sm font-bold text-white shadow-lg"
          style={{ backgroundColor: catInfo.colorHex, boxShadow: `0 4px 20px ${catInfo.colorHex}50` }}
        >
          {data.category}
        </span>

        {/* Health impact */}
        <p className="mt-4 text-sm text-white/50 max-w-xs mx-auto leading-relaxed">
          {catInfo.healthImpact}
        </p>

        {/* Dominant pollutant */}
        {dominantLabel !== null && (
          <p className="mt-3 text-sm text-white/40">
            Dominant pollutant:{' '}
            <span className="font-semibold text-white/70">{dominantLabel}</span>
          </p>
        )}

        {/* Quality flags */}
        {data.hasFlaggedReadings && data.flaggedPollutants.length > 0 && (
          <p className="mt-3 text-xs text-amber-400/80 flex items-center justify-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5" />
            Flagged readings: {data.flaggedPollutants.join(', ')}
          </p>
        )}

        {/* Timestamp */}
        <p className="mt-5 text-[10px] text-white/25">
          AQI calculated at{' '}
          <time dateTime={data.timestamp}>{new Date(data.timestamp).toLocaleString()}</time>
        </p>
      </div>
    </article>
  );
}
