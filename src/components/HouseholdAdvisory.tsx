"use client";

import { useCallback, useEffect, useState } from "react";
import { loadConsent, saveConsent, clearConsent } from "@/lib/consent/storage";
import { loadProfile, saveProfile } from "@/lib/household/storage";
import type { HouseholdProfile } from "@/lib/household/types";
import {
  buildPlanRequestPayload,
  requestHouseholdPlan,
  type OutdoorContextInput,
} from "@/lib/gemini/planClient";
import type { GeminiPlanResponse } from "@/lib/gemini/schema";
import { useGemini } from "@/components/GeminiProvider";
import {
  Sparkles,
  Shield,
  SlidersHorizontal,
  Check,
  AlertTriangle,
  Loader2,
  Wind,
  Sprout,
  Clock,
  Send,
  HelpCircle,
  CheckCircle2,
  MapPin,
  Home,
  Flame,
  Users,
} from "lucide-react";

const VENTILATION_PRESETS: Array<{ label: string; hours: number[] }> = [
  { label: "Early Morning (6–8 AM)", hours: [6, 7, 8] },
  { label: "Afternoon Mixing (1–4 PM)", hours: [13, 14, 15, 16] },
  { label: "Evening (6–8 PM)", hours: [18, 19, 20] },
  { label: "Sealed / No Open Windows", hours: [] },
];

const QUICK_HOURS = [6, 7, 8, 12, 13, 14, 15, 18, 19, 20, 21];

