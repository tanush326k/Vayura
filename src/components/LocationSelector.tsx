"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { GeocodeLocationResult } from "@/lib/data/types";
import {
  MapPin,
  Navigation,
  Search,
  Loader2,
  X,
  Compass,
  RefreshCw,
} from "lucide-react";

export interface SelectedLocation {
  lat: number;
  lon: number;
  name: string;
  region?: string;
  source: "gps" | "search" | "preset" | "custom" | "default";
}

interface LocationSelectorProps {
  selectedLocation: SelectedLocation | null;
  onLocationChange: (loc: SelectedLocation) => void;
  onRefreshData?: () => void;
  isRefreshing?: boolean;
}

const STORAGE_KEY = "vayura:lastLocation";

const DEFAULT_CITY: SelectedLocation = {
  lat: 28.6139,
  lon: 77.209,
  name: "New Delhi",
  region: "Delhi, India",
  source: "default",
};

const CITY_PRESETS: Array<{ name: string; region: string; lat: number; lon: number }> = [
  { name: "New Delhi", region: "Delhi, India", lat: 28.6139, lon: 77.209 },
  { name: "Hyderabad", region: "Telangana, India", lat: 17.385, lon: 78.4867 },
  { name: "Mumbai", region: "Maharashtra, India", lat: 19.076, lon: 72.8777 },
  { name: "Bengaluru", region: "Karnataka, India", lat: 12.9716, lon: 77.5946 },
  { name: "Kolkata", region: "West Bengal, India", lat: 22.5726, lon: 88.3639 },
  { name: "Chennai", region: "Tamil Nadu, India", lat: 13.0827, lon: 80.2707 },
  { name: "Pune", region: "Maharashtra, India", lat: 18.5204, lon: 73.8567 },
  { name: "Ahmedabad", region: "Gujarat, India", lat: 23.0225, lon: 72.5714 },
  { name: "Jaipur", region: "Rajasthan, India", lat: 26.9124, lon: 75.7873 },
  { name: "Lucknow", region: "Uttar Pradesh, India", lat: 26.8467, lon: 80.9462 },
];

