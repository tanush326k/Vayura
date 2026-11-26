"use client";

import Link from "next/link";
import type { LocationAirQualityPayload } from "@/lib/data/types";
import type { PollutantCode, SubIndexResult } from "@/lib/aqi/types";
import { POLLUTANT_REGISTRY } from "@/lib/aqi/types";
import { CATEGORY_PRESENTATION } from "@/lib/aqi/presentation";
import { useGemini } from "@/components/GeminiProvider";
import { FlaskConical, Sparkles, BookOpen } from "lucide-react";

interface PollutantBreakdownProps {
  payload: LocationAirQualityPayload;
}

const DISPLAY_ORDER: PollutantCode[] = ["PM25", "PM10", "NO2", "SO2", "O3", "CO"];

const KNOWLEDGE_SLUG_MAP: Record<string, string> = {
  PM25: "pm25-and-pm10",
  PM10: "pm25-and-pm10",
  NO2: "nitrogen-dioxide",
  SO2: "sulphur-dioxide",
  O3: "ground-level-ozone",
  CO: "carbon-monoxide",
};

const POLLUTANT_CONTEXT: Record<string, { origin: string; impact: string }> = {
  PM25: {
    origin: "Vehicle exhaust, biomass & fireworks smoke, secondary aerosols",
    impact: "Penetrates deep into alveoli and bloodstream; primary driver of haze.",
  },
  PM10: {
    origin: "Road & construction dust, soil resuspension, industrial grinding",
    impact: "Irritates upper airways, eyes, and nose; cleared effectively by rain.",
  },
  NO2: {
    origin: "High-temperature fuel combustion in traffic & power plants",
    impact: "Inflames airways and reacts in sunlight to form ground-level ozone.",
  },
  SO2: {
    origin: "Coal power stations, industrial boilers, smelting",
    impact: "Triggers bronchial irritation and forms secondary sulphate particles.",
  },
  O3: {
    origin: "Formed in sunlight from NOₓ + VOCs (not emitted directly)",
    impact: "Peaks on hot afternoons; causes oxidative airway stress & crop damage.",
  },
  CO: {
    origin: "Incomplete combustion in idling traffic or unvented indoor fires",
    impact: "Reduces oxygen transport in blood; hazardous in enclosed spaces.",
  },
};

function unitLabel(unit: "ug/m3" | "mg/m3"): string {
  return unit === "ug/m3" ? "µg/m³" : "mg/m³";
}

