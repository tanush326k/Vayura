"use client";

/**
 * VAYURA — Air Quality Intelligence Platform
 * src/app/dashboard/page.tsx
 *
 * Milestone 2 Steps 1–4 — Dashboard Core: AQI Hero Card + Station Selection
 * + Pollutant Sub-index Breakdown + AQI Scale + Forecast Chart.
 */

import { useCallback, useState } from 'react';
import AQIHeroCard from '@/components/AQIHeroCard';
import AQIScale from '@/components/AQIScale';
import ForecastSection from '@/components/ForecastSection';
import PollutantBreakdown from '@/components/PollutantBreakdown';
import StationSelector from '@/components/StationSelector';
import { useAirQuality } from '@/lib/aqi/useAirQuality';
import { useForecast, type ForecastCoords } from '@/lib/aqi/useForecast';
import Link from 'next/link';

export default function DashboardPage() {
  const [stationId, setStationId] = useState<string | null>(null);
  const [forecastCoords, setForecastCoords] = useState<ForecastCoords | null>(null);

  // Stable callback — StationSelector uses a ref internally, but we memo here
  // so the prop identity doesn't change on re-renders caused by AQI state updates.
  const handleStationSelect = useCallback((id: string) => {
    setStationId(id);
  }, []);

  // Called once by StationSelector when geolocation coordinates become available.
  // These coordinates drive the forecast fetch independently of station selection.
  const handleCoordinatesReady = useCallback((lat: number, lon: number) => {
    setForecastCoords({ lat, lon });
  }, []);

  const { data, loading, error } = useAirQuality(stationId);
  const { data: forecastData, loading: forecastLoading, error: forecastError } = useForecast(forecastCoords);

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8">
      <div className="mx-auto max-w-2xl space-y-6">
        {/* Header */}
        <header className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Air Quality Dashboard</h1>
            <p className="text-sm text-slate-500">
              Real-time CPCB NAQI — based on ground station observations
            </p>
          </div>
          <Link
            href="/"
            className="text-sm text-indigo-600 hover:underline focus:outline-none focus:ring-2 focus:ring-indigo-500 rounded"
          >
            ← Home
          </Link>
        </header>

        {/* Station selector */}
        <section aria-label="Station selection">
          <StationSelector
            onSelect={handleStationSelect}
            onCoordinatesReady={handleCoordinatesReady}
          />
        </section>

        {/* AQI hero */}
        <section aria-label="Current air quality index">
          <AQIHeroCard data={data} loading={loading} error={error} />
        </section>

        {/* AQI scale — shown when AQI is successfully computed */}
        {data && data.status === 'SUCCESS' && data.aqi !== null && (
          <section aria-label="CPCB NAQI scale position">
            <AQIScale data={data} />
          </section>
        )}

        {/* Pollutant breakdown — rendered only when sub-index data is available */}
        {data && Object.keys(data.subIndices).length > 0 && (
          <section aria-label="Pollutant sub-index breakdown">
            <PollutantBreakdown data={data} />
          </section>
        )}

        {/* 48-hour forecast — shown once coordinates are available */}
        {forecastCoords && (
          <ForecastSection
            loading={forecastLoading}
            error={forecastError}
            data={forecastData}
          />
        )}
      </div>
    </main>
  );
}
