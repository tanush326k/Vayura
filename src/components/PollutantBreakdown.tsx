"use client";

/**
 * VAYURA — Air Quality Intelligence Platform
 * src/components/PollutantBreakdown.tsx
 *
 * Milestone 2 Step 2 — Pollutant sub-index breakdown panel.
 * Displays pollutants whose sub-indices were computed by the CPCB engine.
 */

import type { CPCBAQIResult, PollutantCode, SubIndexResult } from "@/lib/aqi/types";
import { CPCB_CATEGORIES, POLLUTANT_REGISTRY } from "@/lib/aqi/types";
import { FlaskConical } from "lucide-react";

interface PollutantBreakdownProps {
  data: CPCBAQIResult;
}

function unitLabel(unit: "ug/m3" | "mg/m3"): string {
  return unit === "ug/m3" ? "µg/m³" : "mg/m³";
}

interface RowProps {
  entry: SubIndexResult;
  isDominant: boolean;
  maxSubIndex: number;
}

function PollutantRow({ entry, isDominant, maxSubIndex }: RowProps) {
  const meta = POLLUTANT_REGISTRY[entry.pollutant];
  const catInfo = CPCB_CATEGORIES[entry.category];
  const isFlagged = entry.qualityStatus === "SUSPICIOUS_EXTREME";
  const barWidth = maxSubIndex > 0 ? (entry.subIndex / 500) * 100 : 0;

  return (
    <div
      className={`rounded-xl border p-4 transition-colors ${
        isDominant
          ? "border-white/15 bg-white/6"
          : "border-white/6 bg-white/3"
      }`}
    >
      <div className="flex items-start justify-between gap-2 mb-3">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-bold text-white/90">{meta.formula}</span>
            {isDominant && (
              <span className="rounded-full bg-indigo-500/20 border border-indigo-500/30 px-2 py-0.5 text-[10px] font-semibold text-indigo-300">
                dominant
              </span>
            )}
            {isFlagged && (
              <span className="rounded-full bg-amber-500/15 border border-amber-500/25 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                ⚠ flagged
              </span>
            )}
          </div>
          <div className="mt-0.5 text-xs text-white/35">{meta.name}</div>
        </div>
        <div className="text-right shrink-0">
          <span
            className="text-xl font-black tabular-nums"
            style={{ color: catInfo.colorHex }}
          >
            {entry.subIndex}
          </span>
          <div className="text-[10px] text-white/30">sub-index</div>
        </div>
      </div>

      {/* Bar */}
      <div className="mb-2 h-1.5 w-full rounded-full bg-white/8">
        <div
          className="h-full rounded-full transition-all duration-700"
          style={{ width: `${barWidth}%`, backgroundColor: catInfo.colorHex }}
        />
      </div>

      {/* Bottom row */}
      <div className="flex items-center justify-between">
        <span className="text-xs text-white/40 tabular-nums">
          {entry.concentration.toFixed(1)}{" "}
          <span className="text-white/25">{unitLabel(entry.standardUnit)}</span>
        </span>
        <span
          className="rounded-full px-2.5 py-0.5 text-[10px] font-semibold text-white"
          style={{ backgroundColor: catInfo.colorHex + "cc" }}
        >
          {entry.category}
        </span>
      </div>
    </div>
  );
}

export default function PollutantBreakdown({ data }: PollutantBreakdownProps) {
  const entries = (Object.values(data.subIndices) as SubIndexResult[]).sort(
    (a, b) => b.subIndex - a.subIndex
  );

  if (entries.length === 0) {
    return (
      <section aria-label="Pollutant breakdown" className="rounded-2xl border border-white/8 bg-white/3 p-5">
        <h2 className="mb-2 text-xs font-semibold uppercase tracking-widest text-white/35 flex items-center gap-2">
          <FlaskConical className="w-3.5 h-3.5" />
          Pollutant Sub-indices
        </h2>
        <p className="text-sm text-white/40">
          No pollutant sub-indices could be computed for this station. {data.message}
        </p>
      </section>
    );
  }

  const dominantSet = new Set<PollutantCode>(data.dominantPollutants);
  const maxSubIndex = entries[0]?.subIndex ?? 0;

  return (
    <section aria-label="Pollutant breakdown">
      <h2 className="mb-3 text-xs font-semibold uppercase tracking-widest text-white/35 flex items-center gap-2">
        <FlaskConical className="w-3.5 h-3.5 text-indigo-400" />
        Pollutant Sub-indices
      </h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {entries.map((entry) => (
          <PollutantRow
            key={entry.pollutant}
            entry={entry}
            isDominant={dominantSet.has(entry.pollutant)}
            maxSubIndex={maxSubIndex}
          />
        ))}
      </div>
      <p className="mt-2 text-[10px] text-white/25">
        {entries.length} pollutant{entries.length !== 1 ? "s" : ""} met CPCB data-availability
        criteria · highest sub-index → overall AQI
      </p>
    </section>
  );
}