export default function LocationSelector({
  selectedLocation,
  onLocationChange,
  onRefreshData,
  isRefreshing = false,
}: LocationSelectorProps) {
  const [gpsStatus, setGpsStatus] = useState<"idle" | "detecting" | "granted" | "denied">("idle");
  const [gpsNote, setGpsNote] = useState<string | null>(null);

  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<GeocodeLocationResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  const [coordsOpen, setCoordsOpen] = useState(false);
  const [customLat, setCustomLat] = useState("");
  const [customLon, setCustomLon] = useState("");
  const [coordError, setCoordError] = useState<string | null>(null);

  const onLocationChangeRef = useRef(onLocationChange);
  useEffect(() => {
    onLocationChangeRef.current = onLocationChange;
  });

  const persistAndSelect = useCallback((loc: SelectedLocation) => {
    try {
      if (typeof window !== "undefined") {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(loc));
      }
    } catch {
      // Ignore storage failures
    }
    onLocationChangeRef.current(loc);
  }, []);

  const initializedRef = useRef(false);
  const selectedLocationRef = useRef(selectedLocation);
  const userSelectedRef = useRef(false);
  useEffect(() => {
    selectedLocationRef.current = selectedLocation;
  });

  const detectGPS = useCallback(
    (quietIfDenied = false) => {
      if (typeof navigator === "undefined" || !navigator.geolocation) {
        setGpsStatus("denied");
        if (!quietIfDenied) {
          setGpsNote("Browser geolocation is unavailable. Use city search or quick presets below.");
        }
        return;
      }

      setGpsStatus("detecting");
      setGpsNote(null);

      navigator.geolocation.getCurrentPosition(
        (pos) => {
          if (quietIfDenied && userSelectedRef.current) {
            return;
          }
          const lat = Number(pos.coords.latitude.toFixed(4));
          const lon = Number(pos.coords.longitude.toFixed(4));
          setGpsStatus("granted");
          setGpsNote(null);
          persistAndSelect({
            lat,
            lon,
            name: "Current Location",
            region: `${lat.toFixed(2)}° N, ${lon.toFixed(2)}° E`,
            source: "gps",
          });
        },
        (err) => {
          setGpsStatus("denied");
          if (!quietIfDenied) {
            setGpsNote(
              err.code === 1
                ? "Location permission was declined. Showing selected Indian city instead."
                : "Could not lock onto GPS signal. Search any city or pick a preset below."
            );
          }
        },
        { timeout: 7000, maximumAge: 120000, enableHighAccuracy: false }
      );
    },
    [persistAndSelect]
  );

  useEffect(() => {
    if (initializedRef.current) return;
    initializedRef.current = true;

    let active = true;
    if (!selectedLocationRef.current) {
      let initial = DEFAULT_CITY;
      try {
        const raw = typeof window !== "undefined" ? window.localStorage.getItem(STORAGE_KEY) : null;
        if (raw) {
          const parsed = JSON.parse(raw) as SelectedLocation;
          if (
            parsed &&
            typeof parsed.lat === "number" &&
            typeof parsed.lon === "number" &&
            Number.isFinite(parsed.lat) &&
            Number.isFinite(parsed.lon)
          ) {
            initial = parsed;
          }
        }
      } catch {
        // Fallback default
      }
      onLocationChangeRef.current(initial);

      if (typeof navigator !== "undefined" && navigator.permissions?.query) {
        navigator.permissions
          .query({ name: "geolocation" })
          .then((status) => {
            if (active && status.state === "granted" && !userSelectedRef.current) {
              detectGPS(true);
            }
          })
          .catch(() => {});
      }
    }

    return () => {
      active = false;
    };
  }, [detectGPS]);

  const handleSearchQueryChange = (nextQuery: string) => {
    setQuery(nextQuery);
    if (nextQuery.trim().length < 2) {
      setResults([]);
      setSearchError(null);
      setSearching(false);
    }
  };

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => {
      setSearching(true);
      setSearchError(null);
      fetch(`/api/geocode?q=${encodeURIComponent(trimmed)}`, {
        signal: controller.signal,
      })
        .then((res) => res.json())
        .then((json: { success: boolean; results?: GeocodeLocationResult[]; error?: string }) => {
          if (!json.success) {
            setSearchError(json.error ?? "Unable to search cities.");
            setResults([]);
          } else {
            setResults(json.results ?? []);
          }
        })
        .catch((err: unknown) => {
          if (controller.signal.aborted) return;
          setSearchError(err instanceof Error ? err.message : "Location search unavailable.");
        })
        .finally(() => {
          if (!controller.signal.aborted) setSearching(false);
        });
    }, 260);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  const selectSearchCandidate = (item: GeocodeLocationResult) => {
    userSelectedRef.current = true;
    const regionParts = [item.admin1, item.country].filter(Boolean);
    persistAndSelect({
      lat: Number(item.latitude.toFixed(4)),
      lon: Number(item.longitude.toFixed(4)),
      name: item.name,
      region: regionParts.join(", "),
      source: "search",
    });
    setQuery("");
    setResults([]);
    setSearchOpen(false);
    setGpsNote(null);
  };

  const selectPreset = (preset: (typeof CITY_PRESETS)[number]) => {
    userSelectedRef.current = true;
    persistAndSelect({
      lat: preset.lat,
      lon: preset.lon,
      name: preset.name,
      region: preset.region,
      source: "preset",
    });
    setSearchOpen(false);
    setCoordsOpen(false);
    setGpsNote(null);
  };

  const handleApplyCoords = (e: React.FormEvent) => {
    e.preventDefault();
    const lat = parseFloat(customLat);
    const lon = parseFloat(customLon);
    if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
      setCoordError("Latitude must be between -90 and 90.");
      return;
    }
    if (!Number.isFinite(lon) || lon < -180 || lon > 180) {
      setCoordError("Longitude must be between -180 and 180.");
      return;
    }
    userSelectedRef.current = true;
    setCoordError(null);
    persistAndSelect({
      lat: Number(lat.toFixed(4)),
      lon: Number(lon.toFixed(4)),
      name: "Custom Coordinates",
      region: `${lat.toFixed(3)}°, ${lon.toFixed(3)}°`,
      source: "custom",
    });
    setCoordsOpen(false);
    setGpsNote(null);
  };

  return (
    <section
      aria-label="Location selection and context"
      className="surface-card rounded-3xl p-5 sm:p-6 transition-all"
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-[#146E5A]/25 border border-[#7CE0C3]/30 text-[#7CE0C3] flex items-center justify-center shrink-0 mt-0.5">
            {gpsStatus === "detecting" ? (
              <Loader2 aria-hidden="true" className="w-5 h-5 animate-spin" />
            ) : (
              <MapPin aria-hidden="true" className="w-5 h-5" />
            )}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-semibold tracking-wider uppercase text-[#829D94]">
                Active Monitoring Region
              </span>
              {selectedLocation?.source === "gps" && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#10B981]/15 border border-[#6EE7B7]/35 px-2.5 py-0.5 text-[10px] font-bold text-[#6EE7B7]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#10B981]" />
                  GPS Locked
                </span>
              )}
              {selectedLocation?.source === "default" && (
                <span className="inline-flex items-center rounded-full bg-white/10 border border-white/15 px-2.5 py-0.5 text-[10px] font-medium text-[#B6CBC3]">
                  Default Preview
                </span>
              )}
            </div>

            <h2 className="font-editorial text-2xl sm:text-3xl font-semibold tracking-tight text-[#F3EFE6] mt-0.5 leading-none">
              {selectedLocation?.name ?? "Select a Location"}
            </h2>

            {selectedLocation && (
              <p className="text-xs text-[#829D94] mt-1.5 flex flex-wrap items-center gap-x-2">
                {selectedLocation.region && <span className="text-[#B6CBC3]">{selectedLocation.region}</span>}
                <span aria-hidden="true">·</span>
                <span className="font-mono text-[11px] text-[#7CE0C3]">
                  {Math.abs(selectedLocation.lat).toFixed(2)}°
                  {selectedLocation.lat >= 0 ? "N" : "S"},{" "}
                  {Math.abs(selectedLocation.lon).toFixed(2)}°
                  {selectedLocation.lon >= 0 ? "E" : "W"}
                </span>
              </p>
            )}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            aria-expanded={searchOpen}
            aria-controls="city-search-panel"
            onClick={() => {
              setSearchOpen((prev) => !prev);
              setCoordsOpen(false);
            }}
            className={`btn-tactile inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold border ${
              searchOpen
                ? "bg-[#7CE0C3] text-[#07120F] border-[#7CE0C3]"
                : "bg-white/[0.07] hover:bg-white/[0.13] text-[#F3EFE6] border-white/15"
            }`}
          >
            <Search aria-hidden="true" className="w-3.5 h-3.5" />
            <span>Search City</span>
          </button>

          <button
            type="button"
            onClick={() => detectGPS(false)}
            disabled={gpsStatus === "detecting"}
            className="btn-tactile inline-flex items-center gap-1.5 rounded-xl bg-white/[0.07] hover:bg-white/[0.13] border border-white/15 px-3.5 py-2 text-xs font-semibold text-[#F3EFE6] disabled:opacity-55"
          >
            {gpsStatus === "detecting" ? (
              <Loader2 aria-hidden="true" className="w-3.5 h-3.5 animate-spin text-[#7CE0C3]" />
            ) : (
              <Navigation aria-hidden="true" className="w-3.5 h-3.5 text-[#7CE0C3]" />
            )}
            <span>{gpsStatus === "detecting" ? "Locating…" : "Use My GPS"}</span>
          </button>

          <button
            type="button"
            aria-expanded={coordsOpen}
            aria-controls="custom-coords-panel"
            onClick={() => {
              setCoordsOpen((prev) => !prev);
              setSearchOpen(false);
            }}
            className={`btn-tactile inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold ${
              coordsOpen
                ? "bg-[#D6945C] text-[#07120F] border-[#D6945C]"
                : "bg-white/[0.07] hover:bg-white/[0.13] text-[#B6CBC3] border-white/15"
            }`}
          >
            <Compass aria-hidden="true" className="w-3.5 h-3.5" />
            <span>Coordinates</span>
          </button>

          {onRefreshData && selectedLocation && (
            <button
              type="button"
              onClick={onRefreshData}
              disabled={isRefreshing}
              title="Refresh air quality, weather, and forecast"
              className="btn-tactile inline-flex items-center gap-1.5 rounded-xl bg-[#146E5A] hover:bg-[#19846C] border border-[#7CE0C3]/35 px-3.5 py-2 text-xs font-semibold text-white disabled:opacity-55"
            >
              <RefreshCw aria-hidden="true" className={`w-3.5 h-3.5 ${isRefreshing ? "animate-spin" : ""}`} />
              <span>{isRefreshing ? "Syncing…" : "Refresh"}</span>
            </button>
          )}
        </div>
      </div>

      {gpsNote && (
        <div
          role="status"
          className="mt-4 rounded-2xl bg-[#F59E0B]/10 border border-[#F59E0B]/30 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#FCD34D]"
        >
          <span>{gpsNote}</span>
          <button
            type="button"
            onClick={() => detectGPS(false)}
            className="self-start sm:self-auto shrink-0 font-semibold underline hover:no-underline"
          >
            Retry GPS
          </button>
        </div>
      )}

      {searchOpen && (
        <div id="city-search-panel" className="mt-4 pt-4 border-t border-white/10 animate-fade-up">
          <label
            htmlFor="city-search-input"
            className="block text-[11px] font-semibold text-[#B6CBC3] mb-1.5"
          >
            Search City or Location
          </label>
          <div className="relative">
            <Search
              aria-hidden="true"
              className="w-4 h-4 text-[#829D94] absolute left-3.5 top-1/2 -translate-y-1/2"
            />
            <input
              id="city-search-input"
              type="text"
              value={query}
              onChange={(e) => handleSearchQueryChange(e.target.value)}
              placeholder="Search any Indian or global city (e.g., Visakhapatnam, Indore, Kochi, London)…"
              className="w-full rounded-xl border border-white/15 bg-[#07120F] pl-10 pr-10 py-2.5 text-sm text-[#F3EFE6] placeholder:text-[#6B877E] focus:outline-none focus:border-[#7CE0C3] focus:ring-2 focus:ring-[#7CE0C3]/20"
            />
            {query && (
              <button
                type="button"
                onClick={() => handleSearchQueryChange("")}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#829D94] hover:text-white"
              >
                <X aria-hidden="true" className="w-4 h-4" />
              </button>
            )}
          </div>

          {searching && (
            <div role="status" className="mt-2.5 flex items-center gap-2 text-xs text-[#829D94] px-1">
              <Loader2 aria-hidden="true" className="w-3.5 h-3.5 animate-spin text-[#7CE0C3]" />
              <span>Searching locations…</span>
            </div>
          )}

          {searchError && (
            <p role="alert" className="mt-2.5 text-xs text-[#FDA4AF] px-1">
              {searchError}
            </p>
          )}

          {!searching && results.length > 0 && (
            <ul className="mt-2.5 divide-y divide-white/10 rounded-xl border border-white/15 bg-[#07120F] overflow-hidden">
              {results.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => selectSearchCandidate(item)}
                    className="w-full px-4 py-2.5 text-left hover:bg-white/[0.08] transition-colors flex items-center justify-between gap-2"
                  >
                    <div>
                      <span className="text-sm font-semibold text-[#F3EFE6]">{item.name}</span>
                      <span className="ml-2 text-xs text-[#829D94]">
                        {[item.admin1, item.country].filter(Boolean).join(", ")}
                      </span>
                    </div>
                    <span className="text-[11px] font-mono text-[#7CE0C3] shrink-0">
                      {item.latitude.toFixed(2)}°, {item.longitude.toFixed(2)}°
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}

          {!searching && query.trim().length >= 2 && results.length === 0 && !searchError && (
            <p role="status" className="mt-2.5 text-xs text-[#829D94] px-1">
              No matching cities found for &ldquo;{query.trim()}&rdquo;.
            </p>
          )}
        </div>
      )}

      {coordsOpen && (
        <form
          id="custom-coords-panel"
          onSubmit={handleApplyCoords}
          className="mt-4 pt-4 border-t border-white/10 flex flex-wrap items-end gap-3 animate-fade-up"
        >
          <div>
            <label htmlFor="coord-lat" className="block text-[11px] font-semibold text-[#B6CBC3] mb-1">
              Latitude (-90 to 90)
            </label>
            <input
              id="coord-lat"
              type="number"
              step="any"
              min={-90}
              max={90}
              required
              placeholder="17.3850"
              value={customLat}
              onChange={(e) => setCustomLat(e.target.value)}
              className="w-36 rounded-xl border border-white/15 bg-[#07120F] px-3 py-2 text-sm text-[#F3EFE6] focus:outline-none focus:border-[#7CE0C3]"
            />
          </div>
          <div>
            <label htmlFor="coord-lon" className="block text-[11px] font-semibold text-[#B6CBC3] mb-1">
              Longitude (-180 to 180)
            </label>
            <input
              id="coord-lon"
              type="number"
              step="any"
              min={-180}
              max={180}
              required
              placeholder="78.4867"
              value={customLon}
              onChange={(e) => setCustomLon(e.target.value)}
              className="w-36 rounded-xl border border-white/15 bg-[#07120F] px-3 py-2 text-sm text-[#F3EFE6] focus:outline-none focus:border-[#7CE0C3]"
            />
          </div>
          <button
            type="submit"
            className="btn-tactile rounded-xl bg-[#146E5A] hover:bg-[#19846C] px-4 py-2 text-xs font-semibold text-white"
          >
            Load Coordinates
          </button>
          {coordError && (
            <p role="alert" className="text-xs text-[#FDA4AF] w-full">
              {coordError}
            </p>
          )}
        </form>
      )}

      <div className="mt-4 pt-3.5 border-t border-white/10 flex flex-wrap items-center gap-1.5">
        <span className="text-[11px] font-semibold text-[#829D94] mr-1">Indian Cities:</span>
        {CITY_PRESETS.map((city) => {
          const isCurrent =
            selectedLocation &&
            Math.abs(selectedLocation.lat - city.lat) < 0.05 &&
            Math.abs(selectedLocation.lon - city.lon) < 0.05;
          return (
            <button
              key={city.name}
              type="button"
              onClick={() => selectPreset(city)}
              className={`btn-tactile rounded-full px-3 py-1 text-xs font-semibold border ${
                isCurrent
                  ? "bg-[#F3EFE6] text-[#07120F] border-[#F3EFE6] shadow-sm"
                  : "bg-white/[0.05] hover:bg-white/[0.12] text-[#B6CBC3] border-white/10"
              }`}
            >
              {city.name}
            </button>
          );
        })}
      </div>
    </section>
  );
}
