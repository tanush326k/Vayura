"use client";

import Link from "next/link";
import type { CPCBAQIResult } from "@/lib/aqi/types";
import { CATEGORY_PRESENTATION } from "@/lib/aqi/presentation";
import { useGemini } from "@/components/GeminiProvider";
import {
  HeartHandshake,
  PersonStanding,
  DoorOpen,
  Sparkles,
  BookOpen,
} from "lucide-react";

interface AirQualityInterpretationProps {
  aqi: CPCBAQIResult | null;
}

export default function AirQualityInterpretation({ aqi }: AirQualityInterpretationProps) {
  const { openDrawer } = useGemini();

  if (!aqi || aqi.status !== "SUCCESS" || !aqi.category) {
    return null;
  }

  const pres = CATEGORY_PRESENTATION[aqi.category];

  const items = [
    {
      icon: PersonStanding,
      title: "Outdoor Activity",
      body: pres.generalGuidance,
    },
    {
      icon: HeartHandshake,
      title: "Sensitive Groups",
      body: pres.sensitiveGroups,
    },
    {
      icon: DoorOpen,
      title: "Home Ventilation",
      body: pres.ventilationGuidance,
    },
  ];

  return (
    <section aria-label="Air quality interpretation">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-4 px-1">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-widest text-[#829D94]">
            Practical Interpretation
          </span>
          <h3 className="font-editorial text-xl sm:text-2xl text-[#F3EFE6] mt-0.5">
            What Today&rsquo;s Air Quality Means
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/knowledge/aqi-vs-concentration"
            className="btn-tactile inline-flex items-center gap-1.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 px-3 py-1.5 text-xs font-semibold text-[#F3EFE6]"
          >
            <BookOpen className="w-3.5 h-3.5 text-[#7CE0C3]" />
            <span>How AQI Works</span>
          </Link>
          <button
            type="button"
            onClick={() =>
              openDrawer({
                initialPrompt:
                  "Given today's modeled AQI and weather conditions on my dashboard, how can I protect my family today and plan outdoor activities? (Please provide non-diagnostic practical guidance.)",
              })
            }
            className="btn-tactile inline-flex items-center gap-1.5 rounded-xl bg-[#146E5A] hover:bg-[#19846C] border border-[#7CE0C3]/35 px-3.5 py-1.5 text-xs font-semibold text-white"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#7CE0C3]" />
            <span>Ask Gemini About Today</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {items.map(({ icon: Icon, title, body }) => (
          <div
            key={title}
            className="surface-card rounded-2xl p-5 flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center gap-2.5 mb-3">
                <div
                  className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border"
                  style={{
                    backgroundColor: pres.darkBadgeBg,
                    color: pres.darkInkHex,
                    borderColor: pres.darkBadgeBorder,
                  }}
                >
                  <Icon className="w-4 h-4" />
                </div>
                <h4 className="text-sm font-bold text-[#F3EFE6]">{title}</h4>
              </div>
              <p className="text-xs sm:text-[13px] text-[#B6CBC3] leading-relaxed">
                {body}
              </p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
