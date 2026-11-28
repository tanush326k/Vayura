"use client";

import { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useGemini } from "@/components/GeminiProvider";
import {
  ALL_KNOWLEDGE_ARTICLES,
  KNOWLEDGE_CATEGORIES,
  getCategoryMeta,
  type KnowledgeCategoryId,
} from "@/lib/knowledge";
import {
  BookOpen,
  Search,
  Clock,
  ArrowRight,
  Sparkles,
  X,
} from "lucide-react";

const FEATURED_SLUGS = [
  "pm25-and-pm10",
  "fog-mist-and-haze",
  "diwali-fireworks-pollution",
  "air-act-1981",
];

function KnowledgeHubContent() {
  const searchParams = useSearchParams();
  const initialCat = searchParams.get("cat") as KnowledgeCategoryId | null;
  const [activeCategory, setActiveCategory] = useState<KnowledgeCategoryId | "all">(
    initialCat && KNOWLEDGE_CATEGORIES.some((c) => c.id === initialCat)
      ? initialCat
      : "all"
  );
  const [searchQuery, setSearchQuery] = useState("");
  const { openDrawer } = useGemini();

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ALL_KNOWLEDGE_ARTICLES.filter((art) => {
      if (activeCategory !== "all" && art.category !== activeCategory) return false;
      if (!q) return true;
      return (
        art.title.toLowerCase().includes(q) ||
        art.subtitle.toLowerCase().includes(q) ||
        art.definition.toLowerCase().includes(q)
      );
    });
  }, [activeCategory, searchQuery]);

  const featured = useMemo(
    () =>
      FEATURED_SLUGS.map((s) => ALL_KNOWLEDGE_ARTICLES.find((a) => a.slug === s)).filter(
        Boolean
      ),
    []
  );

  return (
    <div className="min-h-screen bg-[#07120F] text-[#F3EFE6] flex flex-col">
      <Navbar />

      <main
        id="main-content"
        tabIndex={-1}
        className="flex-1 max-w-6xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-10 space-y-8 focus:outline-none"
      >
        {/* Editorial Dark Hero */}
        <section className="surface-matte-dark rounded-3xl p-7 sm:p-10 relative overflow-hidden">
          <div className="max-w-3xl space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full bg-[#146E5A]/30 border border-[#7CE0C3]/35 px-3.5 py-1 text-xs font-semibold text-[#7CE0C3]">
              <BookOpen className="w-3.5 h-3.5" />
              <span>Environmental Knowledge Centre · {ALL_KNOWLEDGE_ARTICLES.length} Guides</span>
            </div>
            <h1 className="font-editorial text-4xl sm:text-5xl tracking-tight leading-[1.08] text-[#F3EFE6]">
              Understand the science, weather, and laws shaping India&rsquo;s air.
            </h1>
            <p className="text-sm text-[#B6CBC3] leading-relaxed max-w-2xl">
              Authoritative guides covering particulate pollution, Diwali spikes, industrial gases,
              fog vs. haze physics, temperature inversions, climate systems, and Indian statutes—each
              connected directly to Gemini AI for beginner or deep exploration.
            </p>

            {/* Search Input */}
            <div className="pt-2 flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#829D94] absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search topics (e.g., PM2.5, Diwali, fog, inversion, Air Act 1981, NCAP, ozone)…"
                  className="w-full rounded-2xl bg-[#07120F] border border-white/15 pl-11 pr-10 py-3 text-sm text-[#F3EFE6] placeholder:text-[#6B877E] focus:outline-none focus:border-[#7CE0C3]"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label="Clear search"
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#829D94] hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() =>
                  openDrawer({
                    initialPrompt: searchQuery.trim()
                      ? `Explain this environmental topic clearly: ${searchQuery.trim()}`
                      : undefined,
                  })
                }
                className="btn-tactile rounded-2xl bg-[#7CE0C3] hover:bg-[#9BE9D3] px-5 py-3 text-xs sm:text-sm font-bold text-[#07120F] inline-flex items-center justify-center gap-2 shrink-0"
              >
                <Sparkles className="w-4 h-4" />
                <span>Ask Gemini AI</span>
              </button>
            </div>
          </div>
        </section>

        {/* Quick Essential Highlights when browsing All */}
        {activeCategory === "all" && !searchQuery.trim() && (
          <section aria-label="Essential reading highlights" className="space-y-3">
            <span className="text-[11px] font-semibold uppercase tracking-widest text-[#D6945C]">
              Essential India Briefings
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              {featured.map(
                (art) =>
                  art && (
                    <Link
                      key={art.slug}
                      href={`/knowledge/${art.slug}`}
                      className="btn-tactile surface-editorial rounded-2xl p-4.5 flex flex-col justify-between group"
                    >
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#0F5142]">
                          {getCategoryMeta(art.category).shortLabel}
                        </span>
                        <h3 className="text-sm font-bold text-[#131B18] group-hover:text-[#0F5142] mt-1 leading-snug">
                          {art.title}
                        </h3>
                      </div>
                      <span className="mt-3 inline-flex items-center gap-1 text-[11px] font-bold text-[#0F5142]">
                        <span>Open briefing</span>
                        <ArrowRight className="w-3 h-3" />
                      </span>
                    </Link>
                  )
              )}
            </div>
          </section>
        )}

        {/* Category Filter Tabs */}
        <section aria-label="Knowledge categories" className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setActiveCategory("all")}
              className={`btn-tactile rounded-full px-4 py-2 text-xs font-semibold border ${
                activeCategory === "all"
                  ? "bg-[#7CE0C3] text-[#07120F] border-[#7CE0C3]"
                  : "bg-white/[0.05] text-[#B6CBC3] border-white/15 hover:bg-white/[0.12]"
              }`}
            >
              All Topics ({ALL_KNOWLEDGE_ARTICLES.length})
            </button>
            {KNOWLEDGE_CATEGORIES.map((cat) => {
              const count = ALL_KNOWLEDGE_ARTICLES.filter(
                (a) => a.category === cat.id
              ).length;
              const selected = activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveCategory(cat.id)}
                  className={`btn-tactile rounded-full px-4 py-2 text-xs font-semibold border ${
                    selected
                      ? "bg-[#F3EFE6] text-[#07120F] border-[#F3EFE6]"
                      : "bg-white/[0.05] text-[#B6CBC3] border-white/15 hover:bg-white/[0.12]"
                  }`}
                >
                  {cat.shortLabel} ({count})
                </button>
              );
            })}
          </div>

          {activeCategory !== "all" && (
            <p className="text-xs text-[#829D94] px-1">
              {getCategoryMeta(activeCategory).description}
            </p>
          )}
        </section>

        {/* Articles Grid */}
        <section aria-label="Knowledge articles">
          {filtered.length === 0 ? (
            <div className="surface-card rounded-3xl p-10 text-center space-y-3">
              <p className="text-base font-bold text-[#F3EFE6]">
                No matching guide found for &ldquo;{searchQuery.trim()}&rdquo;
              </p>
              <p className="text-xs text-[#829D94]">
                Ask Vayura&rsquo;s Gemini AI assistant directly for an explanation on this topic.
              </p>
              <button
                type="button"
                onClick={() =>
                  openDrawer({
                    initialPrompt: `Explain ${searchQuery.trim()} in environmental science clearly.`,
                  })
                }
                className="btn-tactile inline-flex items-center gap-2 rounded-xl bg-[#7CE0C3] px-4 py-2.5 text-xs font-bold text-[#07120F]"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Ask Gemini about &ldquo;{searchQuery.trim()}&rdquo;</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filtered.map((article) => {
                const cat = getCategoryMeta(article.category);
                return (
                  <Link
                    key={article.slug}
                    href={`/knowledge/${article.slug}`}
                    className="btn-tactile surface-card rounded-3xl p-6 flex flex-col justify-between group hover:border-[#7CE0C3]/45"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-full bg-[#146E5A]/30 border border-[#7CE0C3]/25 px-2.5 py-0.5 text-[10px] font-bold text-[#7CE0C3]">
                          {cat.shortLabel}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[11px] text-[#829D94]">
                          <Clock className="w-3 h-3" />
                          {article.readTimeMinutes} min
                        </span>
                      </div>

                      <h2 className="font-editorial text-xl text-[#F3EFE6] group-hover:text-[#7CE0C3] leading-snug transition-colors">
                        {article.title}
                      </h2>

                      <p className="text-xs text-[#B6CBC3] leading-relaxed">
                        {article.subtitle}
                      </p>
                    </div>

                    <div className="mt-5 pt-4 border-t border-white/10 flex items-center justify-between text-xs font-semibold text-[#7CE0C3]">
                      <span>Read structured guide</span>
                      <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>
      </main>

      <Footer />
    </div>
  );
}

export default function KnowledgePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#07120F] flex items-center justify-center text-sm text-[#829D94]">
          Loading Environmental Knowledge Centre…
        </div>
      }
    >
      <KnowledgeHubContent />
    </Suspense>
  );
}
