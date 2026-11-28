"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import MarkdownRenderer from "@/components/MarkdownRenderer";
import { useGemini } from "@/components/GeminiProvider";
import {
  Sparkles,
  Send,
  Trash2,
  MapPin,
  Globe,
  ExternalLink,
  AlertTriangle,
  Loader2,
  Scale,
  CloudFog,
  Wind,
  ShieldCheck,
  BookOpen,
  Copy,
  Check,
  RotateCcw,
} from "lucide-react";

const PROMPT_CATEGORIES: Array<{
  title: string;
  icon: typeof Wind;
  prompts: string[];
}> = [
  {
    title: "Air Pollution & Sources",
    icon: Wind,
    prompts: [
      "How does Diwali affect air quality and firecracker particulates?",
      "What happens when industrial gases like NO2 and SO2 enter the atmosphere?",
      "How does PM2.5 enter the respiratory system compared to PM10?",
      "What are the impacts of construction dust and waste burning?",
    ],
  },
  {
    title: "Atmospheric Physics & Weather",
    icon: CloudFog,
    prompts: [
      "What is the difference between mist, fog, haze, and smog?",
      "What is an atmospheric inversion and why does winter pollution rise?",
      "Why does humidity sometimes amplify haze and particulate pollution?",
      "What is the difference between weather and climate?",
    ],
  },
  {
    title: "India Environmental Governance",
    icon: Scale,
    prompts: [
      "What is the Air (Prevention and Control of Pollution) Act, 1981?",
      "Explain the Environment (Protection) Act, 1986.",
      "What are CPCB and State Pollution Control Boards (SPCBs)?",
      "What is the National Clean Air Programme (NCAP)?",
    ],
  },
  {
    title: "Cities, Ecosystems & Households",
    icon: ShieldCheck,
    prompts: [
      "Why is Hyderabad experiencing elevated pollution or winter haze?",
      "How can air pollution affect crops, soil, water, and ecosystems?",
      "What can an Indian household do today to reduce indoor exposure?",
      "Explain the atmospheric conditions on my dashboard in plain terms.",
    ],
  },
];

