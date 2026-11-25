"use client";

/**
 * VAYURA — Air Quality Intelligence Platform
 * src/components/StationSelector.tsx
 *
 * Discovers nearby monitoring stations via browser geolocation and
 * GET /api/stations?lat=…&lon=…&radius=25.
 *
 * - Requires lat+lon (the API enforces this).
 * - No hard-coded coordinates or location fallback.
 * - If geolocation is denied/unavailable, shows an understandable message
 *   and a retry action.
 * - onSelect is called once per user action; stable via useCallback in the parent.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import type { StationMetadata } from '@/lib/data/types';
import { MapPin, Loader2, AlertTriangle, ChevronDown } from 'lucide-react';

interface StationSelectorProps {
  /** Called with the selected station id whenever the selection changes. */
  onSelect: (stationId: string) => void;
  /**
   * Optional. Called once when geolocation coordinates become available.
   * Used by the dashboard to initiate the nearby forecast fetch.
   */
  onCoordinatesReady?: (lat: number, lon: number) => void;
}

type GeoState =
  | { phase: 'idle' }
  | { phase: 'requesting' }
  | { phase: 'denied'; message: string }
  | { phase: 'ready'; lat: number; lon: number };

export default function StationSelector({ onSelect, onCoordinatesReady }: StationSelectorProps) {
  const [geoState, setGeoState] = useState<GeoState>({ phase: 'idle' });
  const [stations, setStations] = useState<StationMetadata[]>([]);
  const [stationsLoading, setStationsLoading] = useState(false);
  const [stationsError, setStationsError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string>('');

  const onSelectRef = useRef(onSelect);
  useEffect(() => { onSelectRef.current = onSelect; });

  const onCoordinatesReadyRef = useRef(onCoordinatesReady);
  useEffect(() => { onCoordinatesReadyRef.current = onCoordinatesReady; });

  const requestGeolocation = useCallback(() => {
    if (!navigator.geolocation) {
      setGeoState({ phase: 'denied', message: 'Geolocation is not supported by this browser.' });
      return;
    }
    setGeoState({ phase: 'requesting' });
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGeoState({ phase: 'ready', lat: pos.coords.latitude, lon: pos.coords.longitude });
        onCoordinatesReadyRef.current?.(pos.coords.latitude, pos.coords.longitude);
      },
      (err) => {
        setGeoState({
          phase: 'denied',
          message: err.code === 1
            ? 'Location access denied. Enable it in your browser settings and try again.'
            : err.message || 'Could not determine your location.',
        });
      },
      { timeout: 10_000, maximumAge: 60_000 }
    );
  }, []);

  useEffect(() => { requestGeolocation(); }, [requestGeolocation]);

  useEffect(() => {
    if (geoState.phase !== 'ready') return;

    const { lat, lon } = geoState;
    const controller = new AbortController();
    setStationsLoading(true);
    setStationsError(null);
    setStations([]);
    setSelectedId('');

    const url = `/api/stations?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}&radius=25`;

    fetch(url, { signal: controller.signal })
      .then((res) => res.json())
      .then((json: { success: boolean; stations?: StationMetadata[]; error?: string }) => {
        if (!json.success) {
          setStationsError(json.error ?? 'Failed to load stations.');
        } else {
          const list = json.stations ?? [];
          setStations(list);
          if (list.length > 0 && list[0]) {
            setSelectedId(list[0].id);
            onSelectRef.current(list[0].id);
          }
        }
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setStationsError(err instanceof Error ? err.message : 'Failed to load stations.');
      })
      .finally(() => {
        if (!controller.signal.aborted) setStationsLoading(false);
      });

    return () => { controller.abort(); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [geoState]);

  const handleChange = useCallback((e: React.ChangeEvent<HTMLSelectElement>) => {
    const id = e.target.value;
    setSelectedId(id);
    onSelectRef.current(id);
  }, []);

  // ── Geolocation pending ──────────────────────────────────────────────────────
  if (geoState.phase === 'idle' || geoState.phase === 'requesting') {
    return (
      <div className="flex items-center gap-2.5 rounded-2xl border border-white/8 bg-white/3 px-5 py-4">
        <Loader2 className="w-4 h-4 text-indigo-400 animate-spin shrink-0" />
        <p className="text-sm text-white/50" aria-live="polite">Requesting your location…</p>
      </div>
    );
  }

  // ── Geolocation denied / error ───────────────────────────────────────────────
  if (geoState.phase === 'denied') {
    return (
      <div role="alert" className="rounded-2xl border border-amber-500/20 bg-amber-500/8 p-5">
        <div className="flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="text-sm font-medium text-amber-300">Location unavailable</p>
            <p className="mt-0.5 text-xs text-amber-400/70">{geoState.message}</p>
          </div>
        </div>
        <button
          onClick={requestGeolocation}
          className="mt-4 w-full rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/20 px-4 py-2 text-sm font-medium text-amber-300 transition-colors"
        >
          Try again
        </button>
      </div>
    );
  }

  // ── Stations loading ─────────────────────────────────────────────────────────
  if (stationsLoading) {
    return (
      <div className="flex items-center gap-2.5 rounded-2xl border border-white/8 bg-white/3 px-5 py-4">
        <Loader2 className="w-4 h-4 text-indigo-400 animate-spin shrink-0" />
        <p className="text-sm text-white/50" aria-live="polite">Searching for nearby monitoring stations…</p>
      </div>
    );
  }

  // ── Stations error ───────────────────────────────────────────────────────────
  if (stationsError) {
    return (
      <div role="alert" className="rounded-2xl border border-red-500/20 bg-red-500/8 p-5">
        <div className="flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-medium text-red-300">Could not load stations</p>
            <p className="mt-0.5 text-xs text-red-400/70">{stationsError}</p>
            <p className="mt-1.5 text-xs text-red-400/50">
              The OpenAQ data provider may be temporarily unavailable or responding slowly.
              The page will not auto-retry; please reload to try again.
            </p>
          </div>
        </div>
      </div>
    );
  }

  // ── No stations found ────────────────────────────────────────────────────────
  if (stations.length === 0) {
    return (
      <div className="rounded-2xl border border-white/8 bg-white/3 px-5 py-4 text-center">
        <MapPin className="w-5 h-5 text-white/25 mx-auto mb-2" />
        <p className="text-sm text-white/40">No monitoring stations found within 25 km of your location.</p>
      </div>
    );
  }

  // ── Station selector ─────────────────────────────────────────────────────────
  return (
    <div className="rounded-2xl border border-white/8 bg-white/3 px-5 py-4">
      <div className="flex items-center gap-2 mb-3">
        <MapPin className="w-4 h-4 text-indigo-400 shrink-0" />
        <label htmlFor="station-select" className="text-xs font-semibold uppercase tracking-wider text-white/40">
          Monitoring Station
        </label>
        <span className="ml-auto text-[10px] text-white/25 bg-white/5 border border-white/8 rounded-full px-2 py-0.5">
          {stations.length} within 25 km
        </span>
      </div>
      <div className="relative">
        <select
          id="station-select"
          value={selectedId}
          onChange={handleChange}
          className="w-full appearance-none rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 pr-10 text-sm text-white/90 focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/30 transition-colors cursor-pointer"
        >
          {stations.map((s) => {
            const label = [
              s.name,
              s.city ? `· ${s.city}` : null,
              s.distanceKm != null ? `(${s.distanceKm.toFixed(1)} km)` : null,
            ].filter(Boolean).join(' ');
            return <option key={s.id} value={s.id}>{label}</option>;
          })}
        </select>
        <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30 pointer-events-none" />
      </div>
    </div>
  );
}
