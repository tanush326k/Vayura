import Link from "next/link";
import { Wind } from "lucide-react";

export default function Footer() {
  return (
    <footer className="border-t border-[#243B34] bg-[#0D201B] text-[#D2E0DA] mt-auto">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
          <div className="md:col-span-5 space-y-2.5">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-[#0F5142] border border-white/15 flex items-center justify-center text-[#8CE0C4]">
                <Wind className="w-4 h-4" />
              </div>
              <span className="text-sm font-extrabold tracking-tight text-[#F7F4EC]">
                VAYURA
              </span>
            </div>
            <p className="text-xs text-[#9AB8AE] leading-relaxed max-w-sm">
              India-first environmental intelligence, atmospheric literacy, and location-first air
              quality forecasting powered by Open-Meteo Copernicus CAMS &amp; Weather models and
              Google Gemini.
            </p>
          </div>

          <div className="md:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-6 text-xs">
            <div className="space-y-2">
              <p className="font-semibold uppercase tracking-wider text-[10px] text-[#8CE0C4]">
                Observatory
              </p>
              <ul className="space-y-1.5 text-[#C5D6CF]">
                <li>
                  <Link href="/" className="hover:text-white transition-colors">
                    Overview
                  </Link>
                </li>
                <li>
                  <Link href="/dashboard" className="hover:text-white transition-colors">
                    Live Dashboard
                  </Link>
                </li>
                <li>
                  <Link href="/assistant" className="hover:text-white transition-colors">
                    Gemini AI Assistant
                  </Link>
                </li>
              </ul>
            </div>

            <div className="space-y-2">
              <p className="font-semibold uppercase tracking-wider text-[10px] text-[#8CE0C4]">
                Knowledge
              </p>
              <ul className="space-y-1.5 text-[#C5D6CF]">
                <li>
                  <Link
                    href="/knowledge?cat=air-pollution"
                    className="hover:text-white transition-colors"
                  >
                    Air Pollution &amp; Sources
                  </Link>
                </li>
                <li>
                  <Link
                    href="/knowledge?cat=atmospheric-phenomena"
                    className="hover:text-white transition-colors"
                  >
                    Fog, Haze &amp; Inversion
                  </Link>
                </li>
                <li>
                  <Link
                    href="/knowledge?cat=environmental-laws"
                    className="hover:text-white transition-colors"
                  >
                    Indian Environmental Laws
                  </Link>
                </li>
              </ul>
            </div>

            <div className="space-y-2 col-span-2 sm:col-span-1">
              <p className="font-semibold uppercase tracking-wider text-[10px] text-[#8CE0C4]">
                Provenance
              </p>
              <p className="text-[11px] text-[#9AB8AE] leading-relaxed">
                Air &amp; weather feeds: Open-Meteo (CC BY 4.0) · CAMS/ECMWF model estimates,
                distinct from physical ground sensors.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-8 pt-5 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-[#8DA89F]">
          <span>VAYURA · India-First Environmental Intelligence</span>
          <span>Model estimates &amp; AI insights are informational, not medical diagnoses.</span>
        </div>
      </div>
    </footer>
  );
}