function priorityLabel(confidence: string): { text: string; style: string } {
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

export default function HouseholdAdvisory({
  outdoorContext,
}: {
  outdoorContext?: OutdoorContextInput;
}) {
  const { openDrawer } = useGemini();

  const [consent, setConsent] = useState<boolean | null>(null);
  const [serverConsent, setServerConsent] = useState(false);
  const [showConsentModal, setShowConsentModal] = useState(false);

  const [showSettings, setShowSettings] = useState(true);
  const [settingsTab, setSettingsTab] = useState<"home" | "filtration" | "routine">("home");

  const [profile, setProfile] = useState<HouseholdProfile>({
    ventilationSchedule: [13, 14, 15],
    indoorPlants: 2,
    hasAirPurifier: false,
    homeType: "apartment",
    purifierCount: 0,
    purifierUsage: "none",
    windowAccess: "cross_ventilation",
    cookingMethod: "lpg_with_chimney",
    routine: "mixed",
    outdoorActivityPref: "morning",
    hasChildren: false,
    hasOlderAdults: false,
    respiratorySensitivity: false,
    hasPets: false,
  });

  const [loading, setLoading] = useState(false);
  const [planResult, setPlanResult] = useState<{
    plan: GeminiPlanResponse;
    isFallback: boolean;
    aiConfigured?: boolean;
  } | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [completedIndices, setCompletedIndices] = useState<number[]>([]);
  const [expandedWhy, setExpandedWhy] = useState<number | null>(null);
  const [followUpInput, setFollowUpInput] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const [loadedConsent, loadedProfile] = await Promise.all([
          loadConsent(),
          loadProfile(),
        ]);
        setConsent(loadedConsent);
        if (loadedProfile) {
          setProfile((prev) => ({ ...prev, ...loadedProfile }));
        }
      } catch {
        setConsent(null);
      }
    })();
  }, []);

  const updateProfile = async (next: HouseholdProfile) => {
    setProfile(next);
    try {
      await saveProfile(next);
    } catch {
      // Non-fatal
    }
  };

  const toggleHour = (h: number) => {
    const exists = profile.ventilationSchedule.includes(h);
    const nextHours = exists
      ? profile.ventilationSchedule.filter((x) => x !== h)
      : [...profile.ventilationSchedule, h].sort((a, b) => a - b);
    void updateProfile({ ...profile, ventilationSchedule: nextHours });
  };

  const executePlanning = useCallback(
    async (activeProfile?: HouseholdProfile) => {
      if (loading) return;
      setLoading(true);
      setErrorMessage(null);
      try {
        const stored = activeProfile ?? profile;
        const payload = buildPlanRequestPayload(stored, outdoorContext);
        const result = await requestHouseholdPlan(payload);
        if (result.success) {
          setCompletedIndices([]);
          setExpandedWhy(null);
          setPlanResult({
            plan: result.plan,
            isFallback: result.isFallback,
            aiConfigured: result.aiConfigured,
          });
        } else {
          if (result.errorType === "CONSENT_REQUIRED") {
            setServerConsent(false);
            setConsent(null);
            setShowConsentModal(true);
          } else {
            setErrorMessage(result.message);
          }
        }
      } catch {
        setErrorMessage("Unable to generate household guidance right now. Please try again.");
      } finally {
        setLoading(false);
      }
    },
    [loading, outdoorContext, profile]
  );

  const handleGenerateClick = async () => {
    if (serverConsent) {
      await executePlanning(profile);
    } else {
      setShowConsentModal(true);
    }
  };

  const handleAllowConsent = async () => {
    try {
      await saveConsent(true);
      const res = await fetch("/api/consent/register", {
        method: "POST",
        credentials: "include",
      });
      if (!res.ok) {
        await clearConsent().catch(() => {});
        setConsent(null);
        setServerConsent(false);
        setErrorMessage("Could not verify privacy session. Please refresh and try again.");
        setShowConsentModal(false);
        return;
      }
      setConsent(true);
      setServerConsent(true);
      setShowConsentModal(false);
      await executePlanning(profile);
    } catch {
      await clearConsent().catch(() => {});
      setConsent(null);
      setServerConsent(false);
      setErrorMessage("Network error while updating privacy preferences.");
      setShowConsentModal(false);
    }
  };

  const handleRevoke = async () => {
    setServerConsent(false);
    setConsent(null);
    setPlanResult(null);
    setErrorMessage(null);
    await clearConsent().catch(() => {});
    try {
      await fetch("/api/consent/revoke", {
        method: "POST",
        credentials: "include",
      });
    } catch {
      // Cleared locally
    }
  };

  const toggleActionDone = (idx: number) => {
    setCompletedIndices((prev) =>
      prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx]
    );
  };

  const handleFollowUpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!followUpInput.trim()) return;
    const question = followUpInput.trim();
    setFollowUpInput("");
    openDrawer({
      initialPrompt: question,
    });
  };

  const buildRationaleText = (action: string) => {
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
      parts.push("Extra precautionary margins applied for children, older adults, or air-sensitive members.");
    }
    return `${parts.join(" ")} — Action: "${action}"`;
  };

  return (
    <section
      aria-label="Household indoor air advisory"
      className="surface-card rounded-3xl p-6 sm:p-8 space-y-5"
    >
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-white/10">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-bold uppercase tracking-widest text-[#829D94] flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#7CE0C3]" />
              <span>Household Protection Studio</span>
            </span>
            {consent && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#10B981]/15 border border-[#10B981]/35 px-2.5 py-0.5 text-[10px] font-bold text-[#6EE7B7]">
                <Check className="w-2.5 h-2.5" />
                Privacy Consent Active
              </span>
            )}
          </div>
          <h3 className="font-editorial text-2xl sm:text-3xl text-[#F3EFE6] mt-1 leading-tight">
            Tailored Indoor Protection Plan
          </h3>
          <p className="text-xs text-[#B6CBC3] mt-1">
            Customize your home type, filtration, cooking, and routine for Gemini-powered planning.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowSettings((prev) => !prev)}
            className="btn-tactile inline-flex items-center gap-1.5 rounded-xl bg-white/[0.07] hover:bg-white/[0.13] border border-white/15 px-3.5 py-2.5 text-xs font-semibold text-[#F3EFE6]"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#7CE0C3]" />
            <span>{showSettings ? "Hide Customization" : "Customize Household"}</span>
          </button>

          <button
            type="button"
            onClick={handleGenerateClick}
            disabled={loading}
            className="btn-tactile inline-flex items-center gap-2 rounded-xl bg-[#146E5A] hover:bg-[#19846C] border border-[#7CE0C3]/35 px-4 py-2.5 text-xs font-semibold text-white shadow-sm disabled:opacity-50"
          >
            {loading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Sparkles className="w-3.5 h-3.5 text-[#7CE0C3]" />
            )}
            <span>
              {loading
                ? "Generating Gemini Plan…"
                : planResult
                  ? "Regenerate Plan"
                  : "Generate Gemini Plan"}
            </span>
          </button>
        </div>
      </div>

      {/* Live Outdoor Context Summary Strip */}
      {outdoorContext?.locationName && (
        <div className="surface-inset rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 text-[#F3EFE6]">
            <MapPin className="w-3.5 h-3.5 text-[#7CE0C3]" />
            <span>
              Linked Outdoor Context:{" "}
              <strong className="font-semibold text-white">{outdoorContext.locationName}</strong>
              {outdoorContext.estimatedAqi !== null &&
              outdoorContext.estimatedAqi !== undefined
                ? ` · Model AQI ${outdoorContext.estimatedAqi} (${outdoorContext.aqiCategory ?? ""})`
                : ""}
              {outdoorContext.temperatureC !== null &&
              outdoorContext.temperatureC !== undefined
                ? ` · ${outdoorContext.temperatureC.toFixed(1)}°C`
                : ""}
              {outdoorContext.humidityPct !== null &&
              outdoorContext.humidityPct !== undefined
                ? ` · ${Math.round(outdoorContext.humidityPct)}% RH`
                : ""}
            </span>
          </div>
          <span className="text-[11px] font-mono text-[#7CE0C3]">
            {profile.homeType?.replace(/_/g, " ")} ·{" "}
            {profile.hasAirPurifier ? `${profile.purifierCount || 1} HEPA` : "No HEPA"}
          </span>
        </div>
      )}

      {/* Multi-Tab Customization Studio */}
      {showSettings && (
        <div className="surface-inset rounded-2xl p-4 sm:p-5 space-y-4 animate-fade-up">
          <div
            role="tablist"
            aria-label="Household profile customization sections"
            className="flex flex-wrap gap-1.5 pb-3 border-b border-white/10"
          >
            {[
              { id: "home", label: "Home & Ventilation", icon: Home },
              { id: "filtration", label: "Purifier, Cooking & Plants", icon: Flame },
              { id: "routine", label: "Members & Routine", icon: Users },
            ].map(({ id, label, icon: Icon }) => {
              const active = settingsTab === id;
              return (
                <button
                  key={id}
                  role="tab"
                  aria-selected={active}
                  type="button"
                  onClick={() => setSettingsTab(id as typeof settingsTab)}
                  className={`btn-tactile inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold border ${
                    active
                      ? "bg-[#F3EFE6] text-[#07120F] border-[#F3EFE6]"
                      : "bg-white/[0.05] text-[#B6CBC3] border-white/10 hover:bg-white/[0.12]"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>

          {settingsTab === "home" && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="home-type" className="block text-xs font-semibold text-[#B6CBC3] mb-1.5">
                    Home Type
                  </label>
                  <select
                    id="home-type"
                    value={profile.homeType ?? "apartment"}
                    onChange={(e) =>
                      void updateProfile({
                        ...profile,
                        homeType: e.target.value as HouseholdProfile["homeType"],
                      })
                    }
                    className="w-full rounded-xl border border-white/15 bg-[#0D201B] px-3 py-2 text-xs font-semibold text-[#F3EFE6] focus:outline-none focus:border-[#7CE0C3]"
                  >
                    <option value="apartment">Apartment / Flat</option>
                    <option value="independent_house">Independent House</option>
                    <option value="high_rise">High-Rise Floor</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="window-layout" className="block text-xs font-semibold text-[#B6CBC3] mb-1.5">
                    Ventilation Layout
                  </label>
                  <select
                    id="window-layout"
                    value={profile.windowAccess ?? "cross_ventilation"}
                    onChange={(e) =>
                      void updateProfile({
                        ...profile,
                        windowAccess: e.target.value as HouseholdProfile["windowAccess"],
                      })
                    }
                    className="w-full rounded-xl border border-white/15 bg-[#0D201B] px-3 py-2 text-xs font-semibold text-[#F3EFE6] focus:outline-none focus:border-[#7CE0C3]"
                  >
                    <option value="cross_ventilation">Cross-Ventilation Windows</option>
                    <option value="single_side">Single-Side Windows</option>
                    <option value="sealed_ac">Mostly Sealed / AC</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="ventilation-preset" className="block text-xs font-semibold text-[#B6CBC3] mb-1.5">
                    Window Schedule Preset
                  </label>
                  <select
                    id="ventilation-preset"
                    value={
                      VENTILATION_PRESETS.some(
                        (p) => JSON.stringify(p.hours) === JSON.stringify(profile.ventilationSchedule)
                      )
                        ? JSON.stringify(profile.ventilationSchedule)
                        : "custom"
                    }
                    onChange={(e) => {
                      if (e.target.value === "custom") return;
                      void updateProfile({
                        ...profile,
                        ventilationSchedule: JSON.parse(e.target.value) as number[],
                      });
                    }}
                    className="w-full rounded-xl border border-white/15 bg-[#0D201B] px-3 py-2 text-xs font-semibold text-[#F3EFE6] focus:outline-none focus:border-[#7CE0C3]"
                  >
                    {VENTILATION_PRESETS.map((p) => (
                      <option key={p.label} value={JSON.stringify(p.hours)}>
                        {p.label}
                      </option>
                    ))}
                    <option value="custom">Custom Selected Hours</option>
                  </select>
                </div>
              </div>

              <div>
                <p className="text-[11px] font-semibold text-[#829D94] mb-2 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[#7CE0C3]" />
                  <span>Toggle Preferred Ventilation Hours:</span>
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_HOURS.map((hr) => {
                    const active = profile.ventilationSchedule.includes(hr);
                    return (
                      <button
                        key={hr}
                        type="button"
                        onClick={() => toggleHour(hr)}
                        className={`rounded-lg px-2.5 py-1 text-[11px] font-mono font-semibold border transition-colors ${
                          active
                            ? "bg-[#7CE0C3] text-[#07120F] border-[#7CE0C3]"
                            : "bg-white/[0.05] text-[#B6CBC3] border-white/15 hover:bg-white/[0.12]"
                        }`}
                      >
                        {String(hr).padStart(2, "0")}:00
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {settingsTab === "filtration" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="text-xs font-semibold text-[#B6CBC3] flex items-center gap-1.5 mb-1.5">
                  <Wind className="w-3.5 h-3.5 text-[#7CE0C3]" />
                  <span>HEPA Air Purifier</span>
                </label>
                <button
                  type="button"
                  onClick={() => {
                    const nextHas = !profile.hasAirPurifier;
                    void updateProfile({
                      ...profile,
                      hasAirPurifier: nextHas,
                      purifierCount: nextHas ? Math.max(1, profile.purifierCount ?? 1) : 0,
                      purifierUsage: nextHas
                        ? profile.purifierUsage === "none"
                          ? "peak_hours"
                          : profile.purifierUsage ?? "peak_hours"
                        : "none",
                    });
                  }}
                  className={`btn-tactile w-full rounded-xl px-3 py-2 text-xs font-semibold border ${
                    profile.hasAirPurifier
                      ? "bg-[#10B981]/15 border-[#6EE7B7]/40 text-[#6EE7B7]"
                      : "bg-[#0D201B] border-white/15 text-[#B6CBC3]"
                  }`}
                >
                  {profile.hasAirPurifier ? "Yes · Purifier Available" : "No Purifier"}
                </button>
              </div>

              <div>
                <label htmlFor="purifier-count" className="block text-xs font-semibold text-[#B6CBC3] mb-1.5">
                  Units &amp; Usage Mode
                </label>
                <div className="flex gap-2">
                  <input
                    id="purifier-count"
                    type="number"
                    min={0}
                    max={10}
                    disabled={!profile.hasAirPurifier}
                    value={profile.hasAirPurifier ? profile.purifierCount ?? 1 : 0}
                    onChange={(e) =>
                      void updateProfile({
                        ...profile,
                        purifierCount: Math.min(10, Math.max(0, parseInt(e.target.value || "0", 10) || 0)),
                      })
                    }
                    className="w-16 rounded-xl border border-white/15 bg-[#0D201B] px-2.5 py-2 text-xs font-mono font-bold text-[#F3EFE6] disabled:opacity-45"
                  />
                  <select
                    aria-label="Purifier usage pattern"
                    disabled={!profile.hasAirPurifier}
                    value={profile.purifierUsage ?? "none"}
                    onChange={(e) =>
                      void updateProfile({
                        ...profile,
                        purifierUsage: e.target.value as HouseholdProfile["purifierUsage"],
                      })
                    }
                    className="flex-1 rounded-xl border border-white/15 bg-[#0D201B] px-2.5 py-2 text-xs font-semibold text-[#F3EFE6] disabled:opacity-45"
                  >
                    <option value="continuous">Continuous</option>
                    <option value="night_only">Overnight Sleep</option>
                    <option value="peak_hours">Peak Hours</option>
                    <option value="none">Off</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="cooking-method" className="block text-xs font-semibold text-[#B6CBC3] mb-1.5">
                  Cooking Setup
                </label>
                <select
                  id="cooking-method"
                  value={profile.cookingMethod ?? "lpg_with_chimney"}
                  onChange={(e) =>
                    void updateProfile({
                      ...profile,
                      cookingMethod: e.target.value as HouseholdProfile["cookingMethod"],
                    })
                  }
                  className="w-full rounded-xl border border-white/15 bg-[#0D201B] px-3 py-2 text-xs font-semibold text-[#F3EFE6]"
                >
                  <option value="lpg_with_chimney">LPG + Exhaust Chimney</option>
                  <option value="lpg_no_chimney">LPG (No Chimney)</option>
                  <option value="electric_induction">Electric / Induction</option>
                  <option value="solid_fuel">Biomass / Solid Fuel</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="indoor-plants-input"
                  className="text-xs font-semibold text-[#B6CBC3] flex items-center gap-1.5 mb-1.5"
                >
                  <Sprout className="w-3.5 h-3.5 text-[#7CE0C3]" />
                  <span>Indoor Plants ({profile.indoorPlants ?? 0})</span>
                </label>
                <input
                  id="indoor-plants-input"
                  type="number"
                  min={0}
                  max={100}
                  value={profile.indoorPlants ?? 0}
                  onChange={(e) =>
                    void updateProfile({
                      ...profile,
                      indoorPlants: Math.max(0, parseInt(e.target.value || "0", 10) || 0),
                    })
                  }
                  className="w-full rounded-xl border border-white/15 bg-[#0D201B] px-3 py-2 text-xs font-mono font-bold text-[#F3EFE6]"
                />
              </div>
            </div>
          )}

          {settingsTab === "routine" && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="daily-routine" className="block text-xs font-semibold text-[#B6CBC3] mb-1.5">
                    Daily Occupancy Routine
                  </label>
                  <select
                    id="daily-routine"
                    value={profile.routine ?? "mixed"}
                    onChange={(e) =>
                      void updateProfile({
                        ...profile,
                        routine: e.target.value as HouseholdProfile["routine"],
                      })
                    }
                    className="w-full rounded-xl border border-white/15 bg-[#0D201B] px-3 py-2 text-xs font-semibold text-[#F3EFE6]"
                  >
                    <option value="work_from_home">Mostly Indoors / Work From Home</option>
                    <option value="daytime_commute">Daytime Commute &amp; Travel</option>
                    <option value="mixed">Mixed Household Schedule</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="outdoor-pref" className="block text-xs font-semibold text-[#B6CBC3] mb-1.5">
                    Preferred Outdoor Activity Time
                  </label>
                  <select
                    id="outdoor-pref"
                    value={profile.outdoorActivityPref ?? "morning"}
                    onChange={(e) =>
                      void updateProfile({
                        ...profile,
                        outdoorActivityPref: e.target.value as HouseholdProfile["outdoorActivityPref"],
                      })
                    }
                    className="w-full rounded-xl border border-white/15 bg-[#0D201B] px-3 py-2 text-xs font-semibold text-[#F3EFE6]"
                  >
                    <option value="morning">Early Morning</option>
                    <option value="evening">Evening</option>
                    <option value="indoor_focus">Indoor Exercise Preferred</option>
                  </select>
                </div>
              </div>

              <div>
                <p className="text-[11px] font-semibold text-[#829D94] mb-2">
                  Non-Diagnostic Sensitivity &amp; Household Composition Preferences:
                </p>
                <div className="flex flex-wrap gap-2">
                  {[
                    { key: "hasChildren", label: "Children at Home" },
                    { key: "hasOlderAdults", label: "Older Adults" },
                    { key: "respiratorySensitivity", label: "Extra Clean-Air Caution" },
                    { key: "hasPets", label: "Indoor Pets" },
                  ].map((item) => {
                    const checked = Boolean(profile[item.key as keyof HouseholdProfile]);
                    return (
                      <button
                        key={item.key}
                        type="button"
                        aria-pressed={checked}
                        onClick={() =>
                          void updateProfile({
                            ...profile,
                            [item.key]: !checked,
                          })
                        }
                        className={`btn-tactile rounded-full px-3.5 py-1.5 text-xs font-semibold border ${
                          checked
                            ? "bg-[#7CE0C3] text-[#07120F] border-[#7CE0C3]"
                            : "bg-white/[0.05] text-[#B6CBC3] border-white/15 hover:bg-white/[0.12]"
                        }`}
                      >
                        {checked ? "✓ " : ""}
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="rounded-2xl bg-[#F43F5E]/10 border border-[#F43F5E]/35 px-4 py-3 flex items-start gap-2.5 text-xs text-[#FDA4AF]"
        >
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#F43F5E]" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Results View */}
      {planResult ? (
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
                        onClick={() => toggleActionDone(idx)}
                        aria-pressed={isDone}
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-semibold border transition-colors ${
                          isDone
                            ? "bg-[#7CE0C3] text-[#07120F] border-[#7CE0C3]"
                            : "bg-white/[0.06] text-[#B6CBC3] border-white/15 hover:text-white"
                        }`}
                      >
                        <CheckCircle2 className="w-3 h-3" />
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
                    <p className="mt-1.5 text-xs text-[#B6CBC3] leading-relaxed">
                      {rec.description}
                    </p>
                  </div>

                  <div className="mt-3.5 pt-2.5 border-t border-white/10 space-y-2">
                    <div className="flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() => setExpandedWhy(isWhyOpen ? null : idx)}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#7CE0C3] hover:underline"
                      >
                        <HelpCircle className="w-3 h-3" />
                        <span>{isWhyOpen ? "Hide rationale" : "Why recommended?"}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          openDrawer({
                            initialPrompt: `Explain this household recommendation in practical detail and offer alternatives if needed: "${rec.action}" — ${rec.description}`,
                          })
                        }
                        className="text-[11px] font-semibold text-[#D6945C] hover:underline"
                      >
                        Adapt with Gemini &rarr;
                      </button>
                    </div>

                    {isWhyOpen && (
                      <p className="text-[11px] text-[#B6CBC3] bg-[#0D201B] rounded-xl border border-white/10 p-2.5 leading-relaxed">
                        {buildRationaleText(rec.action)}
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
      ) : (
        <div className="surface-inset rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs text-[#B6CBC3]">
            Configure your home settings above, then click{" "}
            <strong className="text-[#F3EFE6]">Generate Gemini Plan</strong> to build a tailored
            household action plan synced to live conditions.
          </div>
          {consent && (
            <button
              type="button"
              onClick={handleRevoke}
              className="text-xs font-medium text-[#829D94] hover:text-white underline self-start sm:self-auto shrink-0"
            >
              Revoke consent
            </button>
          )}
        </div>
      )}

      {/* Ask Gemini Household Follow-Up */}
      <form
        onSubmit={handleFollowUpSubmit}
        className="pt-3 border-t border-white/10 flex flex-col sm:flex-row gap-2.5"
      >
        <input
          type="text"
          value={followUpInput}
          onChange={(e) => setFollowUpInput(e.target.value)}
          placeholder="Ask Gemini a follow-up (e.g., cooking fumes, bedroom HEPA sizing, morning jog timing)…"
          className="flex-1 rounded-xl border border-white/15 bg-[#07120F] px-3.5 py-2.5 text-xs sm:text-sm text-[#F3EFE6] placeholder:text-[#6B877E] focus:outline-none focus:border-[#7CE0C3]"
        />
        <button
          type="submit"
          disabled={!followUpInput.trim()}
          className="btn-tactile rounded-xl bg-[#F3EFE6] hover:bg-white px-4 py-2.5 text-xs font-semibold text-[#07120F] disabled:opacity-45 inline-flex items-center justify-center gap-1.5"
        >
          <Send className="w-3.5 h-3.5" />
          <span>Ask Follow-Up</span>
        </button>
      </form>

      {planResult && consent && (
        <div className="pt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[#829D94]">
          <span className="flex items-center gap-1.5">
            <Shield className="w-3.5 h-3.5 text-[#7CE0C3]" />
            <span>Household preferences remain in your browser and are never stored on servers.</span>
          </span>
          <button
            type="button"
            onClick={handleRevoke}
            className="text-xs font-semibold text-[#B6CBC3] hover:text-white underline"
          >
            Revoke consent
          </button>
        </div>
      )}

      {/* Privacy Consent Modal */}
      {showConsentModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="household-consent-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div
            className="absolute inset-0 bg-black/65 backdrop-blur-sm"
            onClick={() => setShowConsentModal(false)}
          />
          <div className="relative surface-matte-dark rounded-3xl p-6 sm:p-7 max-w-md w-full shadow-2xl animate-fade-up">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-2xl bg-[#146E5A]/35 border border-[#7CE0C3]/35 flex items-center justify-center shrink-0">
                <Shield className="w-5 h-5 text-[#7CE0C3]" />
              </div>
              <div>
                <h2 id="household-consent-title" className="text-base font-bold text-[#F3EFE6]">
                  Household Context Consent
                </h2>
                <p className="text-xs text-[#829D94]">Ephemeral Gemini Planning</p>
              </div>
            </div>
            <p className="text-sm text-[#B6CBC3] leading-relaxed mb-6">
              To personalize your plan, Vayura sends only non-identifying setup preferences
              (home layout, purifier status, cooking type, ventilation hours, and modeled outdoor
              conditions) to Gemini. Nothing is saved on our servers.
            </p>
            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={handleAllowConsent}
                className="btn-tactile flex-1 rounded-xl bg-[#146E5A] hover:bg-[#19846C] border border-[#7CE0C3]/35 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white"
              >
                Allow &amp; Generate
              </button>
              <button
                type="button"
                onClick={() => setShowConsentModal(false)}
                className="btn-tactile flex-1 rounded-xl bg-white/10 hover:bg-white/20 px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#F3EFE6]"
              >
                Not Now
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
