"use client";

import type { HouseholdProfile } from "@/lib/household/types";
import { Clock, Flame, Home, Sprout, Users, Wind } from "lucide-react";

export type HouseholdSettingsTab = "home" | "filtration" | "routine";

export const VENTILATION_PRESETS: Array<{ label: string; hours: number[] }> = [
  { label: "Early Morning (6–8 AM)", hours: [6, 7, 8] },
  { label: "Afternoon Mixing (1–4 PM)", hours: [13, 14, 15, 16] },
  { label: "Evening (6–8 PM)", hours: [18, 19, 20] },
  { label: "Sealed / No Open Windows", hours: [] },
];

export const QUICK_HOURS = [6, 7, 8, 12, 13, 14, 15, 18, 19, 20, 21];

const SETTINGS_TABS: Array<{
  id: HouseholdSettingsTab;
  label: string;
  icon: typeof Home;
}> = [
  { id: "home", label: "Home & Ventilation", icon: Home },
  { id: "filtration", label: "Purifier, Cooking & Plants", icon: Flame },
  { id: "routine", label: "Members & Routine", icon: Users },
];

const SENSITIVITY_OPTIONS: Array<{ key: keyof HouseholdProfile; label: string }> = [
  { key: "hasChildren", label: "Children at Home" },
  { key: "hasOlderAdults", label: "Older Adults" },
  { key: "respiratorySensitivity", label: "Extra Clean-Air Caution" },
  { key: "hasPets", label: "Indoor Pets" },
];

export interface HouseholdProfileFormProps {
  profile: HouseholdProfile;
  settingsTab: HouseholdSettingsTab;
  onSettingsTabChange: (tab: HouseholdSettingsTab) => void;
  onUpdateProfile: (next: HouseholdProfile) => void;
  onToggleHour: (hour: number) => void;
}

