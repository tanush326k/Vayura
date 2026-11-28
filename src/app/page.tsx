"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import HouseholdAdvisory from "@/components/HouseholdAdvisory";
import { useGemini } from "@/components/GeminiProvider";
import { CATEGORY_PRESENTATION } from "@/lib/aqi/presentation";
import { ALL_KNOWLEDGE_ARTICLES } from "@/lib/knowledge";
import { coordCacheKey, getClientCached, setClientCached } from "@/lib/cache/clientSessionCache";
import type { LocationAirQualityPayload, LocationWeatherPayload } from "@/lib/data/types";
import {
  ArrowRight,
  Compass,
  CalendarRange,
  BookOpen,
  Sparkles,
  Thermometer,
  Droplets,
  Wind,
  Layers,
  Send,
  Loader2,
  MapPin,
  ShieldCheck,
} from "lucide-react";

const FEATURED_CITIES = [
  { name: "New Delhi", region: "Delhi, India", lat: 28.6139, lon: 77.209 },
  { name: "Hyderabad", region: "Telangana, India", lat: 17.385, lon: 78.4867 },
  { name: "Mumbai", region: "Maharashtra, India", lat: 19.076, lon: 72.8777 },
  { name: "Bengaluru", region: "Karnataka, India", lat: 12.9716, lon: 77.5946 },
  { name: "Kolkata", region: "West Bengal, India", lat: 22.5726, lon: 88.3639 },
  { name: "Chennai", region: "Tamil Nadu, India", lat: 13.0827, lon: 80.2707 },
];

const FEATURED_GUIDES = [
  {
    slug: "pm25-and-pm10",
    tag: "Air Pollution",
    title: "PM2.5 & PM10: Why Particle Diameter Governs Exposure",
    desc: "Compare fine combustion aerosols with coarse road & construction dust across CPCB standards.",
  },
  {
    slug: "fog-mist-and-haze",
    tag: "Atmosphere",
    title: "Fog, Mist & Haze: Water Droplets vs. Dry Aerosols",
    desc: "How WMO visibility thresholds and humidity separate pure morning mist from pollution haze.",
  },
  {
    slug: "diwali-fireworks-pollution",
    tag: "Indian Sources",
    title: "Diwali Fireworks & Autumn Inversion Plumes",
    desc: "Why festive pyrotechnics combine with calm nocturnal boundary layers to trap particulates.",
  },
  {
    slug: "air-act-1981",
    tag: "Indian Law",
    title: "Air Act 1981, EPA 1986, CPCB & NCAP Explained",
    desc: "Understand India's statutory clean air governance, State Boards, and citizen roles.",
  },
];

const STARTER_PROMPTS = [
  "What is the difference between mist, fog, haze, and smog?",
  "Why does temperature inversion trap winter pollution?",
  "How does India's National Clean Air Programme (NCAP) work?",
  "How does Diwali affect urban particulate pollution?",
];

