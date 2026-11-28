"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  Wind,
  Activity,
  BookOpen,
  Sparkles,
  Home,
  Menu,
  X,
  MapPin,
} from "lucide-react";
import { useGemini } from "@/components/GeminiProvider";

const NAV_ITEMS = [
  { href: "/", label: "Overview", icon: Home },
  { href: "/dashboard", label: "Observatory", icon: Activity },
  { href: "/knowledge", label: "Knowledge Centre", icon: BookOpen },
  { href: "/assistant", label: "Gemini AI", icon: Sparkles },
];

export default function Navbar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const { activeEnvironment, openDrawer } = useGemini();

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      if (typeof document !== "undefined" && document.querySelector('[role="dialog"]')) {
        return;
      }
      setMobileOpen(false);
      menuButtonRef.current?.focus();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0D201B]/95 text-[#F3EFE6] backdrop-blur-md shadow-sm">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Brand */}
        <Link
          href="/"
          className="flex items-center gap-2.5 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8CE0C4] rounded-xl pr-1"
        >
          <div className="w-9 h-9 rounded-xl bg-[#0F5142] group-hover:bg-[#166D59] border border-white/15 flex items-center justify-center text-[#F3EFE6] shadow-sm transition-colors">
            <Wind className="w-4 h-4 text-[#8CE0C4]" strokeWidth={2.3} />
          </div>
          <div className="flex flex-col leading-none">
            <span className="text-base font-extrabold tracking-tight text-[#F7F4EC]">
              VAYURA
            </span>
            <span className="text-[10px] font-medium tracking-widest uppercase text-[#9AB8AE] mt-0.5">
              Environmental Observatory
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-1">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active = isActive(href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={`btn-tactile inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold ${
                  active
                    ? "bg-[#F3EFE6] text-[#0D201B] shadow-sm"
                    : "text-[#C5D6CF] hover:bg-white/10 hover:text-white"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-2">
          {activeEnvironment?.locationName && (
            <Link
              href="/dashboard"
              title={`Active monitoring region: ${activeEnvironment.locationName}`}
              className="hidden lg:inline-flex items-center gap-1.5 rounded-full bg-white/10 border border-white/15 px-3 py-1 text-[11px] font-semibold text-[#DDF0E9] hover:bg-white/15 transition-colors"
            >
              <MapPin className="w-3 h-3 text-[#8CE0C4] shrink-0" />
              <span className="max-w-[110px] truncate">{activeEnvironment.locationName}</span>
              {activeEnvironment.estimatedAqi !== null &&
                activeEnvironment.estimatedAqi !== undefined && (
                  <span className="font-mono font-bold text-[#8CE0C4] pl-1.5 border-l border-white/15">
                    {activeEnvironment.estimatedAqi}
                  </span>
                )}
            </Link>
          )}

          {pathname !== "/assistant" && (
            <button
              type="button"
              onClick={() => openDrawer()}
              className="btn-tactile hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-[#0F5142] hover:bg-[#176D59] border border-[#8CE0C4]/30 px-3.5 py-2 text-xs font-semibold text-[#F7F4EC] shadow-sm"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#8CE0C4]" />
              <span>Ask Gemini</span>
            </button>
          )}

          <button
            ref={menuButtonRef}
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation-menu"
            className="md:hidden inline-flex items-center justify-center rounded-xl border border-white/15 bg-white/10 p-2 text-[#F3EFE6] hover:bg-white/20"
          >
            {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          id="mobile-navigation-menu"
          className="md:hidden border-t border-white/10 bg-[#112721] px-4 py-3 space-y-1 animate-fade-up"
        >
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active = isActive(href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold ${
                  active
                    ? "bg-[#F3EFE6] text-[#0D201B]"
                    : "text-[#D2E0DA] hover:bg-white/10"
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{label}</span>
              </Link>
            );
          })}
          {pathname !== "/assistant" && (
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                openDrawer();
              }}
              className="w-full mt-2 flex items-center justify-center gap-2 rounded-xl bg-[#0F5142] border border-[#8CE0C4]/25 px-4 py-2.5 text-sm font-semibold text-[#F7F4EC]"
            >
              <Sparkles className="w-4 h-4 text-[#8CE0C4]" />
              <span>Quick Ask Gemini</span>
            </button>
          )}
        </div>
      )}
    </header>
  );
}