export default function PollutantBreakdown({ payload }: PollutantBreakdownProps) {
  const { openDrawer } = useGemini();
  const { aqi, current } = payload;
  const dominantSet = new Set<PollutantCode>(aqi.dominantPollutants);

  const cards = DISPLAY_ORDER.map((code) => {
    const sub: SubIndexResult | undefined = aqi.subIndices[code];
    const currentConc = current.pollutants[code];
    const currentUnit = current.units[code];
    return { code, sub, currentConc, currentUnit };
  }).filter((item) => item.sub !== undefined || item.currentConc !== undefined);

  if (cards.length === 0) {
    return null;
  }

  cards.sort((a, b) => (b.sub?.subIndex ?? -1) - (a.sub?.subIndex ?? -1));

  return (
    <section aria-label="Pollutant composition and breakdown">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-4 px-1">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-widest text-[#829D94] flex items-center gap-1.5">
            <FlaskConical className="w-3.5 h-3.5 text-[#7CE0C3]" />
            <span>Pollutant Composition</span>
          </span>
          <h3 className="font-editorial text-xl sm:text-2xl text-[#F3EFE6] mt-0.5">
            Atmospheric Species &amp; Sub-Index Contribution
          </h3>
        </div>
        <span className="text-xs text-[#829D94]">
          Modeled concentration · CPCB-scale sub-index (0–500)
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {cards.map(({ code, sub, currentConc, currentUnit }) => {
          const meta = POLLUTANT_REGISTRY[code];
          const isDominant = dominantSet.has(code);
          const pres = sub ? CATEGORY_PRESENTATION[sub.category] : null;
          const pct = sub ? Math.min(100, Math.max(4, (sub.subIndex / 500) * 100)) : 0;
          const knowledgeSlug = KNOWLEDGE_SLUG_MAP[code] ?? "pm25-and-pm10";

          return (
            <div
              key={code}
              className={`surface-card rounded-2xl p-5 transition-all flex flex-col justify-between ${
                isDominant ? "ring-1 ring-[#7CE0C3]/45" : ""
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-lg font-extrabold text-[#F3EFE6]">
                        {meta.formula}
                      </span>
                      {isDominant && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#146E5A]/40 border border-[#7CE0C3]/35 px-2 py-0.5 text-[10px] font-bold text-[#7CE0C3]">
                          <Sparkles className="w-2.5 h-2.5" />
                          Primary Driver
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#829D94] mt-0.5">{meta.name}</p>
                  </div>

                  {sub && pres ? (
                    <div className="text-right">
                      <div
                        className="text-2xl font-black font-mono tabular-nums leading-none"
                        style={{ color: pres.darkInkHex }}
                      >
                        {sub.subIndex}
                      </div>
                      <div className="text-[10px] font-medium text-[#829D94] mt-0.5">
                        sub-index
                      </div>
                    </div>
                  ) : (
                    <span className="text-[11px] font-medium text-[#829D94]">Hourly</span>
                  )}
                </div>

                {sub && pres && (
                  <div className="my-3">
                    <div className="h-2 w-full rounded-full bg-black/40 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-700 ease-out"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: pres.swatchHex,
                        }}
                      />
                    </div>
                  </div>
                )}

                <div className="pt-2.5 border-t border-white/10 flex items-center justify-between gap-2 text-xs">
                  <div>
                    <span className="text-[#829D94]">Current: </span>
                    <span className="font-mono font-bold text-[#F3EFE6] tabular-nums">
                      {currentConc !== undefined
                        ? currentConc.toFixed(1)
                        : sub?.concentration.toFixed(1)}
                    </span>{" "}
                    <span className="text-[11px] text-[#829D94]">
                      {unitLabel(currentUnit ?? meta.standardUnit)}
                    </span>
                  </div>

                  {sub && pres && (
                    <span
                      className="rounded-full px-2.5 py-0.5 text-[10px] font-bold border"
                      style={{
                        backgroundColor: pres.darkBadgeBg,
                        color: pres.darkInkHex,
                        borderColor: pres.darkBadgeBorder,
                      }}
                    >
                      {sub.category}
                    </span>
                  )}
                </div>

                {sub && currentConc !== undefined && (
                  <p className="mt-1.5 text-[10px] text-[#829D94]">
                    {meta.standardAveragingPeriod} model avg: {sub.concentration.toFixed(1)}{" "}
                    {unitLabel(sub.standardUnit)}
                  </p>
                )}

                {POLLUTANT_CONTEXT[code] && (
                  <div className="mt-2.5 surface-inset rounded-xl px-3 py-2 text-[11px] text-[#B6CBC3] space-y-0.5">
                    <p>
                      <strong className="text-[#F3EFE6]">Sources:</strong>{" "}
                      {POLLUTANT_CONTEXT[code]!.origin}
                    </p>
                    <p>
                      <strong className="text-[#F3EFE6]">Impact:</strong>{" "}
                      {POLLUTANT_CONTEXT[code]!.impact}
                    </p>
                  </div>
                )}
              </div>

              <div className="mt-3 pt-2.5 border-t border-white/10 flex items-center justify-between text-[11px]">
                <Link
                  href={`/knowledge/${knowledgeSlug}`}
                  className="inline-flex items-center gap-1 font-semibold text-[#B6CBC3] hover:text-[#7CE0C3]"
                >
                  <BookOpen className="w-3 h-3" />
                  <span>Read Guide</span>
                </Link>
                <button
                  type="button"
                  onClick={() =>
                    openDrawer({
                      initialPrompt: `Explain what ${meta.name} (${meta.formula}) is, where it comes from, and what a modeled level around ${
                        currentConc !== undefined
                          ? currentConc.toFixed(1)
                          : sub?.concentration.toFixed(1)
                      } ${unitLabel(currentUnit ?? meta.standardUnit)} means in practical terms.`,
                    })
                  }
                  className="inline-flex items-center gap-1 font-semibold text-[#7CE0C3] hover:underline"
                >
                  <Sparkles className="w-3 h-3" />
                  <span>Ask Gemini</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
