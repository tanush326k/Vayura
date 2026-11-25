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
import { Wind, ChevronLeft } from 'lucide-react';

export default function DashboardPage() {
  const [stationId, setStationId] = useState<string | null>(null);
  const [forecastCoords, setForecastCoords] = useState<ForecastCoords | null>(null);

  const handleStationSelect = useCallback((id: string) => {
    setStationId(id);
  }, []);

  const handleCoordinatesReady = useCallback((lat: number, lon: number) => {
    setForecastCoords({ lat, lon });
  }, []);

  const { data, loading, error } = useAirQuality(stationId);
  const { data: forecastData, loading: forecastLoading, error: forecastError } = useForecast(forecastCoords);

  return (
    <div className="min-h-screen bg-[#060d1f] text-white">
      {/* Fixed background */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute inset-0 bg-gradient-to-br from-[#060d1f] via-[#0d1a3a] to-[#060d1f]" />
        <div className="absolute top-0 right-1/4 w-96 h-96 bg-indigo-600/8 rounded-full blur-3xl" />
        <div className="absolute bottom-1/3 left-1/4 w-72 h-72 bg-cyan-500/6 rounded-full blur-3xl" />
        <div
          className="absolute inset-0 opacity-[0.025]"
          style={{
            backgroundImage: 'radial-gradient(circle, rgba(255,255,255,0.8) 1px, transparent 1px)',
            backgroundSize: '32px 32px',
          }}
        />
      </div>

      {/* Layout */}
      <div className="relative z-10 flex flex-col min-h-screen">
        {/* Header */}
        <header className="sticky top-0 z-20 backdrop-blur-md bg-[#060d1f]/80 border-b border-white/6">
          <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-cyan-400 flex items-center justify-center shadow-lg shadow-indigo-500/30">
                <Wind className="w-4 h-4 text-white" strokeWidth={2.5} />
              </div>
              <div>
                <h1 className="text-sm font-bold tracking-tight text-white">VAYURA</h1>
                <p className="text-[10px] text-white/35 leading-tight">Air Quality Dashboard</p>
              </div>
            </div>
            <Link
              href="/"
              className="flex items-center gap-1.5 text-sm text-white/50 hover:text-white/80 transition-colors"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              Home
            </Link>
          </div>
        </header>

        {/* Content */}
        <main className="flex-1 max-w-5xl mx-auto w-full px-6 py-8 space-y-6">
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

          {/* AQI scale */}
          {data && data.status === 'SUCCESS' && data.aqi !== null && (
            <section aria-label="CPCB NAQI scale position">
              <AQIScale data={data} />
            </section>
          )}

          {/* Pollutant breakdown */}
          {data && Object.keys(data.subIndices).length > 0 && (
            <section aria-label="Pollutant sub-index breakdown">
              <PollutantBreakdown data={data} />
            </section>
          )}

          {/* 48-hour forecast */}
          {forecastCoords && (
            <ForecastSection
              loading={forecastLoading}
              error={forecastError}
              data={forecastData}
            />
          )}
        </main>

        {/* Footer */}
        <footer className="text-center py-4 text-[10px] text-white/20 border-t border-white/5">
          Real-time CPCB NAQI from ground station observations · Open-Meteo CAMS forecast
        </footer>
      </div>
    </div>
  );
}
