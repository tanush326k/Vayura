"use client";

import type { OutdoorContextInput } from "@/lib/gemini/planClient";
import type { GeminiPlanResponse } from "@/lib/gemini/schema";
import type { HouseholdProfile } from "@/lib/household/types";
import { CheckCircle2, HelpCircle } from "lucide-react";

export interface HouseholdPlanResultState {
  plan: GeminiPlanResponse;
  isFallback: boolean;
  aiConfigured?: boolean;
}

export function priorityLabel(confidence: string): { text: string; style: string } {
  if (confidence === "high") {
    return {
      text: "High Priority",
      style: "bg-[#10B981]/15 text-[#6EE7B7] border-[#10B981]/35",
    };
  }
  if (confidence === "medium") {
    return {
      text: "Recommended",
      style: "bg-[#F59E0B]/15 text-[#FCD34D] border-[#F59E0B]/35",
    };
  }
  return {
    text: "Daily Practice",
    style: "bg-white/10 text-[#B6CBC3] border-white/15",
  };
}

export function buildRationaleText(
  action: string,
  profile: HouseholdProfile,
  outdoorContext?: OutdoorContextInput
): string {
  const parts: string[] = [];
  if (outdoorContext?.estimatedAqi !== null && outdoorContext?.estimatedAqi !== undefined) {
    parts.push(
      `Outdoor conditions in ${outdoorContext.locationName ?? "your area"} show modeled AQI ${outdoorContext.estimatedAqi} (${outdoorContext.aqiCategory ?? "Est."}).`
    );
  }
  parts.push(
    profile.hasAirPurifier
      ? `Tailored around your ${profile.purifierCount || 1} HEPA unit(s) (${(profile.purifierUsage ?? "as needed").replace(/_/g, " ")}) and ${profile.cookingMethod?.replace(/_/g, " ") ?? "cooking"} setup.`
      : `Without a dedicated HEPA purifier, managing ${profile.cookingMethod?.replace(/_/g, " ") ?? "cooking"} fumes and sealing/timing windows gives the largest benefit.`
  );
  if (profile.hasChildren || profile.hasOlderAdults || profile.respiratorySensitivity) {
    parts.push(
      "Extra precautionary margins applied for children, older adults, or air-sensitive members."
    );
  }
  return `${parts.join(" ")} — Action: "${action}"`;
}

export interface HouseholdPlanResultsProps {
  planResult: HouseholdPlanResultState;
  profile: HouseholdProfile;
  outdoorContext?: OutdoorContextInput;
  completedIndices: number[];
  expandedWhy: number | null;
  onToggleActionDone: (idx: number) => void;
  onToggleWhy: (idx: number) => void;
  onAdaptWithGemini: (action: string, description: string) => void;
}

export default function HouseholdPlanResults({
  planResult,
  profile,
  outdoorContext,
  completedIndices,
  expandedWhy,
  onToggleActionDone,
  onToggleWhy,
  onAdaptWithGemini,
}: HouseholdPlanResultsProps) {
  return (
    <div className="space-y-4 animate-fade-up">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-bold text-[#F3EFE6]">
          {planResult.isFallback
            ? "Standard Baseline Guidance"
            : "Personalized Gemini Household Plan"}
        </span>
        <span
          className={`rounded-full px-3 py-0.5 text-[11px] font-semibold border ${
            planResult.isFallback
              ? "bg-white/10 text-[#B6CBC3] border-white/15"
              : "bg-[#10B981]/15 text-[#6EE7B7] border-[#10B981]/35"
          }`}
        >
          {planResult.isFallback
            ? planResult.aiConfigured === false
              ? "Baseline Fallback · Gemini Key Unconfigured"
              : "Baseline Fallback · AI Unavailable"
            : "Generated Live by Gemini AI"}
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {planResult.plan.recommendations.map((rec, idx) => {
          const badge = priorityLabel(rec.confidence);
          const isDone = completedIndices.includes(idx);
          const isWhyOpen = expandedWhy === idx;
          return (
            <div
              key={idx}
              className={`rounded-2xl border p-4.5 flex flex-col justify-between transition-all ${
                isDone
                  ? "border-[#10B981]/45 bg-[#10B981]/10"
                  : "border-white/15 bg-[#081512]/80"
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <span
                    className={`inline-block rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${badge.style}`}
                  >
                    {badge.text}
                  </span>
                  <button
                    type="button"
                    onClick={() => onToggleActionDone(idx)}
                    aria-pressed={isDone}
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-semibold border transition-colors ${
                      isDone
                        ? "bg-[#7CE0C3] text-[#07120F] border-[#7CE0C3]"
                        : "bg-white/[0.06] text-[#B6CBC3] border-white/15 hover:text-white"
                    }`}
                  >
                    <CheckCircle2 aria-hidden="true" className="w-3 h-3" />
                    <span>{isDone ? "Completed" : "Mark done"}</span>
                  </button>
                </div>

                <h4
                  className={`text-sm font-bold leading-snug ${
                    isDone ? "line-through text-[#829D94]" : "text-[#F3EFE6]"
                  }`}
                >
                  {rec.action}
                </h4>
                <p className="mt-1.5 text-xs text-[#B6CBC3] leading-relaxed">{rec.description}</p>
              </div>

              <div className="mt-3.5 pt-2.5 border-t border-white/10 space-y-2">
                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    aria-expanded={isWhyOpen}
                    onClick={() => onToggleWhy(idx)}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#7CE0C3] hover:underline"
                  >
                    <HelpCircle aria-hidden="true" className="w-3 h-3" />
                    <span>{isWhyOpen ? "Hide rationale" : "Why recommended?"}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onAdaptWithGemini(rec.action, rec.description)}
                    className="text-[11px] font-semibold text-[#D6945C] hover:underline"
                  >
                    Adapt with Gemini &rarr;
                  </button>
                </div>

                {isWhyOpen && (
                  <p className="text-[11px] text-[#B6CBC3] bg-[#0D201B] rounded-xl border border-white/10 p-2.5 leading-relaxed">
                    {buildRationaleText(rec.action, profile, outdoorContext)}
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {planResult.plan.notes && (
        <p className="text-xs text-[#829D94] leading-relaxed pt-1">
          {planResult.isFallback
            ? "Showing conservative baseline guidance while personalized AI generation is unavailable."
            : planResult.plan.notes}
        </p>
      )}
    </div>
  );
}
