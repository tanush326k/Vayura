"use client";
import { useState, useEffect } from 'react';
import { loadConsent, saveConsent, clearConsent } from '@/lib/consent/storage';

export default function HomePage() {
  // Local consent state (from IndexedDB)
  const [consent, setConsent] = useState<boolean | null>(null);
  // Tracks whether server-side consent session is established in this page session
  const [serverConsent, setServerConsent] = useState(false);
  const [showModal, setShowModal] = useState(false);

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

  // Ask Gemini button handler – only enabled when server consent is confirmed
  const handleAskGemini = async () => {
    if (serverConsent) {
      console.log('Gemini request would be made');
    } else {
      setShowModal(true);
    }
  };

  // Allow consent – save locally then register server‑side consent
  const handleAllow = async () => {
    try {
      // Save locally first
      await saveConsent(true);
      // Register server side consent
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
        alert('Consent registration failed. Your consent has not been saved.');
        console.error('Consent registration failed with status', res.status);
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
      alert('Consent registration failed due to a network or unexpected error.');
    } finally {
      setShowModal(false);
    }
  
    try {
      // Save locally first
      await saveConsent(true);
      // Register server side consent
      const res = await fetch('/api/consent/register', {
        method: 'POST',
        credentials: 'include',
      });
      if (res.ok) {
        setConsent(true);
        setServerConsent(true);
      } else {
        // Registration failed – rollback local consent
        await clearConsent();
        setConsent(null);
        setServerConsent(false);
        console.error('Consent registration failed with status', res.status);
      }
    } catch (e) {
      console.error('Error during consent registration:', e);
      try {
        await clearConsent();
      } catch {}
      setConsent(null);
      setServerConsent(false);
    } finally {
      setShowModal(false);
    }
  };

  // Revoke consent – clear locally and request server revocation
  const handleRevoke = async () => {
    // Immediately disable server‑side consent UI
    setServerConsent(false);
    // Clear local consent UI state
    setConsent(null);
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
        alert('Server revocation failed; your consent may still be active on the server.');
      }
    } catch (e) {
      console.error('Error during consent revocation request:', e);
      alert('Server revocation request failed; your consent may still be active on the server.');
    }
  
    try {
      await clearConsent();
      setConsent(null);
      setServerConsent(false);
      const res = await fetch('/api/consent/revoke', {
        method: 'POST',
        credentials: 'include',
      });
      if (!res.ok) {
        console.warn('Server consent revocation failed with status', res.status);
        alert('Failed to revoke consent on server. Please try again.');
      }
    } catch (e) {
      console.error('Error during consent revocation:', e);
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