export default function HomePage() {
  const { openDrawer } = useGemini();
  const [selectedCityIdx, setSelectedCityIdx] = useState(0);
  const [aqSnap, setAqSnap] = useState<LocationAirQualityPayload | null>(null);
  const [weatherSnap, setWeatherSnap] = useState<LocationWeatherPayload | null>(null);
  const [snapLoading, setSnapLoading] = useState(true);
  const [quickQuestion, setQuickQuestion] = useState("");

  const activeCity = FEATURED_CITIES[selectedCityIdx] ?? FEATURED_CITIES[0]!;

  useEffect(() => {
    const aqKey = coordCacheKey("aq", activeCity.lat, activeCity.lon);
    const wxKey = coordCacheKey("wx", activeCity.lat, activeCity.lon);
    const cachedAq = getClientCached<LocationAirQualityPayload>(aqKey);
    const cachedWx = getClientCached<LocationWeatherPayload>(wxKey);

    if (cachedAq && cachedWx) {
      setAqSnap(cachedAq);
      setWeatherSnap(cachedWx);
      setSnapLoading(false);
      return;
    }

    const controller = new AbortController();
    setSnapLoading(true);
    Promise.all([
      fetch(`/api/air-quality?lat=${activeCity.lat}&lon=${activeCity.lon}`, {
        signal: controller.signal,
      }).then((r) => r.json()),
      fetch(`/api/weather?lat=${activeCity.lat}&lon=${activeCity.lon}`, {
        signal: controller.signal,
      }).then((r) => r.json()),
    ])
      .then(([aq, wx]) => {
        if (controller.signal.aborted) return;
        if (aq?.success) {
          setClientCached(aqKey, aq, 180_000);
          setAqSnap(aq);
        } else {
          setAqSnap(null);
        }
        if (wx?.success) {
          setClientCached(wxKey, wx, 180_000);
          setWeatherSnap(wx);
        } else {
          setWeatherSnap(null);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setAqSnap(null);
          setWeatherSnap(null);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setSnapLoading(false);
      });
    return () => controller.abort();
  }, [activeCity.lat, activeCity.lon]);

  const aqiVal = aqSnap?.aqi?.aqi ?? null;
  const aqiCat = aqSnap?.aqi?.category ?? null;
  const aqiPres = aqiCat ? CATEGORY_PRESENTATION[aqiCat] : null;

  const handleQuickAsk = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickQuestion.trim()) return;
    const q = quickQuestion.trim();
    setQuickQuestion("");
    openDrawer({ initialPrompt: q });
  };

  return (
    <div className="min-h-screen bg-[#07120F] text-[#F3EFE6] flex flex-col">
      <Navbar />

      <main
        id="main-content"
        tabIndex={-1}
        className="flex-1 max-w-6xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-16 focus:outline-none"
      >
        {/* 1. Hero & Live Atmospheric Observatory */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center animate-fade-up">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full bg-[#146E5A]/30 border border-[#7CE0C3]/35 px-3.5 py-1 text-xs font-semibold text-[#7CE0C3]">
              <span className="w-2 h-2 rounded-full bg-[#7CE0C3] animate-pulse-soft" />
              <span>India-First Environmental Intelligence</span>
            </div>

            <h1 className="font-editorial text-5xl sm:text-6xl tracking-tight text-[#F3EFE6] leading-[1.06]">
              See the air clearly,{" "}
              <span className="text-[#7CE0C3] italic">from atmospheric physics to daily action.</span>
            </h1>

            <p className="text-base sm:text-lg text-[#B6CBC3] leading-relaxed max-w-2xl">
              Vayura connects live Copernicus atmospheric air-quality modeling, meteorological
              mixing-layer stability, India-focused environmental literacy, and streaming Gemini AI
              into one coherent platform.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href={`/dashboard?lat=${activeCity.lat}&lon=${activeCity.lon}&name=${encodeURIComponent(
                  activeCity.name
                )}`}
                className="btn-tactile inline-flex items-center gap-2 rounded-2xl bg-[#7CE0C3] hover:bg-[#9BE9D3] px-6 py-3.5 text-sm font-bold text-[#07120F] shadow-md"
              >
                <span>Open Live Observatory</span>
                <ArrowRight className="w-4 h-4" />
              </Link>

              <Link
                href="/assistant"
                className="btn-tactile inline-flex items-center gap-2 rounded-2xl bg-[#146E5A]/45 hover:bg-[#146E5A]/70 border border-[#7CE0C3]/35 px-5 py-3.5 text-sm font-semibold text-[#F3EFE6]"
              >
                <Sparkles className="w-4 h-4 text-[#7CE0C3]" />
                <span>Ask Gemini AI</span>
              </Link>

              <Link
                href="/knowledge"
                className="btn-tactile inline-flex items-center gap-2 rounded-2xl bg-white/[0.06] hover:bg-white/[0.13] border border-white/15 px-5 py-3.5 text-sm font-semibold text-[#F3EFE6]"
              >
                <BookOpen className="w-4 h-4 text-[#D6945C]" />
                <span>Knowledge Centre</span>
              </Link>
            </div>

            {/* Key Value Proposition Strip */}
            <div className="pt-2 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-[#B6CBC3]">
              <div className="surface-inset rounded-2xl px-3.5 py-2.5 flex items-center gap-2">
                <Compass className="w-4 h-4 text-[#7CE0C3] shrink-0" />
                <span>Transparent CPCB-scale modeling</span>
              </div>
              <div className="surface-inset rounded-2xl px-3.5 py-2.5 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#7CE0C3] shrink-0" />
                <span>Streaming Gemini AI companion</span>
              </div>
              <div className="surface-inset rounded-2xl px-3.5 py-2.5 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#7CE0C3] shrink-0" />
                <span>Ephemeral, consent-gated plans</span>
              </div>
            </div>
          </div>

          {/* Right Live Observatory Preview Card */}
          <div className="lg:col-span-5">
            <div className="surface-matte-dark rounded-3xl p-6 space-y-5 relative overflow-hidden">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-semibold uppercase tracking-widest text-[#829D94] flex items-center gap-1.5">
                  <MapPin className="w-3 h-3 text-[#7CE0C3]" />
                  <span>Live Atmospheric Model Preview</span>
                </span>
                <span className="rounded-full bg-white/10 border border-white/10 px-2.5 py-0.5 text-[10px] font-mono text-[#B6CBC3]">
                  CAMS · Not a Sensor
                </span>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {FEATURED_CITIES.map((city, idx) => (
                  <button
                    key={city.name}
                    type="button"
                    onClick={() => setSelectedCityIdx(idx)}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition-all border ${
                      idx === selectedCityIdx
                        ? "bg-[#F3EFE6] text-[#07120F] border-[#F3EFE6]"
                        : "bg-white/[0.06] text-[#B6CBC3] border-white/10 hover:bg-white/[0.14]"
                    }`}
                  >
                    {city.name}
                  </button>
                ))}
              </div>

              {snapLoading ? (
                <div className="py-12 flex items-center justify-center gap-2 text-xs text-[#829D94]">
                  <Loader2 className="w-4 h-4 animate-spin text-[#7CE0C3]" />
                  <span>Syncing atmospheric model for {activeCity.name}…</span>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-end justify-between gap-4 border-b border-white/10 pb-4">
                    <div>
                      <p className="text-xs text-[#829D94]">{activeCity.region}</p>
                      <h2 className="font-editorial text-3xl text-white leading-tight">
                        {activeCity.name}
                      </h2>
                      <p className="text-[11px] text-[#B6CBC3] mt-1">
                        {aqiCat
                          ? `CPCB-scale estimate: ${aqiCat}`
                          : "Instantaneous model profile"}
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] uppercase tracking-wider text-[#829D94] block">
                        Model AQI
                      </span>
                      <span
                        className="text-5xl font-black font-mono tabular-nums leading-none"
                        style={{ color: aqiPres ? aqiPres.swatchHex : "#7CE0C3" }}
                      >
                        {aqiVal ?? "—"}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 text-xs">
                    <div className="surface-inset rounded-2xl p-3">
                      <span className="text-[10px] text-[#829D94] flex items-center gap-1">
                        <Thermometer className="w-3 h-3 text-[#D6945C]" />
                        Temperature
                      </span>
                      <div className="font-mono font-bold text-sm mt-1 text-[#F3EFE6]">
                        {weatherSnap?.current?.temperatureC !== null &&
                        weatherSnap?.current?.temperatureC !== undefined
                          ? `${weatherSnap.current.temperatureC.toFixed(1)}°C`
                          : "—"}
                      </div>
                    </div>

                    <div className="surface-inset rounded-2xl p-3">
                      <span className="text-[10px] text-[#829D94] flex items-center gap-1">
                        <Droplets className="w-3 h-3 text-[#7CE0C3]" />
                        Humidity
                      </span>
                      <div className="font-mono font-bold text-sm mt-1 text-[#F3EFE6]">
                        {weatherSnap?.current?.relativeHumidityPct !== null &&
                        weatherSnap?.current?.relativeHumidityPct !== undefined
                          ? `${Math.round(weatherSnap.current.relativeHumidityPct)}% RH`
                          : "—"}
                      </div>
                    </div>

                    <div className="surface-inset rounded-2xl p-3">
                      <span className="text-[10px] text-[#829D94] flex items-center gap-1">
                        <Wind className="w-3 h-3 text-[#7CE0C3]" />
                        Wind &amp; PM2.5
                      </span>
                      <div className="font-mono font-bold text-sm mt-1 text-[#F3EFE6]">
                        {weatherSnap?.current?.windSpeedKmh !== null &&
                        weatherSnap?.current?.windSpeedKmh !== undefined
                          ? `${weatherSnap.current.windSpeedKmh.toFixed(0)} km/h`
                          : "—"}{" "}
                        ·{" "}
                        {aqSnap?.current?.pollutants?.PM25 !== undefined
                          ? `${aqSnap.current.pollutants.PM25.toFixed(0)} µg/m³`
                          : "—"}
                      </div>
                    </div>

                    <div className="surface-inset rounded-2xl p-3">
                      <span className="text-[10px] text-[#829D94] flex items-center gap-1">
                        <Layers className="w-3 h-3 text-[#7CE0C3]" />
                        Mixing Layer
                      </span>
                      <div className="font-mono font-bold text-sm mt-1 text-[#7CE0C3]">
                        {weatherSnap?.current?.boundaryLayerHeightM !== null &&
                        weatherSnap?.current?.boundaryLayerHeightM !== undefined
                          ? `${weatherSnap.current.boundaryLayerHeightM} m`
                          : "—"}
                      </div>
                    </div>
                  </div>

                  <Link
                    href={`/dashboard?lat=${activeCity.lat}&lon=${activeCity.lon}&name=${encodeURIComponent(
                      activeCity.name
                    )}`}
                    className="btn-tactile w-full rounded-2xl bg-[#146E5A] hover:bg-[#19846C] border border-[#7CE0C3]/35 py-2.5 text-xs font-semibold text-white flex items-center justify-center gap-1.5"
                  >
                    <span>Explore {activeCity.name} 48h Forecast &amp; Stability</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* 2. Connected Intelligence Architecture (4 Pillars) */}
        <section aria-label="Platform capabilities" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Link
            href="/dashboard"
            className="btn-tactile surface-card rounded-3xl p-6 space-y-3 group hover:border-[#7CE0C3]/45"
          >
            <div className="w-10 h-10 rounded-2xl bg-[#146E5A]/30 border border-[#7CE0C3]/30 flex items-center justify-center text-[#7CE0C3]">
              <Compass className="w-5 h-5" />
            </div>
            <h2 className="text-base font-bold text-[#F3EFE6] group-hover:text-[#7CE0C3]">
              Pollution &amp; Stability
            </h2>
            <p className="text-xs text-[#B6CBC3] leading-relaxed">
              Copernicus CAMS pollutant chemistry paired with wind, humidity, visibility, and
              mixing-layer trapping height.
            </p>
          </Link>

          <Link
            href="/dashboard#forecast"
            className="btn-tactile surface-card rounded-3xl p-6 space-y-3 group hover:border-[#7CE0C3]/45"
          >
            <div className="w-10 h-10 rounded-2xl bg-[#D6945C]/20 border border-[#D6945C]/35 flex items-center justify-center text-[#D6945C]">
              <CalendarRange className="w-5 h-5" />
            </div>
            <h2 className="text-base font-bold text-[#F3EFE6] group-hover:text-[#7CE0C3]">
              24h Trend &amp; 48h Forecast
            </h2>
            <p className="text-xs text-[#B6CBC3] leading-relaxed">
              Interactive hourly trajectories across PM2.5, PM10, O₃, and NO₂ with cleanest-window
              identification.
            </p>
          </Link>

          <Link
            href="/assistant"
            className="btn-tactile surface-card rounded-3xl p-6 space-y-3 group hover:border-[#7CE0C3]/45"
          >
            <div className="w-10 h-10 rounded-2xl bg-[#146E5A]/30 border border-[#7CE0C3]/30 flex items-center justify-center text-[#7CE0C3]">
              <Sparkles className="w-5 h-5" />
            </div>
            <h2 className="text-base font-bold text-[#F3EFE6] group-hover:text-[#7CE0C3]">
              Streaming Gemini AI
            </h2>
            <p className="text-xs text-[#B6CBC3] leading-relaxed">
              Real multi-turn Q&amp;A across environmental science, Indian clean-air laws, weather
              physics, and live city context.
            </p>
          </Link>

          <Link
            href="/knowledge"
            className="btn-tactile surface-card rounded-3xl p-6 space-y-3 group hover:border-[#7CE0C3]/45"
          >
            <div className="w-10 h-10 rounded-2xl bg-[#D6945C]/20 border border-[#D6945C]/35 flex items-center justify-center text-[#D6945C]">
              <BookOpen className="w-5 h-5" />
            </div>
            <h2 className="text-base font-bold text-[#F3EFE6] group-hover:text-[#7CE0C3]">
              Knowledge Centre
            </h2>
            <p className="text-xs text-[#B6CBC3] leading-relaxed">
              {ALL_KNOWLEDGE_ARTICLES.length} visual guides on particulates, Diwali plumes,
              inversions, Air Act 1981, EPA 1986, and NCAP.
            </p>
          </Link>
        </section>

        {/* 3. Interactive Ask Gemini Launcher */}
        <section
          aria-label="Quick ask Gemini environmental assistant"
          className="surface-matte-dark rounded-3xl p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center"
        >
          <div className="lg:col-span-6 space-y-3">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-widest text-[#7CE0C3]">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Ask Vayura Gemini AI</span>
            </span>
            <h2 className="font-editorial text-3xl sm:text-4xl text-[#F3EFE6] leading-tight">
              Ask any question on air pollution, atmospheric physics, or Indian air policy.
            </h2>
            <p className="text-xs sm:text-sm text-[#B6CBC3] leading-relaxed">
              Start a streaming conversation grounded in scientific clarity—distinguishing facts,
              model estimates, and practical steps.
            </p>
          </div>

          <div className="lg:col-span-6 space-y-3">
            <form onSubmit={handleQuickAsk} className="flex gap-2">
              <input
                type="text"
                value={quickQuestion}
                onChange={(e) => setQuickQuestion(e.target.value)}
                placeholder="Ask anything (e.g., Why does winter smog worsen in Indian cities?)…"
                className="flex-1 rounded-2xl bg-[#07120F] border border-white/15 px-4 py-3 text-xs sm:text-sm text-[#F3EFE6] placeholder:text-[#6B877E] focus:outline-none focus:border-[#7CE0C3]"
              />
              <button
                type="submit"
                disabled={!quickQuestion.trim()}
                className="btn-tactile rounded-2xl bg-[#7CE0C3] hover:bg-[#9BE9D3] px-5 py-3 text-xs sm:text-sm font-bold text-[#07120F] disabled:opacity-45 inline-flex items-center gap-1.5"
              >
                <Send className="w-4 h-4" />
                <span>Ask</span>
              </button>
            </form>

            <div className="flex flex-wrap gap-2">
              {STARTER_PROMPTS.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => openDrawer({ initialPrompt: p })}
                  className="btn-tactile rounded-full bg-white/[0.07] hover:bg-white/[0.15] border border-white/10 px-3 py-1 text-[11px] font-medium text-[#EBF3F0]"
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* 4. Selective Editorial Warm-Ivory Knowledge Showcase */}
        <section
          aria-label="Featured knowledge guides"
          className="surface-editorial rounded-3xl p-6 sm:p-8 space-y-5"
        >
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-widest text-[#0F5142]">
                Environmental Knowledge Centre
              </span>
              <h2 className="font-editorial text-3xl text-[#131B18] mt-0.5">
                Essential Atmospheric &amp; India Governance Guides
              </h2>
            </div>
            <Link
              href="/knowledge"
              className="text-xs font-bold text-[#0F5142] hover:underline inline-flex items-center gap-1"
            >
              <span>Browse all {ALL_KNOWLEDGE_ARTICLES.length} guides</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {FEATURED_GUIDES.map((g) => (
              <Link
                key={g.slug}
                href={`/knowledge/${g.slug}`}
                className="btn-tactile rounded-2xl bg-[#FCFBF7] border border-[#CBBFA8] p-5 flex flex-col justify-between group hover:border-[#0F5142]"
              >
                <div className="space-y-2">
                  <span className="inline-block rounded-full bg-[#DCEBE4] px-2.5 py-0.5 text-[10px] font-bold text-[#0F5142]">
                    {g.tag}
                  </span>
                  <h3 className="text-sm font-bold text-[#131B18] group-hover:text-[#0F5142] leading-snug">
                    {g.title}
                  </h3>
                  <p className="text-xs text-[#4C5753] leading-relaxed">{g.desc}</p>
                </div>
                <span className="mt-4 inline-flex items-center gap-1 text-[11px] font-bold text-[#0F5142]">
                  <span>Read &amp; Ask Gemini</span>
                  <ArrowRight className="w-3 h-3" />
                </span>
              </Link>
            ))}
          </div>
        </section>

        {/* 5. Embedded Household Protection Studio */}
        <HouseholdAdvisory
          outdoorContext={
            aqSnap
              ? {
                  locationName: activeCity.name,
                  estimatedAqi: aqSnap.aqi?.aqi ?? null,
                  aqiCategory: aqSnap.aqi?.category ?? null,
                  dominantPollutant: aqSnap.aqi?.dominantPollutant ?? null,
                  temperatureC: weatherSnap?.current?.temperatureC ?? null,
                  humidityPct: weatherSnap?.current?.relativeHumidityPct ?? null,
                }
              : undefined
          }
        />
      </main>

      <Footer />
    </div>
  );
}
