"use client";

/**
 * VAYURA — Air Quality Intelligence Platform
 * src/components/PollutantBreakdown.tsx
 *
 * Milestone 2 Step 2 — Pollutant sub-index breakdown panel.
 *
 * Displays the pollutants whose sub-indices were successfully calculated by the
 * CPCB engine (CPCBAQIResult.subIndices). Each entry shows:
 *   - Pollutant formula and full name (from POLLUTANT_REGISTRY)
 *   - Measured concentration and unit (from SubIndexResult — real sensor value)
 *   - CPCB sub-index integer
 *   - CPCB category with its official colour
 *   - Quality flag when SUSPICIOUS_EXTREME
 *
 * Pollutants absent from subIndices did not meet CPCB data-availability or
 * averaging-period criteria; they are NOT shown to avoid implying zero or N/A
 * values when the reason may be data quality, not absence of the pollutant.
 *
 * The dominant pollutant(s) are highlighted.
 *
 * No AQI calculations are performed here. All values are taken verbatim from
 * the backend CPCBAQIResult.
 */

import type { CPCBAQIResult, PollutantCode, SubIndexResult } from "@/lib/aqi/types";
import { CPCB_CATEGORIES, POLLUTANT_REGISTRY } from "@/lib/aqi/types";

interface PollutantBreakdownProps {
  data: CPCBAQIResult;
}

/** Renders a human-readable unit label. */
function unitLabel(unit: "ug/m3" | "mg/m3"): string {
  return unit === "ug/m3" ? "µg/m³" : "mg/m³";
}

interface RowProps {
  entry: SubIndexResult;
  isDominant: boolean;
}

function PollutantRow({ entry, isDominant }: RowProps) {
  const meta = POLLUTANT_REGISTRY[entry.pollutant];
  const catInfo = CPCB_CATEGORIES[entry.category];
  const isFlagged = entry.qualityStatus === "SUSPICIOUS_EXTREME";

  return (
    <tr
      className={`border-b border-slate-100 last:border-0 ${
        isDominant ? "bg-slate-50" : "bg-white"
      }`}
    >
      {/* Pollutant */}
      <td className="py-3 pl-4 pr-2 text-sm">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-slate-800">{meta.formula}</span>
          {isDominant && (
            <span
              className="rounded-full bg-indigo-100 px-1.5 py-0.5 text-xs font-medium text-indigo-700"
              aria-label="Dominant pollutant"
            >
              dominant
            </span>
          )}
          {isFlagged && (
            <span
              className="rounded-full bg-orange-100 px-1.5 py-0.5 text-xs font-medium text-orange-700"
              title="Quality flag: concentration is suspiciously extreme and has been flagged for review"
            >
              ⚠ flagged
            </span>
          )}
        </div>
        <div className="mt-0.5 text-xs text-slate-400">{meta.name}</div>
      </td>

      {/* Concentration */}
      <td className="py-3 px-2 text-right text-sm text-slate-700">
        <span className="tabular-nums">{entry.concentration.toFixed(1)}</span>
        <span className="ml-1 text-xs text-slate-400">
          {unitLabel(entry.standardUnit)}
        </span>
      </td>

      {/* Sub-index */}
      <td className="py-3 px-2 text-right text-sm">
        <span
          className="tabular-nums font-semibold"
          style={{ color: catInfo.colorHex }}
        >
          {entry.subIndex}
        </span>
      </td>

      {/* Category */}
      <td className="py-3 pl-2 pr-4 text-right">
        <span
          className="inline-block rounded-full px-2 py-0.5 text-xs font-medium text-white"
          style={{ backgroundColor: catInfo.colorHex }}
        >
          {entry.category}
        </span>
      </td>
    </tr>
  );
}

export default function PollutantBreakdown({ data }: PollutantBreakdownProps) {
  // Extract the entries that are present, ordered by sub-index descending.
  const entries = (
    Object.values(data.subIndices) as SubIndexResult[]
  ).sort((a, b) => b.subIndex - a.subIndex);

  if (entries.length === 0) {
    return (
      <section aria-label="Pollutant breakdown">
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-widest text-slate-500">
          Pollutant Sub-indices
        </h2>
        <p className="text-sm text-slate-500">
          No pollutant sub-indices could be computed for this station.{" "}
          {data.message}
        </p>
      </section>
    );
  }

  const dominantSet = new Set<PollutantCode>(data.dominantPollutants);

  return (
    <section aria-label="Pollutant breakdown">
      <h2 className="mb-3 text-sm font-semibold uppercase tracking-widest text-slate-500">
        Pollutant Sub-indices
      </h2>
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50">
              <th
                scope="col"
                className="py-2 pl-4 pr-2 text-xs font-semibold text-slate-500"
              >
                Pollutant
              </th>
              <th
                scope="col"
                className="py-2 px-2 text-right text-xs font-semibold text-slate-500"
              >
                Concentration
              </th>
              <th
                scope="col"
                className="py-2 px-2 text-right text-xs font-semibold text-slate-500"
              >
                Sub-index
              </th>
              <th
                scope="col"
                className="py-2 pl-2 pr-4 text-right text-xs font-semibold text-slate-500"
              >
                Category
              </th>
            </tr>
          </thead>
          <tbody>
            {entries.map((entry) => (
              <PollutantRow
                key={entry.pollutant}
                entry={entry}
                isDominant={dominantSet.has(entry.pollutant)}
              />
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-slate-400">
        {entries.length} pollutant{entries.length !== 1 ? "s" : ""} met CPCB
        data-availability criteria · sub-index = max → overall AQI
      </p>
    </section>
  );
}
