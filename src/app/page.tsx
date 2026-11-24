"use client";
import { useState, useEffect } from 'react';
import { loadConsent, saveConsent, clearConsent } from '@/lib/consent/storage';

export default function HomePage() {
  const [consent, setConsent] = useState<boolean | null>(null);
  const [showModal, setShowModal] = useState(false);

  // Load consent on client mount
  useEffect(() => {
    (async () => {
      try {
        const loaded = await loadConsent();
        setConsent(loaded);
      } catch (e) {
        console.error('Failed to load consent:', e);
        setConsent(null);
      }
    })();
  }, []);

  const handleAskGemini = async () => {
    if (consent) {
      // Consent already granted – proceed (Gemini call would happen here)
      console.log('Gemini request would be made');
    } else {
      setShowModal(true);
    }
  };

  const handleAllow = async () => {
    try {
      await saveConsent(true);
      setConsent(true);
    } catch (e) {
      console.error('Failed to save consent:', e);
    } finally {
      setShowModal(false);
    }
  };

  const handleRevoke = async () => {
    try {
      await clearConsent();
      setConsent(null);
    } catch (e) {
      console.error('Failed to clear consent:', e);
    }
  };

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-6 text-center">
      <div className="max-w-xl rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-sm font-semibold text-emerald-700">
          <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
          Milestone 0: Foundation & CPCB Engine Active
        </div>
        <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">VAYURA</h1>
        <p className="mt-2 text-base text-slate-600">
          Everyday Air Intelligence — Deterministic Indian CPCB AQI Calculations
        </p>
        {/* Ask Gemini entry point */}
        <button
          onClick={handleAskGemini}
          className="mt-6 rounded bg-indigo-600 px-4 py-2 font-semibold text-white hover:bg-indigo-700"
        >
          Ask Gemini
        </button>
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
        <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50">
          <div className="rounded bg-white p-6 shadow-lg max-w-sm w-full">
            <h2 className="mb-4 text-lg font-semibold">Privacy & Consent</h2>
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
