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
import { useGemini } from "@/components/GeminiProvider";
import HouseholdProfileForm, {
  type HouseholdSettingsTab,
} from "@/components/household/HouseholdProfileForm";
import HouseholdPlanResults, {
  type HouseholdPlanResultState,
} from "@/components/household/HouseholdPlanResults";
import HouseholdConsentModal from "@/components/household/HouseholdConsentModal";
import {
  AlertTriangle,
  Check,
  Loader2,
  MapPin,
  Send,
  Shield,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";

const INITIAL_PROFILE: HouseholdProfile = {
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
};

export default function HouseholdAdvisory({
  outdoorContext,
}: {
  outdoorContext?: OutdoorContextInput;
}) {
  const { openDrawer } = useGemini();

  const [consent, setConsent] = useState<boolean | null>(null);
  const [serverConsent, setServerConsent] = useState(false);
  const [showConsentModal, setShowConsentModal] = useState(false);
  const [consentSubmitting, setConsentSubmitting] = useState(false);

  const [showSettings, setShowSettings] = useState(true);
  const [settingsTab, setSettingsTab] = useState<HouseholdSettingsTab>("home");

  const [profile, setProfile] = useState<HouseholdProfile>(INITIAL_PROFILE);
  const [loading, setLoading] = useState(false);
  const [planResult, setPlanResult] = useState<HouseholdPlanResultState | null>(null);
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
          setServerConsent(true);
          setCompletedIndices([]);
          setExpandedWhy(null);
          setPlanResult({
            plan: result.plan,
            isFallback: result.isFallback,
            aiConfigured: result.aiConfigured,
          });
        } else if (result.errorType === "CONSENT_REQUIRED") {
          setServerConsent(false);
          setConsent(null);
          await clearConsent().catch(() => {});
          setShowConsentModal(true);
        } else {
          setErrorMessage(result.message);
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
    if (serverConsent || consent === true) {
      await executePlanning(profile);
    } else {
      setShowConsentModal(true);
    }
  };

  const handleAllowConsent = async () => {
    if (consentSubmitting) return;
    setConsentSubmitting(true);
    try {
      await saveConsent(true);
      const res = await fetch("/api/consent/register", {
        method: "POST",
        credentials: "include",
      });
      if (!res.ok) {
        await clearConsent().catch(() => { });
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
      await clearConsent().catch(() => { });
      setConsent(null);
      setServerConsent(false);
      setErrorMessage("Network error while updating privacy preferences.");
      setShowConsentModal(false);
    } finally {
      setConsentSubmitting(false);
    }
  };

  const handleRevoke = async () => {
    setServerConsent(false);
    setConsent(null);
    setPlanResult(null);
    setErrorMessage(null);
    await clearConsent().catch(() => { });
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
              <Sparkles aria-hidden="true" className="w-3.5 h-3.5 text-[#7CE0C3]" />
              <span>Household Protection Studio</span>
            </span>
            {consent && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#10B981]/15 border border-[#10B981]/35 px-2.5 py-0.5 text-[10px] font-bold text-[#6EE7B7]">
                <Check aria-hidden="true" className="w-2.5 h-2.5" />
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
            aria-expanded={showSettings}
            onClick={() => setShowSettings((prev) => !prev)}
            className="btn-tactile inline-flex items-center gap-1.5 rounded-xl bg-white/[0.07] hover:bg-white/[0.13] border border-white/15 px-3.5 py-2.5 text-xs font-semibold text-[#F3EFE6]"
          >
            <SlidersHorizontal aria-hidden="true" className="w-3.5 h-3.5 text-[#7CE0C3]" />
            <span>{showSettings ? "Hide Customization" : "Customize Household"}</span>
          </button>

          <button
            type="button"
            onClick={handleGenerateClick}
            disabled={loading}
            className="btn-tactile inline-flex items-center gap-2 rounded-xl bg-[#146E5A] hover:bg-[#19846C] border border-[#7CE0C3]/35 px-4 py-2.5 text-xs font-semibold text-white shadow-sm disabled:opacity-50"
          >
            {loading ? (
              <Loader2 aria-hidden="true" className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Sparkles aria-hidden="true" className="w-3.5 h-3.5 text-[#7CE0C3]" />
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
            <MapPin aria-hidden="true" className="w-3.5 h-3.5 text-[#7CE0C3]" />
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
        <HouseholdProfileForm
          profile={profile}
          settingsTab={settingsTab}
          onSettingsTabChange={setSettingsTab}
          onUpdateProfile={(next) => {
            void updateProfile(next);
          }}
          onToggleHour={toggleHour}
        />
      )}

      {errorMessage && (
        <div
          role="alert"
          className="rounded-2xl bg-[#F43F5E]/10 border border-[#F43F5E]/35 px-4 py-3 flex items-start gap-2.5 text-xs text-[#FDA4AF]"
        >
          <AlertTriangle aria-hidden="true" className="w-4 h-4 shrink-0 mt-0.5 text-[#F43F5E]" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Results View */}
      {planResult ? (
        <HouseholdPlanResults
          planResult={planResult}
          profile={profile}
          outdoorContext={outdoorContext}
          completedIndices={completedIndices}
          expandedWhy={expandedWhy}
          onToggleActionDone={toggleActionDone}
          onToggleWhy={(idx) => setExpandedWhy((cur) => (cur === idx ? null : idx))}
          onAdaptWithGemini={(action, description) =>
            openDrawer({
              initialPrompt: `Explain this household recommendation in practical detail and offer alternatives if needed: "${action}" — ${description}`,
            })
          }
        />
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
          aria-label="Ask Gemini a household follow-up question"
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
          <Send aria-hidden="true" className="w-3.5 h-3.5" />
          <span>Ask Follow-Up</span>
        </button>
      </form>

      {planResult && consent && (
        <div className="pt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[#829D94]">
          <span className="flex items-center gap-1.5">
            <Shield aria-hidden="true" className="w-3.5 h-3.5 text-[#7CE0C3]" />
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
      <HouseholdConsentModal
        open={showConsentModal}
        submitting={consentSubmitting}
        onAllow={() => {
          void handleAllowConsent();
        }}
        onClose={() => setShowConsentModal(false)}
      />
    </section>
  );
}
