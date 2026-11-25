"use client";
import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { Wind, Leaf, Shield, Zap, ChevronRight, AlertTriangle, Check, X } from 'lucide-react';
import { loadConsent, saveConsent, clearConsent } from '@/lib/consent/storage';
import { loadProfile } from '@/lib/household/storage';
import { buildPlanRequestPayload, requestHouseholdPlan } from '@/lib/gemini/planClient';
import type { GeminiPlanResponse } from '@/lib/gemini/schema';

export default function HomePage() {
  const [consent, setConsent] = useState<boolean | null>(null);
  const [serverConsent, setServerConsent] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [planResult, setPlanResult] = useState<{ plan: GeminiPlanResponse; isFallback: boolean } | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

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

  const handleAskGemini = async () => {
    if (serverConsent) {
      await executePlanning();
    } else {
      setShowModal(true);
    }
  };

  const handleAllow = async () => {
    try {
      await saveConsent(true);
      const res = await fetch('/api/consent/register', { method: 'POST', credentials: 'include' });
      if (res.ok) {
        setConsent(true);
        setServerConsent(true);
      } else {
        try { await clearConsent(); } catch {}
        setConsent(null);
        setServerConsent(false);
        setErrorMessage('Consent registration failed. Please try again.');
        return;
      }
    } catch {
      try { await clearConsent(); } catch {}
      setConsent(null);
      setServerConsent(false);
      setErrorMessage('Consent registration failed due to a network error.');
      return;
    } finally {
      setShowModal(false);
    }
    await executePlanning();
  };

  const handleRevoke = async () => {
    setServerConsent(false);
    setConsent(null);
    setPlanResult(null);
    setErrorMessage(null);
    try { await clearConsent(); } catch {}
    try {
      const res = await fetch('/api/consent/revoke', { method: 'POST', credentials: 'include' });
      if (!res.ok) setErrorMessage('Server revocation failed; consent may still be active on the server.');
    } catch {
      setErrorMessage('Server revocation request failed.');
    }
  };

  const confidenceBadgeClass = (confidence: string) => {
    if (confidence === 'high') return 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30';
    if (confidence === 'medium') return 'bg-amber-500/20 text-amber-300 border border-amber-500/30';
    return 'bg-slate-500/20 text-slate-300 border border-slate-500/30';
  };

  return (
    <main className="min-h-screen bg-[#060d1f] text-white overflow-x-hidden">
      {/* Atmospheric gradient background */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute inset-0 bg-gradient-to-br from-[#060d1f] via-[#0d1a3a] to-[#060d1f]" />
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-indigo-600/10 rounded-full blur-3xl" />
        <div className="absolute top-1/3 right-1/4 w-80 h-80 bg-cyan-500/8 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 left-1/3 w-72 h-72 bg-violet-600/8 rounded-full blur-3xl" />
        <div
          className="absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage: 'radial-gradient(circle, rgba(255,255,255,0.8) 1px, transparent 1px)',
            backgroundSize: '32px 32px',
          }}
        />
      </div>

      <div className="relative z-10 flex flex-col min-h-screen">
        {/* Nav */}
        <nav className="flex items-center justify-between px-6 py-5 max-w-6xl mx-auto w-full">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-cyan-400 flex items-center justify-center shadow-lg shadow-indigo-500/30">
              <Wind className="w-4 h-4 text-white" strokeWidth={2.5} />
            </div>
            <span className="text-lg font-bold tracking-tight">VAYURA</span>
          </div>
          <div className="flex items-center gap-3">
            {consent && (
              <span className="flex items-center gap-1.5 text-xs text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 rounded-full px-3 py-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Data consent active
              </span>
            )}
            <Link
              href="/dashboard"
              className="flex items-center gap-1.5 rounded-full bg-white/10 hover:bg-white/15 border border-white/10 px-4 py-1.5 text-sm font-medium text-white/90 transition-all duration-200"
            >
              Dashboard
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </nav>

        {/* Hero */}
        <section className="flex-1 flex flex-col items-center justify-center px-6 py-16 text-center max-w-4xl mx-auto w-full">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 rounded-full bg-indigo-500/15 border border-indigo-500/25 px-4 py-1.5 text-sm font-medium text-indigo-300 mb-8 animate-fade-slide-up">
            <Leaf className="w-3.5 h-3.5" />
            Everyday Air Intelligence · CPCB NAQI Engine
          </div>

          {/* Title */}
          <h1 className="text-6xl sm:text-7xl font-black tracking-tight mb-4 animate-fade-slide-up" style={{ animationDelay: '0.05s' }}>
            <span className="bg-gradient-to-r from-white via-indigo-200 to-cyan-300 bg-clip-text text-transparent">
              Breathe with
            </span>
            <br />
            <span className="bg-gradient-to-r from-cyan-300 via-indigo-300 to-violet-300 bg-clip-text text-transparent">
              clarity.
            </span>
          </h1>

          <p className="text-lg text-white/50 max-w-xl mb-10 leading-relaxed animate-fade-slide-up" style={{ animationDelay: '0.1s' }}>
            Real-time Indian CPCB AQI from ground station observations — no estimates, no guesswork.
            Household-aware recommendations powered by Gemini AI.
          </p>

          {/* CTA buttons */}
          <div className="flex flex-col sm:flex-row items-center gap-3 mb-12 animate-fade-slide-up" style={{ animationDelay: '0.15s' }}>
            <Link
              href="/dashboard"
              className="group flex items-center gap-2 rounded-full bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-600/30 transition-all duration-200 hover:shadow-indigo-500/40 hover:scale-[1.02]"
            >
              <Wind className="w-4 h-4" />
              View Live Dashboard
              <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
            </Link>
            <button
              onClick={handleAskGemini}
              disabled={loading}
              className="flex items-center gap-2 rounded-full bg-white/8 hover:bg-white/12 border border-white/12 px-6 py-3 text-sm font-semibold text-white/90 transition-all duration-200 hover:scale-[1.02] disabled:opacity-50 disabled:cursor-not-allowed animate-pulse-glow"
            >
              <Zap className="w-4 h-4 text-amber-400" />
              {loading ? 'Generating insights…' : 'Ask Gemini AI'}
            </button>
          </div>

          {/* Error banner */}
          {errorMessage && (
            <div className="flex items-start gap-2.5 rounded-xl bg-red-500/10 border border-red-500/20 px-4 py-3 text-sm text-red-300 mb-6 max-w-md text-left animate-fade-slide-up">
              <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Feature pills */}
          <div className="flex flex-wrap justify-center gap-2 mb-12 animate-fade-slide-up" style={{ animationDelay: '0.2s' }}>
            {[
              { icon: Shield, text: 'Official CPCB breakpoints' },
              { icon: Leaf, text: 'PM2.5 · PM10 · NO₂ · SO₂ · O₃ · CO' },
              { icon: Zap, text: '48-hour model forecast' },
            ].map(({ icon: Icon, text }) => (
              <span key={text} className="flex items-center gap-1.5 text-xs text-white/40 bg-white/4 border border-white/8 rounded-full px-3 py-1.5">
                <Icon className="w-3 h-3 text-indigo-400" />
                {text}
              </span>
            ))}
          </div>

          {/* Plan results */}
          {planResult && (
            <div className="w-full max-w-lg glass rounded-2xl p-5 text-left animate-fade-slide-up">
              <div className="flex items-center gap-2 mb-4">
                <Zap className="w-4 h-4 text-amber-400" />
                <h2 className="text-sm font-semibold text-white/90">Gemini Recommendations</h2>
                {planResult.isFallback && (
                  <span className="ml-auto text-[10px] text-white/40 bg-white/6 border border-white/10 rounded-full px-2 py-0.5">
                    Deterministic fallback
                  </span>
                )}
              </div>
              <ul className="space-y-2.5">
                {planResult.plan.recommendations.map((rec, i) => (
                  <li key={i} className="rounded-xl bg-white/5 border border-white/8 p-3">
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-sm font-medium text-white/90">{rec.action}</span>
                      <span className={`text-[10px] font-semibold rounded-full px-2 py-0.5 shrink-0 ${confidenceBadgeClass(rec.confidence)}`}>
                        {rec.confidence}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-white/50">{rec.description}</p>
                  </li>
                ))}
              </ul>
              {planResult.plan.notes && (
                <p className="mt-3 text-xs text-white/35 italic">{planResult.plan.notes}</p>
              )}
            </div>
          )}

          {/* Consent status */}
          {consent !== null && (
            <div className="flex items-center gap-2 mt-4 text-xs text-white/35 animate-fade-slide-up" style={{ animationDelay: '0.25s' }}>
              {consent ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Data consent granted</span>
                  <button
                    onClick={handleRevoke}
                    className="ml-2 text-white/25 hover:text-white/50 underline transition-colors"
                  >
                    Revoke
                  </button>
                </>
              ) : (
                <>
                  <X className="w-3.5 h-3.5 text-white/30" />
                  <span>No consent granted — Gemini will use deterministic fallback</span>
                </>
              )}
            </div>
          )}
        </section>

        {/* Footer */}
        <footer className="text-center py-6 text-xs text-white/20 border-t border-white/5">
          Vayura · CPCB NAQI Engine · Open-Meteo CAMS Forecast · CC BY 4.0
        </footer>
      </div>

      {/* Consent modal */}
      {showModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="consent-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setShowModal(false)} />
          <div className="relative glass-dark rounded-2xl p-6 max-w-sm w-full shadow-2xl animate-fade-slide-up">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-9 h-9 rounded-xl bg-indigo-500/20 flex items-center justify-center">
                <Shield className="w-4.5 h-4.5 text-indigo-400" />
              </div>
              <div>
                <h2 id="consent-modal-title" className="text-base font-semibold text-white">Privacy & Consent</h2>
                <p className="text-xs text-white/40">Required for personalised AI insights</p>
              </div>
            </div>
            <p className="text-sm text-white/60 mb-6 leading-relaxed">
              To generate personalised air quality recommendations, Gemini will receive your household context
              (ventilation schedule, indoor plants, air purifier settings). Do you allow this?
            </p>
            <div className="flex gap-2">
              <button
                onClick={handleAllow}
                className="flex-1 rounded-xl bg-indigo-600 hover:bg-indigo-500 px-4 py-2.5 text-sm font-semibold text-white transition-colors"
              >
                Allow & continue
              </button>
              <button
                onClick={() => setShowModal(false)}
                className="flex-1 rounded-xl bg-white/8 hover:bg-white/12 border border-white/10 px-4 py-2.5 text-sm font-medium text-white/70 transition-colors"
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
