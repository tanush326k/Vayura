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
 * - The timestamp shown is the server calculation time, not the sensor observation time.
 */

import type { CPCBAQIResult } from '@/lib/aqi/types';
import { CPCB_CATEGORIES } from '@/lib/aqi/types';
import { POLLUTANT_REGISTRY } from '@/lib/aqi/types';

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
      className="rounded-2xl border border-slate-200 bg-slate-50 p-8 text-center animate-pulse"
    >
      <div className="mx-auto h-6 w-32 rounded bg-slate-200 mb-4" />
      <div className="mx-auto h-20 w-24 rounded bg-slate-200 mb-4" />
      <div className="mx-auto h-4 w-48 rounded bg-slate-200" />
    </div>
  );
}

export default function AQIHeroCard({ data, loading, error }: AQIHeroCardProps) {
  if (loading) {
    return <LoadingSkeleton />;
  }

  if (error) {
    return (
      <div
        role="alert"
        className="rounded-2xl border border-red-200 bg-red-50 p-8 text-center"
      >
        <p className="text-red-700 font-medium">Could not load air quality data</p>
        <p className="mt-1 text-sm text-red-600">{error}</p>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-slate-50 p-8 text-center text-slate-500">
        Select a station to view AQI.
      </div>
    );
  }

  // Non-success statuses: AQI cannot be declared.
  if (data.status !== 'SUCCESS' || data.aqi === null || data.category === null) {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-8 text-center">
        <p className="text-amber-800 font-semibold">AQI Unavailable</p>
        <p className="mt-2 text-sm text-amber-700">{data.message}</p>
        <p className="mt-1 text-xs text-amber-600">
          Status:{' '}
          <span className="font-mono">{data.status}</span>
          {' · '}{data.availablePollutantsCount} pollutant
          {data.availablePollutantsCount !== 1 ? 's' : ''} available
        </p>
        <p className="mt-2 text-xs text-amber-500">
          Calculated at{' '}
          <time dateTime={data.timestamp}>
            {new Date(data.timestamp).toLocaleString()}
          </time>
        </p>
      </div>
    );
  }

  const catInfo = CPCB_CATEGORIES[data.category];

  const dominantLabel =
    data.dominantPollutant !== null
      ? POLLUTANT_REGISTRY[data.dominantPollutant]?.formula ??
        data.dominantPollutant
      : null;

  return (
    <article
      aria-label={`Current AQI: ${data.aqi}, ${data.category}`}
      className="rounded-2xl border-2 p-8 text-center shadow-sm"
      style={{ borderColor: catInfo.colorHex }}
    >
      <h2 className="text-sm font-semibold uppercase tracking-widest text-slate-500 mb-2">
        Current AQI
      </h2>

      {/* AQI number */}
      <p
        className="text-7xl font-extrabold leading-none"
        style={{ color: catInfo.colorHex }}
        aria-label={`AQI ${data.aqi}`}
      >
        {data.aqi}
      </p>

      {/* Category badge */}
      <span
        className="mt-3 inline-block rounded-full px-4 py-1 text-sm font-semibold text-white"
        style={{ backgroundColor: catInfo.colorHex }}
      >
        {data.category}
      </span>

      {/* Health impact */}
      <p className="mt-3 text-sm text-slate-600">{catInfo.healthImpact}</p>

      {/* Dominant pollutant */}
      {dominantLabel !== null && (
        <p className="mt-3 text-sm text-slate-700">
          Dominant pollutant:{' '}
          <span className="font-semibold">{dominantLabel}</span>
        </p>
      )}

      {/* Quality flags */}
      {data.hasFlaggedReadings && data.flaggedPollutants.length > 0 && (
        <p className="mt-2 text-xs text-orange-600">
          ⚠ Flagged readings: {data.flaggedPollutants.join(', ')}
        </p>
      )}

      {/* Server calculation timestamp — explicitly labelled as such */}
      <p className="mt-4 text-xs text-slate-400">
        AQI calculated at{' '}
        <time dateTime={data.timestamp}>
          {new Date(data.timestamp).toLocaleString()}
        </time>
      </p>
    </article>
  );
}
