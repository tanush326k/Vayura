"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Info } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import LocationSelector, { type SelectedLocation } from "@/components/LocationSelector";
import AQIHeroCard from "@/components/AQIHeroCard";
import AtmosphericContext from "@/components/AtmosphericContext";
import AirQualityTrend from "@/components/AirQualityTrend";
import AirQualityInterpretation from "@/components/AirQualityInterpretation";
import PollutantBreakdown from "@/components/PollutantBreakdown";
import ForecastSection from "@/components/ForecastSection";
import HouseholdAdvisory from "@/components/HouseholdAdvisory";
import { useGemini } from "@/components/GeminiProvider";
import { parseLocationFromSearchParams } from "@/lib/data/locationParams";
import { useAirQuality } from "@/lib/aqi/useAirQuality";
import { useForecast } from "@/lib/aqi/useForecast";
import { useWeather } from "@/lib/aqi/useWeather";

function DashboardContent() {
  const searchParams = useSearchParams();
  const urlLocation = useMemo(
    () => parseLocationFromSearchParams(searchParams),
    [searchParams]
  );
  const urlKey = urlLocation
    ? `${urlLocation.lat}:${urlLocation.lon}:${urlLocation.name}`
    : "";

  const [selectionState, setSelectionState] = useState<{
    forUrlKey: string;
    location: SelectedLocation;
  } | null>(null);
  const [refreshToken, setRefreshToken] = useState(0);
  const { setActiveEnvironment } = useGemini();

  const selectedLocation =
    selectionState && selectionState.forUrlKey === urlKey
      ? selectionState.location
      : urlLocation;

  const handleLocationChange = useCallback(
    (loc: SelectedLocation) => {
      setSelectionState({ forUrlKey: urlKey, location: loc });
    },
    [urlKey]
  );

  const coords = useMemo(
    () =>
      selectedLocation
        ? { lat: selectedLocation.lat, lon: selectedLocation.lon }
        : null,
    [selectedLocation]
  );

  const {
    data: aqPayload,
    loading: aqLoading,
    error: aqError,
  } = useAirQuality(coords, refreshToken);

  const {
    data: weatherPayload,
    loading: weatherLoading,
    error: weatherError,
  } = useWeather(coords, refreshToken);

  const {
    data: forecastData,
    loading: forecastLoading,
    error: forecastError,
  } = useForecast(coords, refreshToken);

  useEffect(() => {
    if (!selectedLocation) return;
    setActiveEnvironment({
      locationName: selectedLocation.name,
      region: selectedLocation.region,
      estimatedAqi: aqPayload?.aqi?.aqi ?? null,
      aqiCategory: aqPayload?.aqi?.category ?? null,
      dominantPollutant: aqPayload?.aqi?.dominantPollutant ?? null,
      pollutants: aqPayload?.current?.pollutants as Record<string, number | null> | undefined,
      weather: weatherPayload?.current
        ? {
            temperatureC: weatherPayload.current.temperatureC,
            humidityPct: weatherPayload.current.relativeHumidityPct,
            windSpeedKmh: weatherPayload.current.windSpeedKmh,
            boundaryLayerHeightM: weatherPayload.current.boundaryLayerHeightM,
            weatherLabel: weatherPayload.current.weatherLabel,
            visibilityKm:
              weatherPayload.current.visibilityMeters !== null
                ? Number((weatherPayload.current.visibilityMeters / 1000).toFixed(1))
                : null,
          }
        : undefined,
    });
  }, [aqPayload, selectedLocation, setActiveEnvironment, weatherPayload]);

  const handleRefresh = useCallback(() => {
    setRefreshToken((n) => n + 1);
  }, []);

  const householdOutdoorContext = useMemo(() => {
    if (!selectedLocation) return undefined;
    return {
      locationName: selectedLocation.name,
      estimatedAqi: aqPayload?.aqi?.aqi ?? null,
      aqiCategory: aqPayload?.aqi?.category ?? null,
      dominantPollutant: aqPayload?.aqi?.dominantPollutant ?? null,
      temperatureC: weatherPayload?.current?.temperatureC ?? null,
      humidityPct: weatherPayload?.current?.relativeHumidityPct ?? null,
    };
  }, [aqPayload, selectedLocation, weatherPayload]);

  return (
    <div className="min-h-screen bg-[#07120F] text-[#F3EFE6] flex flex-col">
      <Navbar />

      <main
        id="main-content"
        tabIndex={-1}
        className="flex-1 max-w-6xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 space-y-7 focus:outline-none"
      >
        <h1 className="sr-only">
          Environmental Observatory Dashboard
          {selectedLocation ? ` — ${selectedLocation.name}` : ""}
        </h1>

        {/* 1. Location & Contextual Information */}
        <LocationSelector
          selectedLocation={selectedLocation}
          onLocationChange={handleLocationChange}
          onRefreshData={handleRefresh}
          isRefreshing={aqLoading || weatherLoading || forecastLoading}
        />

        {/* 2. Primary Air-Quality Visualization */}
        <AQIHeroCard
          payload={aqPayload}
          loading={aqLoading}
          error={aqError}
          locationName={selectedLocation?.name}
          onRetry={handleRefresh}
        />

        {/* 3. Meteorology & Atmospheric Stability Context */}
        {coords && (
          <AtmosphericContext
            weather={weatherPayload}
            loading={weatherLoading}
            error={weatherError}
            locationName={selectedLocation?.name}
            onRetry={handleRefresh}
          />
        )}

        {/* 4. Air-Quality Interpretation */}
        {aqPayload && <AirQualityInterpretation aqi={aqPayload.aqi} />}

        {/* 5. 24-Hour Trailing Modeled Trend */}
        {aqPayload && <AirQualityTrend payload={aqPayload} />}

        {/* 6. Pollutant Composition & Breakdown */}
        {aqPayload && <PollutantBreakdown payload={aqPayload} />}

        {/* 7. 48-Hour Forecast Visualization */}
        {coords && (
          <div id="forecast">
            <ForecastSection
              loading={forecastLoading}
              error={forecastError}
              data={forecastData}
              onRetry={handleRefresh}
            />
          </div>
        )}

        {/* 8. Interactive Household Recommendations */}
        <HouseholdAdvisory outdoorContext={householdOutdoorContext} />

        {/* 9. Data-Source Transparency */}
        <section
          aria-label="Data source transparency"
          className="surface-inset rounded-2xl px-5 py-4 text-xs text-[#B6CBC3]"
        >
          <div className="flex items-start gap-2.5">
            <Info className="w-4 h-4 text-[#7CE0C3] shrink-0 mt-0.5" />
            <div className="space-y-1 leading-relaxed">
              <p>
                <strong className="font-semibold text-[#F3EFE6]">Data Provenance:</strong> Ambient
                concentrations, US/European indices, and 48-hour outlooks come from the Open-Meteo
                Air Quality API powered by Copernicus Atmosphere Monitoring Service (CAMS / ECMWF),
                paired with Open-Meteo Weather model meteorology (CC BY 4.0).
              </p>
              <p className="text-[#829D94]">
                Model-estimated CPCB-scale AQI values are computed strictly from trailing 24-hour
                and 8-hour modeled pollutant averages using Indian CPCB NAQI breakpoints and are
                distinct from physical ground-station telemetry.
              </p>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#07120F] flex items-center justify-center text-sm text-[#829D94]">
          Initializing Vayura Observatory…
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
