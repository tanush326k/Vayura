"use client";

import type { KnowledgeVisualType } from "@/lib/knowledge/types";

export default function KnowledgeVisuals({ type }: { type: KnowledgeVisualType }) {
  if (type === "particulate-scale") {
    return (
      <div className="rounded-2xl bg-[#11221E] text-[#F4F2EC] p-5 sm:p-6 border border-white/10">
        <div className="flex items-center justify-between mb-4">
          <span className="text-[11px] font-semibold uppercase tracking-widest text-[#9BB8AE]">
            Scale Comparison (Micrometers · µm)
          </span>
          <span className="text-[11px] font-mono text-[#A7DFCD]">1 µm = 0.001 mm</span>
        </div>

        <svg viewBox="0 0 640 175" className="w-full h-auto" role="img" aria-label="Particulate size comparison: Human hair 50 to 70 micrometers versus PM10 and PM2.5">
          {/* Human Hair cross-section */}
          <circle cx="95" cy="86" r="56" fill="#2A403A" stroke="#6B9085" strokeWidth="1.5" />
          <text x="95" y="83" textAnchor="middle" fill="#F4F2EC" fontSize="13" fontWeight="700">50–70 µm</text>
          <text x="95" y="100" textAnchor="middle" fill="#9BB8AE" fontSize="10">Human Hair</text>

          {/* Fine Beach Sand */}
          <circle cx="245" cy="86" r="40" fill="#8C7A5B" opacity="0.85" />
          <text x="245" y="146" textAnchor="middle" fill="#D8E5E0" fontSize="11" fontWeight="600">~90 µm Fine Sand</text>

          {/* PM10 */}
          <circle cx="405" cy="86" r="18" fill="#F59E0B" />
          <text x="405" y="128" textAnchor="middle" fill="#FDE68A" fontSize="12" fontWeight="700">≤ 10 µm · PM10</text>
          <text x="405" y="144" textAnchor="middle" fill="#9BB8AE" fontSize="10">Upper airways &amp; dust</text>

          {/* PM2.5 */}
          <circle cx="550" cy="86" r="6" fill="#10B981" />
          <circle cx="550" cy="86" r="13" fill="none" stroke="#10B981" strokeDasharray="3 3" opacity="0.7" />
          <text x="550" y="128" textAnchor="middle" fill="#A7F3D0" fontSize="12" fontWeight="700">≤ 2.5 µm · PM2.5</text>
          <text x="550" y="144" textAnchor="middle" fill="#9BB8AE" fontSize="10">Deep alveoli penetration</text>
        </svg>
      </div>
    );
  }

  if (type === "fog-mist-haze") {
    const rows = [
      {
        phenomenon: "Fog",
        composition: "Condensed liquid water droplets (or ice)",
        humidity: "Near 100% (air cooled to dew point)",
        visibility: "< 1,000 meters (1 km)",
        tone: "#E6EFF2",
        ink: "#17545E",
      },
      {
        phenomenon: "Mist",
        composition: "Microscopic suspended water droplets",
        humidity: "High (~70–99%)",
        visibility: "1 km to ~2–5 km",
        tone: "#E3EFEA",
        ink: "#0F5142",
      },
      {
        phenomenon: "Haze",
        composition: "Dry fine aerosols (smoke, dust, sulphates)",
        humidity: "Low to moderate",
        visibility: "Reduced (< 5–10 km); brownish/milky tint",
        tone: "#F6EFE2",
        ink: "#8A5311",
      },
    ];
    return (
      <div className="rounded-2xl bg-[#FCFBF8] border border-[#DFDDD4] p-5">
        <p className="text-[11px] font-semibold uppercase tracking-widest text-[#68726E] mb-3">
          Meteorological Comparison (WMO / IMD Criteria)
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {rows.map((r) => (
            <div
              key={r.phenomenon}
              className="rounded-xl p-4 border border-[#DFDDD4]"
              style={{ backgroundColor: r.tone }}
            >
              <h4 className="text-base font-extrabold" style={{ color: r.ink }}>
                {r.phenomenon}
              </h4>
              <dl className="mt-2.5 space-y-1.5 text-xs text-[#141918]">
                <div>
                  <dt className="text-[10px] uppercase tracking-wider text-[#68726E]">Composition</dt>
                  <dd className="font-medium">{r.composition}</dd>
                </div>
                <div>
                  <dt className="text-[10px] uppercase tracking-wider text-[#68726E]">Humidity</dt>
                  <dd className="font-medium">{r.humidity}</dd>
                </div>
                <div>
                  <dt className="text-[10px] uppercase tracking-wider text-[#68726E]">Visibility</dt>
                  <dd className="font-mono text-[11px] font-semibold">{r.visibility}</dd>
                </div>
              </dl>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (type === "inversion-diagram") {
    return (
      <div className="rounded-2xl bg-[#11221E] text-[#F4F2EC] p-5 sm:p-6 border border-white/10">
        <p className="text-[11px] font-semibold uppercase tracking-widest text-[#9BB8AE] mb-3">
          Vertical Dispersion vs. Temperature Inversion
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-xl bg-white/5 border border-white/10 p-4">
            <h4 className="text-xs font-bold text-[#A7DFCD] mb-2">
              Normal Daytime Dispersion (Unstable)
            </h4>
            <svg viewBox="0 0 280 130" className="w-full h-auto">
              <rect x="0" y="108" width="280" height="22" fill="#253833" />
              <text x="14" y="123" fill="#9BB8AE" fontSize="10">Warm Ground</text>
              <text x="190" y="20" fill="#9BB8AE" fontSize="10">Cooler Air Aloft</text>
              <path d="M85 102 C85 70, 100 50, 95 22" stroke="#10B981" strokeWidth="2.5" fill="none" strokeDasharray="4 3" />
              <polygon points="95,16 90,25 100,25" fill="#10B981" />
              <path d="M165 102 C165 72, 150 52, 160 22" stroke="#10B981" strokeWidth="2.5" fill="none" strokeDasharray="4 3" />
              <polygon points="160,16 155,25 165,25" fill="#10B981" />
              <text x="140" y="88" textAnchor="middle" fill="#D8E5E0" fontSize="10">Emissions rise &amp; dilute</text>
            </svg>
          </div>
          <div className="rounded-xl bg-white/5 border border-white/10 p-4">
            <h4 className="text-xs font-bold text-[#FBBF24] mb-2">
              Temperature Inversion (Trapped Layer)
            </h4>
            <svg viewBox="0 0 280 130" className="w-full h-auto">
              <rect x="0" y="108" width="280" height="22" fill="#253833" />
              <rect x="0" y="42" width="280" height="24" fill="#F59E0B" opacity="0.22" />
              <line x1="0" y1="66" x2="280" y2="66" stroke="#F59E0B" strokeWidth="1.5" strokeDasharray="5 3" />
              <text x="140" y="58" textAnchor="middle" fill="#FDE68A" fontSize="10" fontWeight="700">
                Warmer Inversion Lid (Blocks Rising Air)
              </text>
              <circle cx="70" cy="92" r="4" fill="#F87171" />
              <circle cx="115" cy="86" r="5" fill="#F87171" />
              <circle cx="165" cy="95" r="4" fill="#F87171" />
              <circle cx="215" cy="88" r="5" fill="#F87171" />
              <text x="14" y="123" fill="#9BB8AE" fontSize="10">Cooler Surface Layer · High PM &amp; NO₂</text>
            </svg>
          </div>
        </div>
      </div>
    );
  }

  if (type === "aqi-scale-chart") {
    const bands = [
      { name: "Good", range: "0–50", pm25: "0–30", color: "#009966" },
      { name: "Satisfactory", range: "51–100", pm25: "31–60", color: "#58A637" },
      { name: "Moderate", range: "101–200", pm25: "61–90", color: "#EAB308" },
      { name: "Poor", range: "201–300", pm25: "91–120", color: "#FF9933" },
      { name: "Very Poor", range: "301–400", pm25: "121–250", color: "#CC0033" },
      { name: "Severe", range: "401–500", pm25: "250+", color: "#7E0023" },
    ];
    return (
      <div className="rounded-2xl bg-[#FCFBF8] border border-[#DFDDD4] p-5">
        <p className="text-[11px] font-semibold uppercase tracking-widest text-[#68726E] mb-3">
          Indian CPCB National Air Quality Index Breakpoints (PM2.5 24h avg)
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {bands.map((b) => (
            <div key={b.name} className="rounded-xl border border-[#DFDDD4] bg-[#F4F2EC] p-3">
              <div className="h-2 w-full rounded-full mb-2" style={{ backgroundColor: b.color }} />
              <div className="text-xs font-bold text-[#141918]">{b.name}</div>
              <div className="text-[11px] font-mono text-[#3F4845] mt-0.5">AQI {b.range}</div>
              <div className="text-[10px] text-[#68726E] mt-0.5">PM2.5: {b.pm25} µg/m³</div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (type === "ozone-photochemistry") {
    return (
      <div className="rounded-2xl bg-[#FCFBF8] border border-[#DFDDD4] p-5">
        <p className="text-[11px] font-semibold uppercase tracking-widest text-[#68726E] mb-3">
          Photochemical Reaction Cycle (Afternoon Ozone Formation)
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-center">
          <div className="flex-1 rounded-xl bg-[#F4F2EC] border border-[#DFDDD4] p-3.5 w-full">
            <div className="text-xs font-bold text-[#141918]">NOₓ (Traffic &amp; Industry)</div>
            <div className="text-[11px] text-[#68726E] mt-0.5">+ VOCs (Vapours &amp; Solvents)</div>
          </div>
          <span className="text-sm font-bold text-[#0F5142]">+ Sunlight &amp; Heat &rarr;</span>
          <div className="flex-1 rounded-xl bg-[#FEF9C3] border border-[#FDE047] p-3.5 w-full">
            <div className="text-xs font-bold text-[#854D0E]">Ground-Level Ozone (O₃)</div>
            <div className="text-[11px] text-[#92400E] mt-0.5">Peaks midday–late afternoon</div>
          </div>
        </div>
      </div>
    );
  }

  if (type === "governance-hierarchy") {
    const tiers = [
      {
        title: "Constitutional & Statutory Foundation",
        items: "Article 21 · Article 51A(g) · EPA 1986 · Air Act 1981",
      },
      {
        title: "Central Standards & National Strategy",
        items: "MoEFCC · CPCB (NAAQS, NAQI, NCAP & PRANA)",
      },
      {
        title: "State & City Execution",
        items: "SPCBs / PCCs (Consent CTE/CTO, Inspection) · Municipal Clean Air Plans",
      },
    ];
    return (
      <div className="rounded-2xl bg-[#11221E] text-[#F4F2EC] p-5 border border-white/10 space-y-2.5">
        <p className="text-[11px] font-semibold uppercase tracking-widest text-[#9BB8AE]">
          Indian Environmental Governance Architecture
        </p>
        {tiers.map((t, idx) => (
          <div
            key={t.title}
            className="rounded-xl bg-white/5 border border-white/10 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1"
          >
            <span className="text-xs font-bold text-[#A7DFCD]">
              {idx + 1}. {t.title}
            </span>
            <span className="text-xs text-[#D8E5E0]">{t.items}</span>
          </div>
        ))}
      </div>
    );
  }

  if (type === "weather-climate-scale") {
    return (
      <div className="rounded-2xl bg-[#FCFBF8] border border-[#DFDDD4] p-5">
        <p className="text-[11px] font-semibold uppercase tracking-widest text-[#68726E] mb-3">
          Atmospheric Timescales: Weather vs. Climate
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="rounded-xl bg-[#E6EFF2] border border-[#C6DCE3] p-4 space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#17545E]">
              Minutes to Days
            </span>
            <h4 className="text-sm font-bold text-[#141918]">Weather</h4>
            <p className="text-[#3F4845]">
              Specific afternoon thunderstorms, humidity swings, fog mornings, and 48-hour air dispersion forecasts.
            </p>
          </div>
          <div className="rounded-xl bg-[#F3EFE2] border border-[#E2D9BE] p-4 space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#785313]">
              30+ Years &amp; Beyond
            </span>
            <h4 className="text-sm font-bold text-[#141918]">Climate</h4>
            <p className="text-[#3F4845]">
              Long-term statistical shifts in baseline temperature, heatwave odds, monsoon patterns, and urban thermal baselines.
            </p>
          </div>
        </div>
      </div>
    );
  }

  // exposure-pyramid
  return (
    <div className="rounded-2xl bg-[#FCFBF8] border border-[#DFDDD4] p-5">
      <p className="text-[11px] font-semibold uppercase tracking-widest text-[#68726E] mb-3">
        Hierarchy of Exposure Protection
      </p>
      <div className="space-y-2 text-xs">
        <div className="rounded-xl bg-[#0F5142] text-white px-4 py-2.5 font-semibold">
          1. Eliminate Sources — Prevent indoor combustion, smoke, incense &amp; open burning
        </div>
        <div className="rounded-xl bg-[#E3EFEA] text-[#0F5142] px-4 py-2.5 font-semibold border border-[#BFD9CE]">
          2. Time Ventilation — Open windows only during cleaner forecast &amp; mixing windows
        </div>
        <div className="rounded-xl bg-[#EFECE4] text-[#141918] px-4 py-2.5 font-semibold border border-[#DFDDD4]">
          3. Filter &amp; Shield — Run HEPA filtration indoors and wear fitted N95/FFP2 masks outdoors when needed
        </div>
      </div>
    </div>
  );
}
