import { calculateSubIndex } from "./cpcb";
import { AQICategory, CPCB_CATEGORIES, PollutantCode } from "./types";

export interface CategoryPresentation {
  swatchHex: string;
  inkHex: string;
  badgeBg: string;
  badgeBorder: string;
  darkInkHex: string;
  darkBadgeBg: string;
  darkBadgeBorder: string;
  softWash: string;
  generalGuidance: string;
  sensitiveGroups: string;
  ventilationGuidance: string;
}

export interface ForecastHourlyReferenceBadge {
  category: AQICategory;
  subIndex: number;
  swatchHex: string;
  badgeBg: string;
  inkHex: string;
}

/**
 * Classifies a displayed hourly forecast concentration against official CPCB
 * pollutant breakpoints using `calculateSubIndex` and maps it to presentation tokens.
 * Pass the concentration rounded to match the displayed value so label and number agree.
 */
export function getForecastHourlyReferenceBadge(
  pollutant: PollutantCode,
  displayedConcentration: number
): ForecastHourlyReferenceBadge | null {
  if (!Number.isFinite(displayedConcentration) || displayedConcentration < 0) {
    return null;
  }
  const sub = calculateSubIndex(pollutant, displayedConcentration);
  if (!sub) return null;

  const pres = CATEGORY_PRESENTATION[sub.category];
  return {
    category: sub.category,
    subIndex: sub.subIndex,
    swatchHex: CPCB_CATEGORIES[sub.category].colorHex,
    badgeBg: pres.darkBadgeBg,
    inkHex: pres.darkInkHex,
  };
}

export const CATEGORY_PRESENTATION: Record<AQICategory, CategoryPresentation> = {
  Good: {
    swatchHex: "#10B981",
    inkHex: "#065F46",
    badgeBg: "#ECFDF5",
    badgeBorder: "#A7F3D0",
    darkInkHex: "#6EE7B7",
    darkBadgeBg: "rgba(16, 185, 129, 0.14)",
    darkBadgeBorder: "rgba(110, 231, 183, 0.35)",
    softWash: "rgba(16, 185, 129, 0.08)",
    generalGuidance:
      "Air quality is clean and favorable for outdoor activities, running, and commuting.",
    sensitiveGroups:
      "Minimal respiratory strain expected for children, older adults, and sensitive individuals.",
    ventilationGuidance:
      "Ideal conditions to cross-ventilate living rooms and bedrooms with fresh outdoor air.",
  },
  Satisfactory: {
    swatchHex: "#84CC16",
    inkHex: "#3F6212",
    badgeBg: "#F7FEE7",
    badgeBorder: "#BEF264",
    darkInkHex: "#BEF264",
    darkBadgeBg: "rgba(132, 204, 22, 0.14)",
    darkBadgeBorder: "rgba(190, 242, 100, 0.35)",
    softWash: "rgba(132, 204, 22, 0.07)",
    generalGuidance:
      "Acceptable ambient conditions for regular outdoor routines and moderate exertion.",
    sensitiveGroups:
      "Unusually sensitive individuals may notice minor airway dryness during sustained outdoor exercise.",
    ventilationGuidance:
      "Natural ventilation is suitable; check hourly forecast troughs before opening roadside windows.",
  },
  Moderate: {
    swatchHex: "#F59E0B",
    inkHex: "#92400E",
    badgeBg: "#FEF9C3",
    badgeBorder: "#FDE047",
    darkInkHex: "#FCD34D",
    darkBadgeBg: "rgba(245, 158, 11, 0.15)",
    darkBadgeBorder: "rgba(252, 211, 77, 0.38)",
    softWash: "rgba(245, 158, 11, 0.08)",
    generalGuidance:
      "Pace prolonged vigorous outdoor exertion; shift intense workouts to cleaner forecast hours.",
    sensitiveGroups:
      "Individuals with asthma, lung, or cardiac sensitivity may experience breathing discomfort.",
    ventilationGuidance:
      "Ventilate briefly during cleanest afternoon mixing hours; keep windows closed during rush-hour peaks.",
  },
  Poor: {
    swatchHex: "#FB923C",
    inkHex: "#9A3412",
    badgeBg: "#FFF7ED",
    badgeBorder: "#FDBA74",
    darkInkHex: "#FDBA74",
    darkBadgeBg: "rgba(251, 146, 60, 0.16)",
    darkBadgeBorder: "rgba(253, 186, 116, 0.4)",
    softWash: "rgba(251, 146, 60, 0.09)",
    generalGuidance:
      "Limit prolonged outdoor exertion; sensitive individuals should move exercise indoors.",
    sensitiveGroups:
      "Noticeable airway irritation likely during outdoor stays; consult a clinician if symptoms persist.",
    ventilationGuidance:
      "Keep windows sealed during elevated particulate hours and run indoor HEPA filtration on recirculation.",
  },
  "Very Poor": {
    swatchHex: "#F43F5E",
    inkHex: "#991B1B",
    badgeBg: "#FEF2F2",
    badgeBorder: "#FCA5A5",
    darkInkHex: "#FDA4AF",
    darkBadgeBg: "rgba(244, 63, 94, 0.16)",
    darkBadgeBorder: "rgba(253, 164, 175, 0.4)",
    softWash: "rgba(244, 63, 94, 0.09)",
    generalGuidance:
      "Avoid strenuous outdoor activity. Use a snug N95/FFP2 respirator during essential outdoor transit.",
    sensitiveGroups:
      "High risk of respiratory irritation for vulnerable groups; prioritize filtered indoor spaces.",
    ventilationGuidance:
      "Keep exterior windows closed; run HEPA purifiers continuously and eliminate indoor smoke or incense.",
  },
  Severe: {
    swatchHex: CPCB_CATEGORIES.Severe.colorHex,
    inkHex: "#7E0023",
    badgeBg: "#FFF1F2",
    badgeBorder: "#FDA4AF",
    darkInkHex: "#FB7185",
    darkBadgeBg: "rgba(190, 18, 60, 0.22)",
    darkBadgeBorder: "rgba(251, 113, 133, 0.45)",
    softWash: "rgba(190, 18, 60, 0.11)",
    generalGuidance:
      "High ambient burden: minimize outdoor exposure across all groups and avoid outdoor exercise.",
    sensitiveGroups:
      "Marked impact on sensitive groups and potential discomfort even for healthy adults.",
    ventilationGuidance:
      "Seal indoor spaces, prioritize HEPA filtration, and run kitchen exhaust during cooking.",
  },
};
