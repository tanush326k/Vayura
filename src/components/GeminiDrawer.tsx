"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  X,
  Send,
  Sparkles,
  Trash2,
  Maximize2,
  MapPin,
  BookOpen,
  AlertTriangle,
  Globe,
  ExternalLink,
  Loader2,
  Copy,
  Check,
  RotateCcw,
} from "lucide-react";
import { useGemini } from "@/components/GeminiProvider";
import MarkdownRenderer from "@/components/MarkdownRenderer";

const QUICK_STARTERS = [
  "Why does temperature inversion trap pollution?",
  "What is the difference between fog, mist, and haze?",
  "How does India's Air Act 1981 work?",
  "How can I reduce indoor PM2.5 exposure today?",
];

export default function GeminiDrawer() {
  const {
    messages,
    loading,
    drawerOpen,
    closeDrawer,
    sendMessage,
    retryLast,
    clearConversation,
    activeEnvironment,
    activeArticle,
    setActiveArticle,
    includeLocationContext,
    setIncludeLocationContext,
  } = useGemini();

  const [input, setInput] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const wasOpenRef = useRef(false);

  const handleCopy = (id: string, text: string) => {
    void navigator.clipboard?.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId((cur) => (cur === id ? null : cur)), 1800);
  };

  useEffect(() => {
    if (drawerOpen) {
      endRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [drawerOpen, messages, loading]);

  useEffect(() => {
    if (drawerOpen) {
      if (!wasOpenRef.current) {
        wasOpenRef.current = true;
        const active = typeof document !== "undefined" ? document.activeElement : null;
        previousFocusRef.current =
          active && typeof (active as HTMLElement).focus === "function" && active !== document.body
            ? (active as HTMLElement)
            : null;
        dialogRef.current?.focus({ preventScroll: true });
      }
      return;
    }

    if (wasOpenRef.current) {
      wasOpenRef.current = false;
      const opener = previousFocusRef.current;
      previousFocusRef.current = null;
      const isDisabled = Boolean(
        opener && "disabled" in opener && (opener as HTMLButtonElement).disabled
      );
      if (opener && opener.isConnected && !isDisabled && typeof opener.focus === "function") {
        opener.focus();
      }
    }
  }, [drawerOpen]);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      e.preventDefault();
      closeDrawer();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [drawerOpen, closeDrawer]);

  if (!drawerOpen) return null;

  const hasStreamingMessage = messages.some((m) => m.isStreaming);
  const lastMessage = messages[messages.length - 1];
  const completedAnnouncement =
    !loading &&
    lastMessage?.role === "assistant" &&
    !lastMessage.isStreaming &&
    !lastMessage.isError &&
    lastMessage.content.trim()
      ? `Gemini AI response: ${lastMessage.content}`
      : "";

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || loading) return;
    const text = input.trim();
    setInput("");
    void sendMessage(text);
  };

  return (
    <div
      ref={dialogRef}
      tabIndex={-1}
      className="fixed inset-0 z-50 flex justify-end focus:outline-none"
      role="dialog"
      aria-modal="true"
      aria-labelledby="gemini-drawer-title"
      aria-describedby="gemini-drawer-subtitle"
    >
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
        onClick={closeDrawer}
      />

      <aside className="relative w-full max-w-lg bg-[#0B1915] text-[#F3EFE6] h-full shadow-2xl border-l border-white/15 flex flex-col animate-fade-up">
        {/* Top Header */}
        <div className="px-5 py-4 bg-[#112620] border-b border-white/10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#146E5A]/45 border border-[#7CE0C3]/35 flex items-center justify-center">
              <Sparkles aria-hidden="true" className="w-4 h-4 text-[#7CE0C3]" />
            </div>
            <div>
              <h2 id="gemini-drawer-title" className="text-sm font-bold tracking-tight text-white">
                Vayura Gemini AI
              </h2>
              <p id="gemini-drawer-subtitle" className="text-[11px] text-[#829D94]">
                Streaming Environmental &amp; Atmospheric Advisor
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <Link
              href="/assistant"
              onClick={closeDrawer}
              aria-label="Open full AI studio"
              className="rounded-lg p-1.5 text-[#B6CBC3] hover:text-white hover:bg-white/10 transition-colors"
            >
              <Maximize2 aria-hidden="true" className="w-4 h-4" />
            </Link>
            {messages.length > 0 && (
              <button
                type="button"
                onClick={clearConversation}
                aria-label="Clear conversation"
                className="rounded-lg p-1.5 text-[#B6CBC3] hover:text-white hover:bg-white/10 transition-colors"
              >
                <Trash2 aria-hidden="true" className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={closeDrawer}
              aria-label="Close assistant"
              className="rounded-lg p-1.5 text-[#B6CBC3] hover:text-white hover:bg-white/10 transition-colors"
            >
              <X aria-hidden="true" className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Context Bar */}
        <div className="px-5 py-2.5 bg-[#081310] border-b border-white/10 flex flex-wrap items-center gap-2 text-[11px]">
          {activeEnvironment?.locationName && (
            <button
              type="button"
              aria-pressed={includeLocationContext}
              onClick={() => setIncludeLocationContext(!includeLocationContext)}
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-semibold border transition-colors ${
                includeLocationContext
                  ? "bg-[#146E5A]/35 text-[#7CE0C3] border-[#7CE0C3]/35"
                  : "bg-white/5 text-[#829D94] border-white/10"
              }`}
              title="Toggle sharing current location conditions with Gemini"
            >
              <MapPin aria-hidden="true" className="w-3 h-3" />
              <span>
                {activeEnvironment.locationName}
                {activeEnvironment.estimatedAqi !== null &&
                activeEnvironment.estimatedAqi !== undefined
                  ? ` · AQI ${activeEnvironment.estimatedAqi}`
                  : ""}
              </span>
              <span className="opacity-75">
                ({includeLocationContext ? "Context On" : "Off"})
              </span>
            </button>
          )}

          {activeArticle && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 border border-white/15 px-2.5 py-1 font-semibold text-[#F3EFE6]">
              <BookOpen aria-hidden="true" className="w-3 h-3 text-[#7CE0C3]" />
              <span className="max-w-[180px] truncate">{activeArticle.title}</span>
              <button
                type="button"
                onClick={() => setActiveArticle(null)}
                aria-label="Clear article context"
                className="text-[#829D94] hover:text-white"
              >
                <X aria-hidden="true" className="w-3 h-3" />
              </button>
            </span>
          )}
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-5 py-5 space-y-4">
          {messages.length === 0 ? (
            <div className="space-y-5 py-4">
              <div className="surface-inset rounded-2xl p-4 space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-[#7CE0C3]">
                  Open-Ended Environmental Assistant
                </p>
                <p className="text-xs text-[#B6CBC3] leading-relaxed">
                  Ask anything about air pollution, atmospheric physics, weather vs climate,
                  Indian environmental acts (Air Act 1981, EPA 1986, CPCB, NCAP), or today&rsquo;s
                  modeled conditions.
                </p>
              </div>

              <div className="space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#829D94]">
                  Try Asking
                </p>
                <div className="space-y-2">
                  {QUICK_STARTERS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => void sendMessage(q)}
                      className="btn-tactile w-full text-left rounded-xl bg-white/[0.05] hover:bg-[#146E5A]/30 border border-white/10 px-3.5 py-2.5 text-xs font-medium text-[#F3EFE6]"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  msg.role === "user" ? "items-end" : "items-start"
                }`}
              >
                <div
                  className={`max-w-[92%] rounded-2xl px-4 py-3 ${
                    msg.role === "user"
                      ? "bg-[#146E5A] text-white border border-[#7CE0C3]/25"
                      : msg.isError
                        ? "bg-[#F43F5E]/10 border border-[#F43F5E]/35 text-[#FDA4AF]"
                        : "surface-inset text-[#D9E5E0]"
                  }`}
                >
                  {msg.isError ? (
                    <div role="alert" className="space-y-2 text-xs">
                      <div className="flex items-start gap-2">
                        <AlertTriangle aria-hidden="true" className="w-4 h-4 shrink-0 mt-0.5 text-[#F43F5E]" />
                        <span>{msg.content}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => void retryLast()}
                        className="btn-tactile inline-flex items-center gap-1 rounded-lg bg-[#146E5A] px-2.5 py-1 text-[11px] font-semibold text-white"
                      >
                        <RotateCcw aria-hidden="true" className="w-3 h-3" />
                        <span>Retry</span>
                      </button>
                    </div>
                  ) : msg.role === "user" ? (
                    <p className="text-xs sm:text-[13.5px] leading-relaxed">{msg.content}</p>
                  ) : (
                    <div>
                      <MarkdownRenderer content={msg.content} dark />
                      {!msg.isStreaming && (
                        <div className="mt-2.5 pt-1.5 border-t border-white/10 flex justify-end">
                          <button
                            type="button"
                            onClick={() => handleCopy(msg.id, msg.content)}
                            className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#829D94] hover:text-[#7CE0C3]"
                          >
                            {copiedId === msg.id ? (
                              <>
                                <Check aria-hidden="true" className="w-3 h-3 text-[#6EE7B7]" />
                                <span className="text-[#6EE7B7]">Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy aria-hidden="true" className="w-3 h-3" />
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
                        <Globe aria-hidden="true" className="w-3 h-3 text-[#7CE0C3]" />
                        Verified Web References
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
                            <span className="max-w-[150px] truncate">{src.title}</span>
                            <ExternalLink aria-hidden="true" className="w-2.5 h-2.5 shrink-0" />
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))
          )}

          {loading && !hasStreamingMessage && (
            <div role="status" className="flex items-center gap-2 text-xs text-[#829D94] px-1">
              <Loader2 aria-hidden="true" className="w-3.5 h-3.5 animate-spin text-[#7CE0C3]" />
              <span>Analyzing with Gemini AI…</span>
            </div>
          )}
          <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
            {completedAnnouncement}
          </div>
          <div ref={endRef} />
        </div>

        {/* Input Form */}
        <form
          onSubmit={handleSubmit}
          className="p-4 border-t border-white/10 bg-[#112620] space-y-2"
        >
          <div className="flex gap-2">
            <label htmlFor="gemini-drawer-input" className="sr-only">
              Ask an environmental question
            </label>
            <input
              id="gemini-drawer-input"
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask a follow-up or any environmental question…"
              disabled={loading}
              className="flex-1 rounded-xl border border-white/15 bg-[#07120F] px-3.5 py-2.5 text-xs sm:text-sm text-[#F3EFE6] placeholder:text-[#6B877E] focus:outline-none focus:border-[#7CE0C3]"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Send question"
              className="btn-tactile rounded-xl bg-[#7CE0C3] hover:bg-[#9BE9D3] px-4 py-2.5 text-xs font-bold text-[#07120F] disabled:opacity-45 flex items-center gap-1.5"
            >
              <Send aria-hidden="true" className="w-3.5 h-3.5" />
            </button>
          </div>
          <p className="text-[10px] text-[#829D94]">
            Distinguishes modeled estimates from ground measurements and is non-diagnostic.
          </p>
        </form>
      </aside>
    </div>
  );
}