export default function AssistantPage() {
  const {
    messages,
    loading,
    sendMessage,
    retryLast,
    clearConversation,
    activeEnvironment,
    includeLocationContext,
    setIncludeLocationContext,
    enableGrounding,
    setEnableGrounding,
  } = useGemini();

  const [input, setInput] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  const handleCopy = (id: string, text: string) => {
    void navigator.clipboard?.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId((cur) => (cur === id ? null : cur)), 1800);
  };

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading) return;
    const text = input.trim();
    setInput("");
    void sendMessage(text);
  };

  return (
    <div className="min-h-screen bg-[#07120F] text-[#F3EFE6] flex flex-col">
      <Navbar />

      <main
        id="main-content"
        tabIndex={-1}
        className="flex-1 max-w-6xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start focus:outline-none"
      >
        {/* Left Context & Controls Column */}
        <aside className="lg:col-span-4 space-y-4 lg:sticky lg:top-24">
          <div className="surface-matte-dark rounded-3xl p-6 space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full bg-[#146E5A]/30 border border-[#7CE0C3]/35 px-3 py-1 text-[11px] font-semibold text-[#7CE0C3]">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Google Gemini Intelligence</span>
            </div>
            <h1 className="font-editorial text-3xl leading-tight text-[#F3EFE6]">
              Ask Vayura Anything About Air &amp; Atmosphere
            </h1>
            <p className="text-xs text-[#B6CBC3] leading-relaxed">
              Real streaming multi-turn Gemini companion covering atmospheric physics, Indian
              pollution sources, climate science, environmental law, and non-diagnostic daily
              protection.
            </p>

            {/* Context Controls */}
            <div className="pt-3 border-t border-white/10 space-y-2.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-[#D8E5E0]">
                  <MapPin className="w-3.5 h-3.5 text-[#7CE0C3]" />
                  <span>Share dashboard conditions</span>
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={includeLocationContext}
                  onClick={() => setIncludeLocationContext(!includeLocationContext)}
                  className={`rounded-full px-3 py-1 text-[11px] font-bold transition-colors border ${
                    includeLocationContext
                      ? "bg-[#7CE0C3] text-[#07120F] border-[#7CE0C3]"
                      : "bg-white/10 text-[#829D94] border-white/15"
                  }`}
                >
                  {includeLocationContext ? "On" : "Off"}
                </button>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-[#D8E5E0]">
                  <Globe className="w-3.5 h-3.5 text-[#7CE0C3]" />
                  <span>Web grounding (slower)</span>
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={enableGrounding}
                  onClick={() => setEnableGrounding(!enableGrounding)}
                  className={`rounded-full px-3 py-1 text-[11px] font-bold transition-colors border ${
                    enableGrounding
                      ? "bg-[#7CE0C3] text-[#07120F] border-[#7CE0C3]"
                      : "bg-white/10 text-[#829D94] border-white/15"
                  }`}
                >
                  {enableGrounding ? "On" : "Off"}
                </button>
              </div>
            </div>

            {activeEnvironment?.locationName ? (
              <div className="surface-inset rounded-2xl p-3.5 text-xs space-y-1">
                <p className="text-[10px] uppercase tracking-wider font-semibold text-[#829D94]">
                  Active Location Snapshot
                </p>
                <p className="font-bold text-[#F3EFE6]">{activeEnvironment.locationName}</p>
                <p className="text-[11px] text-[#7CE0C3]">
                  {activeEnvironment.estimatedAqi !== null &&
                  activeEnvironment.estimatedAqi !== undefined
                    ? `Model AQI ${activeEnvironment.estimatedAqi} (${activeEnvironment.aqiCategory ?? "Est."})`
                    : "Open Observatory to sync live readings"}
                </p>
              </div>
            ) : (
              <Link
                href="/dashboard"
                className="block surface-inset hover:bg-white/[0.06] rounded-2xl p-3.5 text-xs text-[#B6CBC3] transition-colors"
              >
                Tip: Visit the <strong className="text-[#7CE0C3] underline">Observatory</strong>{" "}
                if you want Gemini to reference live city conditions.
              </Link>
            )}
          </div>

          <div className="surface-card rounded-2xl p-4 flex items-center justify-between text-xs">
            <span className="text-[#B6CBC3] flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-[#7CE0C3]" />
              <span>Explore structured guides</span>
            </span>
            <Link href="/knowledge" className="font-semibold text-[#7CE0C3] hover:underline">
              Knowledge Centre &rarr;
            </Link>
          </div>
        </aside>

        {/* Right Conversation Canvas */}
        <section
          aria-label="Gemini conversation workspace"
          className="lg:col-span-8 surface-card rounded-3xl flex flex-col min-h-[640px] max-h-[82vh] overflow-hidden"
        >
          <div className="px-6 py-4 border-b border-white/10 bg-[#0D201B] flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-[#F3EFE6]">
                Environmental Intelligence Session
              </h2>
              <p className="text-[11px] text-[#829D94]">
                Streaming multi-turn conversation · Key secured server-side
              </p>
            </div>
            {messages.length > 0 && (
              <button
                type="button"
                onClick={clearConversation}
                className="btn-tactile inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.07] hover:bg-white/[0.14] px-3 py-1.5 text-xs font-semibold text-[#F3EFE6]"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>New Thread</span>
              </button>
            )}
          </div>

          <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
            {messages.length === 0 ? (
              <div className="space-y-6">
                <div className="surface-inset rounded-2xl p-4 text-xs text-[#B6CBC3] leading-relaxed">
                  Ask any natural-language question below, or start with a topic from these four
                  core domains. Follow-ups, comparisons, and regional Indian examples are all
                  supported.
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {PROMPT_CATEGORIES.map(({ title, icon: Icon, prompts }) => (
                    <div
                      key={title}
                      className="surface-inset rounded-2xl p-4 space-y-2.5"
                    >
                      <div className="flex items-center gap-2 text-xs font-bold text-[#F3EFE6]">
                        <Icon className="w-4 h-4 text-[#7CE0C3]" />
                        <span>{title}</span>
                      </div>
                      <div className="space-y-1.5">
                        {prompts.map((p) => (
                          <button
                            key={p}
                            type="button"
                            onClick={() => void sendMessage(p)}
                            className="btn-tactile w-full text-left rounded-xl bg-white/[0.04] hover:bg-[#146E5A]/30 border border-white/10 px-3 py-2 text-xs text-[#B6CBC3] hover:text-white"
                          >
                            {p}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    msg.role === "user" ? "items-end" : "items-start"
                  } animate-fade-up`}
                >
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[#829D94] mb-1 px-1">
                    {msg.role === "user" ? "You" : msg.isError ? "System Notice" : "Vayura Gemini AI"}
                  </span>
                  <div
                    className={`max-w-[90%] rounded-2xl px-4.5 py-3.5 ${
                      msg.role === "user"
                        ? "bg-[#146E5A] text-white border border-[#7CE0C3]/25 shadow-sm"
                        : msg.isError
                          ? "bg-[#F43F5E]/10 border border-[#F43F5E]/35 text-[#FDA4AF]"
                          : "surface-inset text-[#D9E5E0]"
                    }`}
                  >
                    {msg.isError ? (
                      <div className="space-y-2.5 text-xs">
                        <div className="flex items-start gap-2.5">
                          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#F43F5E]" />
                          <span>{msg.content}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => void retryLast()}
                          className="btn-tactile inline-flex items-center gap-1.5 rounded-lg bg-[#146E5A] px-3 py-1.5 text-[11px] font-semibold text-white"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>Retry Question</span>
                        </button>
                      </div>
                    ) : msg.role === "user" ? (
                      <p className="text-sm leading-relaxed">{msg.content}</p>
                    ) : (
                      <div>
                        <MarkdownRenderer content={msg.content} dark />
                        {!msg.isStreaming && (
                          <div className="mt-3 pt-2 border-t border-white/10 flex items-center justify-between text-[11px]">
                            <span className="text-[#829D94] font-mono">
                              {msg.model ?? "gemini"}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleCopy(msg.id, msg.content)}
                              className="inline-flex items-center gap-1 font-semibold text-[#829D94] hover:text-[#7CE0C3] transition-colors"
                            >
                              {copiedId === msg.id ? (
                                <>
                                  <Check className="w-3 h-3 text-[#6EE7B7]" />
                                  <span className="text-[#6EE7B7]">Copied</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3 h-3" />
                                  <span>Copy</span>
                                </>
                              )}
                            </button>
                          </div>
                        )}
                      </div>
                    )}

                    {msg.groundingSources && msg.groundingSources.length > 0 && (
                      <div className="mt-3 pt-2.5 border-t border-white/10 space-y-1.5">
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-[#829D94]">
                          <Globe className="w-3 h-3 text-[#7CE0C3]" />
                          Grounded Sources
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {msg.groundingSources.map((src) => (
                            <a
                              key={src.uri}
                              href={src.uri}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 rounded-full bg-white/10 border border-white/15 px-2.5 py-0.5 text-[10px] font-medium text-[#7CE0C3] hover:border-[#7CE0C3]"
                            >
                              <span className="max-w-[190px] truncate">{src.title}</span>
                              <ExternalLink className="w-2.5 h-2.5 shrink-0" />
                            </a>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}

            {loading && !messages.some((m) => m.isStreaming) && (
              <div className="flex items-center gap-2.5 surface-inset rounded-2xl px-4 py-3 w-fit text-xs text-[#B6CBC3]">
                <Loader2 className="w-4 h-4 animate-spin text-[#7CE0C3]" />
                <span>Connecting to Gemini…</span>
              </div>
            )}
            <div ref={endRef} />
          </div>

          <form
            onSubmit={handleSubmit}
            className="p-4 sm:p-5 border-t border-white/10 bg-[#0D201B] space-y-2"
          >
            <div className="flex gap-2.5">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask anything about air quality, weather physics, climate, or Indian environmental laws…"
                disabled={loading}
                className="flex-1 rounded-2xl border border-white/15 bg-[#07120F] px-4 py-3 text-sm text-[#F3EFE6] placeholder:text-[#6B877E] focus:outline-none focus:border-[#7CE0C3] focus:ring-2 focus:ring-[#7CE0C3]/20"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                className="btn-tactile rounded-2xl bg-[#7CE0C3] hover:bg-[#9BE9D3] px-5 py-3 text-xs sm:text-sm font-bold text-[#07120F] disabled:opacity-45 inline-flex items-center gap-2 shadow-sm"
              >
                <Send className="w-4 h-4" />
                <span className="hidden sm:inline">Ask</span>
              </button>
            </div>
            <p className="text-[10px] text-[#829D94] px-1">
              Distinguishes established science, modeled estimates, and uncertainty. Non-diagnostic
              guidance only.
            </p>
          </form>
        </section>
      </main>

      <Footer />
    </div>
  );
}
