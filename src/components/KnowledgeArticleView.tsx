"use client";

import { useState } from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import KnowledgeVisuals from "@/components/KnowledgeVisuals";
import { useGemini } from "@/components/GeminiProvider";
import {
  ALL_KNOWLEDGE_ARTICLES,
  getCategoryMeta,
  type KnowledgeArticle,
} from "@/lib/knowledge";
import {
  ArrowLeft,
  Clock,
  Sparkles,
  Send,
  CheckCircle2,
  BookOpen,
  ShieldCheck,
  ArrowRight,
  Compass,
} from "lucide-react";

export default function KnowledgeArticleView({
  article,
}: {
  article: KnowledgeArticle;
}) {
  const { openDrawer } = useGemini();
  const [customQuestion, setCustomQuestion] = useState("");
  const cat = getCategoryMeta(article.category);

  const related = article.relatedSlugs
    .map((slug) => ALL_KNOWLEDGE_ARTICLES.find((a) => a.slug === slug))
    .filter((a): a is KnowledgeArticle => Boolean(a));

  const topicCtx = {
    slug: article.slug,
    title: article.title,
    category: cat.label,
    summary: article.definition.slice(0, 360),
  };

  const askAboutArticle = (prompt: string) => {
    openDrawer({
      initialPrompt: prompt,
      articleTopic: topicCtx,
    });
  };

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customQuestion.trim()) return;
    const q = customQuestion.trim();
    setCustomQuestion("");
    askAboutArticle(q);
  };

  const defaultPrompts = [
    "Explain this at a beginner level in plain everyday language",
    "Give me a deeper scientific or policy explanation of this topic",
    "Give me an example from Hyderabad",
    "What does this mean for daily activities? (Non-diagnostic guidance)",
    "Compare this with a related environmental phenomenon",
  ];

  const promptButtons = Array.from(
    new Set([...defaultPrompts.slice(0, 2), ...article.geminiPrompts, ...defaultPrompts.slice(2)])
  ).slice(0, 6);

  return (
    <div className="min-h-screen bg-[#07120F] text-[#F3EFE6] flex flex-col">
      <Navbar />

      <main
        id="main-content"
        tabIndex={-1}
        className="flex-1 max-w-4xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8 focus:outline-none"
      >
        {/* Back Breadcrumb */}
        <div className="flex items-center justify-between gap-2">
          <Link
            href={`/knowledge?cat=${article.category}`}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#7CE0C3] hover:underline"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to {cat.shortLabel}</span>
          </Link>

          <span className="inline-flex items-center gap-1 text-xs text-[#829D94]">
            <Clock className="w-3.5 h-3.5" />
            <span>{article.readTimeMinutes} min read</span>
          </span>
        </div>

        <article className="space-y-7">
          <header className="space-y-4">
            <span className="inline-block rounded-full bg-[#146E5A]/35 border border-[#7CE0C3]/35 px-3 py-1 text-xs font-bold text-[#7CE0C3]">
              {cat.label}
            </span>
            <h1 className="font-editorial text-4xl sm:text-5xl tracking-tight text-[#F3EFE6] leading-[1.1]">
              {article.title}
            </h1>
            <p className="text-base sm:text-lg text-[#B6CBC3] leading-relaxed">
              {article.subtitle}
            </p>
          </header>

          {/* Interactive Gemini Article Companion */}
          <section
            aria-label="Ask Gemini about this topic"
            className="surface-matte-dark rounded-3xl p-6 space-y-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#7CE0C3]" />
                <h2 className="text-sm font-bold text-[#F3EFE6]">
                  Ask Gemini About This Topic
                </h2>
              </div>
              <span className="text-[11px] text-[#829D94]">
                Streaming AI companion grounded in this topic
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              {promptButtons.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => askAboutArticle(p)}
                  className="btn-tactile rounded-full bg-white/[0.08] hover:bg-[#146E5A] border border-white/15 px-3.5 py-1.5 text-xs font-medium text-[#F3EFE6]"
                >
                  {p}
                </button>
              ))}
            </div>

            <form onSubmit={handleCustomSubmit} className="flex gap-2 pt-1">
              <input
                type="text"
                value={customQuestion}
                onChange={(e) => setCustomQuestion(e.target.value)}
                placeholder={`Ask any question about ${article.title}…`}
                className="flex-1 rounded-xl bg-[#07120F] border border-white/15 px-3.5 py-2.5 text-xs sm:text-sm text-[#F3EFE6] placeholder:text-[#6B877E] focus:outline-none focus:border-[#7CE0C3]"
              />
              <button
                type="submit"
                disabled={!customQuestion.trim()}
                className="btn-tactile rounded-xl bg-[#7CE0C3] hover:bg-[#9BE9D3] px-4 py-2.5 text-xs font-bold text-[#07120F] disabled:opacity-45 inline-flex items-center gap-1.5"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Ask</span>
              </button>
            </form>
          </section>

          {/* Selective Warm Ivory Editorial Reading Sheet */}
          <div className="surface-editorial rounded-3xl p-6 sm:p-9 space-y-7">
            <section className="space-y-2.5">
              <h2 className="text-xs font-bold uppercase tracking-widest text-[#0F5142]">
                Core Definition
              </h2>
              <p className="text-sm sm:text-base text-[#131B18] leading-relaxed">
                {article.definition}
              </p>
            </section>

            {/* Visual Diagram */}
            <KnowledgeVisuals type={article.visualType} />

            {/* Causes & Effects */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
              <section className="space-y-3">
                <h2 className="text-sm font-bold text-[#131B18] flex items-center gap-2">
                  <Compass className="w-4 h-4 text-[#0F5142]" />
                  <span>Causes &amp; Drivers</span>
                </h2>
                <ul className="space-y-2.5 text-xs sm:text-[13.5px] text-[#303B37] leading-relaxed">
                  {article.causes.map((c, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#0F5142] shrink-0 mt-2" />
                      <span>{c}</span>
                    </li>
                  ))}
                </ul>
              </section>

              <section className="space-y-3">
                <h2 className="text-sm font-bold text-[#131B18] flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-[#176B66]" />
                  <span>Environmental &amp; Health Effects</span>
                </h2>
                <ul className="space-y-2.5 text-xs sm:text-[13.5px] text-[#303B37] leading-relaxed">
                  {article.effects.map((e, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#176B66] shrink-0 mt-2" />
                      <span>{e}</span>
                    </li>
                  ))}
                </ul>
              </section>
            </div>

            {/* Examples */}
            <section className="space-y-3 pt-2 border-t border-[#D3C9B6]">
              <h2 className="text-xs font-bold uppercase tracking-widest text-[#58635E]">
                Real-World &amp; Indian Context
              </h2>
              <ul className="space-y-2.5 text-xs sm:text-sm text-[#131B18] leading-relaxed">
                {article.examples.map((ex, idx) => (
                  <li key={idx} className="rounded-xl bg-[#E5DEC9] border border-[#CBBFA8] p-3.5">
                    {ex}
                  </li>
                ))}
              </ul>
            </section>

            {/* Practical Actions */}
            <section className="rounded-2xl p-5 space-y-3 bg-[#DCEBE4] border border-[#B0D0C2]">
              <h2 className="text-sm font-bold text-[#0F5142] flex items-center gap-2">
                <ShieldCheck className="w-4 h-4" />
                <span>Practical Actions</span>
              </h2>
              <ul className="space-y-2 text-xs sm:text-sm text-[#131B18]">
                {article.practicalActions.map((act, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-[#0F5142] shrink-0 mt-0.5" />
                    <span className="leading-relaxed">{act}</span>
                  </li>
                ))}
              </ul>
            </section>

            {/* Sources */}
            <section className="pt-2 border-t border-[#D3C9B6] space-y-1.5">
              <h2 className="text-[11px] font-bold uppercase tracking-wider text-[#58635E]">
                Authoritative Sources &amp; Frameworks
              </h2>
              <ul className="space-y-1 text-xs text-[#303B37]">
                {article.sources.map((src) => (
                  <li key={src.name}>
                    <strong className="text-[#131B18]">{src.name}:</strong> {src.note}
                  </li>
                ))}
              </ul>
            </section>
          </div>

          {/* Related Topics */}
          {related.length > 0 && (
            <section className="space-y-3 pt-2">
              <h2 className="text-xs font-bold uppercase tracking-widest text-[#829D94]">
                Related Knowledge Guides
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                {related.map((rel) => (
                  <Link
                    key={rel.slug}
                    href={`/knowledge/${rel.slug}`}
                    className="btn-tactile surface-card rounded-2xl p-4 flex flex-col justify-between group hover:border-[#7CE0C3]/45"
                  >
                    <h3 className="text-xs sm:text-sm font-bold text-[#F3EFE6] group-hover:text-[#7CE0C3] leading-snug">
                      {rel.title}
                    </h3>
                    <span className="mt-3 inline-flex items-center gap-1 text-[11px] font-semibold text-[#7CE0C3]">
                      <span>Read</span>
                      <ArrowRight className="w-3 h-3" />
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </article>
      </main>

      <Footer />
    </div>
  );
}
