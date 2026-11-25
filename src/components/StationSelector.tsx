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

  // Keep a ref to the latest onSelect so we can call it without adding it to
  // the fetch-stations effect dependency array (which could cause re-fetches).
  const onSelectRef = useRef(onSelect);
  useEffect(() => {
    onSelectRef.current = onSelect;
  });

  const onCoordinatesReadyRef = useRef(onCoordinatesReady);
  useEffect(() => {
    onCoordinatesReadyRef.current = onCoordinatesReady;
  });

  const requestGeolocation = useCallback(() => {
    if (!navigator.geolocation) {
      setGeoState({
        phase: 'denied',
        message: 'Geolocation is not supported by this browser.',
      });
      return;
    }
    setGeoState({ phase: 'requesting' });
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGeoState({
          phase: 'ready',
          lat: pos.coords.latitude,
          lon: pos.coords.longitude,
        });
        onCoordinatesReadyRef.current?.(pos.coords.latitude, pos.coords.longitude);
      },
      (err) => {
        setGeoState({
          phase: 'denied',
          message:
            err.code === 1
              ? 'Location access was denied. Enable it in your browser settings and try again.'
              : err.message || 'Could not determine your location.',
        });
      },
      { timeout: 10_000, maximumAge: 60_000 }
    );
  }, []);

  // Request geolocation once on mount.
  useEffect(() => {
    requestGeolocation();
  }, [requestGeolocation]);

  // Fetch stations whenever coordinates become available.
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
      .then(
        (json: { success: boolean; stations?: StationMetadata[]; error?: string }) => {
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
        }
      )
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setStationsError(
          err instanceof Error ? err.message : 'Failed to load stations.'
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setStationsLoading(false);
      });

    return () => {
      controller.abort();
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [geoState]);

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLSelectElement>) => {
      const id = e.target.value;
      setSelectedId(id);
      onSelectRef.current(id);
    },
    []
  );

  // ── Geolocation pending ──────────────────────────────────────────────────────
  if (geoState.phase === 'idle' || geoState.phase === 'requesting') {
    return (
      <p className="text-sm text-slate-500" aria-live="polite">
        Requesting your location…
      </p>
    );
  }

  // ── Geolocation denied / error ───────────────────────────────────────────────
  if (geoState.phase === 'denied') {
    return (
      <div
        role="alert"
        className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-center"
      >
        <p className="text-sm text-amber-800">{geoState.message}</p>
        <button
          onClick={requestGeolocation}
          className="mt-3 rounded bg-amber-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-amber-700 focus:outline-none focus:ring-2 focus:ring-amber-500"
        >
          Try again
        </button>
      </div>
    );
  }

  // ── Stations loading ─────────────────────────────────────────────────────────
  if (stationsLoading) {
    return (
      <p className="text-sm text-slate-500" aria-live="polite">
        Loading nearby stations…
      </p>
    );
  }

  // ── Stations error ───────────────────────────────────────────────────────────
  if (stationsError) {
    return (
      <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-center">
        <p className="text-sm text-red-700">{stationsError}</p>
      </div>
    );
  }

  // ── No stations found ────────────────────────────────────────────────────────
  if (stations.length === 0) {
    return (
      <p className="text-sm text-slate-500">
        No monitoring stations found within 25 km of your location.
      </p>
    );
  }

  // ── Station selector ─────────────────────────────────────────────────────────
  return (
    <div className="w-full max-w-sm">
      <label
        htmlFor="station-select"
        className="mb-1 block text-sm font-medium text-slate-700"
      >
        Monitoring station
      </label>
      <select
        id="station-select"
        value={selectedId}
        onChange={handleChange}
        className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
      >
        {stations.map((s) => {
          const label = [
            s.name,
            s.city ? `· ${s.city}` : null,
            s.distanceKm != null ? `(${s.distanceKm.toFixed(1)} km)` : null,
          ]
            .filter(Boolean)
            .join(' ');
          return (
            <option key={s.id} value={s.id}>
              {label}
            </option>
          );
        })}
      </select>
      <p className="mt-1 text-xs text-slate-400">
        {stations.length} station{stations.length !== 1 ? 's' : ''} within 25 km
      </p>
    </div>
  );
}