export default function HouseholdProfileForm({
  profile,
  settingsTab,
  onSettingsTabChange,
  onUpdateProfile,
  onToggleHour,
}: HouseholdProfileFormProps) {
  const presetValue = VENTILATION_PRESETS.some(
    (p) => JSON.stringify(p.hours) === JSON.stringify(profile.ventilationSchedule)
  )
    ? JSON.stringify(profile.ventilationSchedule)
    : "custom";

  return (
    <div className="surface-inset rounded-2xl p-4 sm:p-5 space-y-4 animate-fade-up">
      <div
        role="tablist"
        aria-label="Household profile customization sections"
        className="flex flex-wrap gap-1.5 pb-3 border-b border-white/10"
      >
        {SETTINGS_TABS.map(({ id, label, icon: Icon }) => {
          const active = settingsTab === id;
          return (
            <button
              key={id}
              id={`household-tab-${id}`}
              role="tab"
              aria-selected={active}
              aria-controls={`household-panel-${id}`}
              type="button"
              onClick={() => onSettingsTabChange(id)}
              className={`btn-tactile inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold border ${
                active
                  ? "bg-[#F3EFE6] text-[#07120F] border-[#F3EFE6]"
                  : "bg-white/[0.05] text-[#B6CBC3] border-white/10 hover:bg-white/[0.12]"
              }`}
            >
              <Icon aria-hidden="true" className="w-3.5 h-3.5" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {settingsTab === "home" && (
        <div
          id="household-panel-home"
          role="tabpanel"
          aria-labelledby="household-tab-home"
          className="space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="home-type" className="block text-xs font-semibold text-[#B6CBC3] mb-1.5">
                Home Type
              </label>
              <select
                id="home-type"
                value={profile.homeType ?? "apartment"}
                onChange={(e) =>
                  onUpdateProfile({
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
              <label
                htmlFor="window-layout"
                className="block text-xs font-semibold text-[#B6CBC3] mb-1.5"
              >
                Ventilation Layout
              </label>
              <select
                id="window-layout"
                value={profile.windowAccess ?? "cross_ventilation"}
                onChange={(e) =>
                  onUpdateProfile({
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
              <label
                htmlFor="ventilation-preset"
                className="block text-xs font-semibold text-[#B6CBC3] mb-1.5"
              >
                Window Schedule Preset
              </label>
              <select
                id="ventilation-preset"
                value={presetValue}
                onChange={(e) => {
                  if (e.target.value === "custom") return;
                  onUpdateProfile({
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
              <Clock aria-hidden="true" className="w-3.5 h-3.5 text-[#7CE0C3]" />
              <span>Toggle Preferred Ventilation Hours:</span>
            </p>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_HOURS.map((hr) => {
                const active = profile.ventilationSchedule.includes(hr);
                return (
                  <button
                    key={hr}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onToggleHour(hr)}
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
        <div
          id="household-panel-filtration"
          role="tabpanel"
          aria-labelledby="household-tab-filtration"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
        >
          <div>
            <span className="text-xs font-semibold text-[#B6CBC3] flex items-center gap-1.5 mb-1.5">
              <Wind aria-hidden="true" className="w-3.5 h-3.5 text-[#7CE0C3]" />
              <span>HEPA Air Purifier</span>
            </span>
            <button
              type="button"
              aria-pressed={Boolean(profile.hasAirPurifier)}
              onClick={() => {
                const nextHas = !profile.hasAirPurifier;
                onUpdateProfile({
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
            <label
              htmlFor="purifier-count"
              className="block text-xs font-semibold text-[#B6CBC3] mb-1.5"
            >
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
                  onUpdateProfile({
                    ...profile,
                    purifierCount: Math.min(
                      10,
                      Math.max(0, parseInt(e.target.value || "0", 10) || 0)
                    ),
                  })
                }
                className="w-16 rounded-xl border border-white/15 bg-[#0D201B] px-2.5 py-2 text-xs font-mono font-bold text-[#F3EFE6] disabled:opacity-45"
              />
              <select
                aria-label="Purifier usage pattern"
                disabled={!profile.hasAirPurifier}
                value={profile.purifierUsage ?? "none"}
                onChange={(e) =>
                  onUpdateProfile({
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
            <label
              htmlFor="cooking-method"
              className="block text-xs font-semibold text-[#B6CBC3] mb-1.5"
            >
              Cooking Setup
            </label>
            <select
              id="cooking-method"
              value={profile.cookingMethod ?? "lpg_with_chimney"}
              onChange={(e) =>
                onUpdateProfile({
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
              <Sprout aria-hidden="true" className="w-3.5 h-3.5 text-[#7CE0C3]" />
              <span>Indoor Plants ({profile.indoorPlants ?? 0})</span>
            </label>
            <input
              id="indoor-plants-input"
              type="number"
              min={0}
              max={100}
              value={profile.indoorPlants ?? 0}
              onChange={(e) =>
                onUpdateProfile({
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
        <div
          id="household-panel-routine"
          role="tabpanel"
          aria-labelledby="household-tab-routine"
          className="space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="daily-routine"
                className="block text-xs font-semibold text-[#B6CBC3] mb-1.5"
              >
                Daily Occupancy Routine
              </label>
              <select
                id="daily-routine"
                value={profile.routine ?? "mixed"}
                onChange={(e) =>
                  onUpdateProfile({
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
              <label
                htmlFor="outdoor-pref"
                className="block text-xs font-semibold text-[#B6CBC3] mb-1.5"
              >
                Preferred Outdoor Activity Time
              </label>
              <select
                id="outdoor-pref"
                value={profile.outdoorActivityPref ?? "morning"}
                onChange={(e) =>
                  onUpdateProfile({
                    ...profile,
                    outdoorActivityPref:
                      e.target.value as HouseholdProfile["outdoorActivityPref"],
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
              {SENSITIVITY_OPTIONS.map((item) => {
                const checked = Boolean(profile[item.key]);
                return (
                  <button
                    key={item.key}
                    type="button"
                    aria-pressed={checked}
                    onClick={() =>
                      onUpdateProfile({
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
  );
}
