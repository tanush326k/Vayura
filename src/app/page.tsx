"use client";
import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { loadConsent, saveConsent, clearConsent } from '@/lib/consent/storage';
import { loadProfile } from '@/lib/household/storage';
import { buildPlanRequestPayload, requestHouseholdPlan } from '@/lib/gemini/planClient';
import type { GeminiPlanResponse } from '@/lib/gemini/schema';

export default function HomePage() {
  // Local consent state (from IndexedDB)
  const [consent, setConsent] = useState<boolean | null>(null);
  // Tracks whether server-side consent session is established in this page session
  const [serverConsent, setServerConsent] = useState(false);
  const [showModal, setShowModal] = useState(false);

  // Planning state
  const [loading, setLoading] = useState(false);
  const [planResult, setPlanResult] = useState<{ plan: GeminiPlanResponse; isFallback: boolean } | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Load local consent on component mount
  useEffect(() => {
    (async () => {
      try {
        const loaded = await loadConsent();
        setConsent(loaded);
        // Do not assume server side consent; will be set after successful registration
      } catch (e) {
        console.error('Failed to load consent:', e);
        setConsent(null);
      }
    })();
  }, []);

  // Execute planning request — requires server consent to already be confirmed
  const executePlanning = useCallback(async () => {
    if (loading) return;
    setLoading(true);
    setErrorMessage(null);
    try {
      const profile = await loadProfile();
      const payload = buildPlanRequestPayload(profile);
      const result = await requestHouseholdPlan(payload);
      if (result.success) {
        setPlanResult({ plan: result.plan, isFallback: result.isFallback });
      } else {
        if (result.errorType === 'CONSENT_REQUIRED') {
          // Server-side consent is no longer valid — reset state
          setServerConsent(false);
          setConsent(null);
        }
        setErrorMessage(result.message);
      }
    } catch {
      setErrorMessage('An unexpected error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [loading]);

  // Ask Gemini button handler – only enabled when server consent is confirmed
  const handleAskGemini = async () => {
    if (serverConsent) {
      await executePlanning();
    } else {
      setShowModal(true);
    }
  };

  // Allow consent – save locally then register server‑side consent (single execution)
  const handleAllow = async () => {
    try {
      // Save locally first
      await saveConsent(true);
      // Register server-side consent
      const res = await fetch('/api/consent/register', {
        method: 'POST',
        credentials: 'include',
      });
      if (res.ok) {
        setConsent(true);
        setServerConsent(true);
      } else {
        // Registration failed – attempt to clear local consent
        try {
          await clearConsent();
        } catch (e) {
          console.error('Failed to clear local consent after registration error:', e);
        }
        setConsent(null);
        setServerConsent(false);
        setErrorMessage('Consent registration failed. Your consent has not been saved.');
        console.error('Consent registration failed with status', res.status);
        return;
      }
    } catch (e) {
      console.error('Error during consent registration:', e);
      try {
        await clearConsent();
      } catch (e2) {
        console.error('Failed to clear local consent after exception:', e2);
      }
      setConsent(null);
      setServerConsent(false);
      setErrorMessage('Consent registration failed due to a network or unexpected error.');
      return;
    } finally {
      setShowModal(false);
    }
    // Consent registration succeeded — immediately request planning
    await executePlanning();
  };

  // Revoke consent – clear locally and request server revocation (single execution)
  const handleRevoke = async () => {
    // Immediately disable server‑side consent in UI
    setServerConsent(false);
    setConsent(null);
    // Clear any active plan results
    setPlanResult(null);
    setErrorMessage(null);
    // Attempt to clear IndexedDB consent (best‑effort)
    try {
      await clearConsent();
    } catch (e) {
      console.error('Failed to clear local consent during revocation:', e);
    }
    // Attempt server‑side revocation
    try {
      const res = await fetch('/api/consent/revoke', {
        method: 'POST',
        credentials: 'include',
      });
      if (!res.ok) {
        console.warn('Server consent revocation failed with status', res.status);
        setErrorMessage('Server revocation failed; your consent may still be active on the server.');
      }
    } catch (e) {
      console.error('Error during consent revocation request:', e);
      setErrorMessage('Server revocation request failed; your consent may still be active on the server.');
    }
  };

  const confidenceBadgeClass = (confidence: string) => {
    if (confidence === 'high') return 'bg-emerald-100 text-emerald-800';
    if (confidence === 'medium') return 'bg-yellow-100 text-yellow-800';
    return 'bg-slate-100 text-slate-600';
  };

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-6 text-center">
      <div className="max-w-xl rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-sm font-semibold text-emerald-700">
          <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
          Milestone 0: Foundation &amp; CPCB Engine Active
        </div>
        <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">VAYURA</h1>
        <div className="mt-3">
          <Link
            href="/dashboard"
            className="inline-block rounded-full bg-indigo-50 px-4 py-1.5 text-sm font-medium text-indigo-700 hover:bg-indigo-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            View Air Quality Dashboard →
          </Link>
        </div>
        <p className="mt-2 text-base text-slate-600">
          Everyday Air Intelligence — Deterministic Indian CPCB AQI Calculations
        </p>

        {/* Error banner */}
        {errorMessage && (
          <div
            role="alert"
            className="mt-4 rounded border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700"
          >
            {errorMessage}
          </div>
        )}

        {/* Ask Gemini entry point */}
        <button
          onClick={handleAskGemini}
          disabled={loading}
          aria-busy={loading}
          className="mt-6 rounded bg-indigo-600 px-4 py-2 font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? 'Generating recommendations…' : 'Ask Gemini'}
        </button>

        {/* Planning results */}
        {planResult && (
          <section aria-label="Household recommendations" className="mt-6 text-left">
            <div className="mb-2 flex items-center gap-2">
              <h2 className="text-base font-semibold text-slate-800">Recommendations</h2>
              {planResult.isFallback && (
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-500">
                  Deterministic fallback
                </span>
              )}
            </div>
            <ul className="space-y-3">
              {planResult.plan.recommendations.map((rec, i) => (
                <li key={i} className="rounded-lg border border-slate-100 bg-slate-50 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-slate-800">{rec.action}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-semibold ${confidenceBadgeClass(rec.confidence)}`}
                    >
                      {rec.confidence}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-slate-600">{rec.description}</p>
                </li>
              ))}
            </ul>
            {planResult.plan.notes && (
              <p className="mt-3 text-xs text-slate-500 italic">{planResult.plan.notes}</p>
            )}
          </section>
        )}

        {/* Privacy & Consent panel */}
        <div className="mt-4 text-sm text-slate-700">
          <p>Consent granted: {consent ? 'Yes' : 'No'}</p>
          {consent && (
            <button
              onClick={handleRevoke}
              className="mt-2 rounded bg-gray-500 px-3 py-1 text-white hover:bg-gray-600"
            >
              Revoke consent
            </button>
          )}
        </div>
      </div>

      {/* Consent modal */}
      {showModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="consent-modal-title"
          className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50"
        >
          <div className="rounded bg-white p-6 shadow-lg max-w-sm w-full">
            <h2 id="consent-modal-title" className="mb-4 text-lg font-semibold">Privacy &amp; Consent</h2>
            <p className="mb-4 text-sm text-slate-700">
              The Gemini service may receive your household context (ventilation schedule, indoor plants, air purifier) to provide personalized air quality insights. Do you allow this data to be sent?
            </p>
            <div className="flex justify-end space-x-2">
              <button
                onClick={handleAllow}
                className="rounded bg-green-600 px-3 py-1 text-white hover:bg-green-700"
              >
                Allow and continue
              </button>
              <button
                onClick={() => setShowModal(false)}
                className="rounded bg-gray-300 px-3 py-1 text-gray-800 hover:bg-gray-400"
              >
                Not now
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
