import { GeminiPlanResponse } from './schema';

/**
 * Deterministic fallback recommendations when the Gemini AI planner is unavailable.
 *
 * Requirements:
 * - Compatible with GeminiPlanResponseSchema (strict, max 3 items, no unknown keys).
 * - Generic, practical, conservative.
 * - Does not invent pollution numbers or health thresholds.
 * - Does not advise unverified ventilation/window opening without checking outdoor air.
 * - Uses low confidence for all recommendations.
 * - Completely deterministic.
 *
 * Contract Note:
 * GeminiPlanResponseSchema is .strict() with only `recommendations` and `notes`.
 * A `fallback` property is not part of GeminiPlanResponseSchema and would be rejected.
 * Therefore, defaultGeminiFallback strictly produces GeminiPlanResponse without extra fields.
 */
export function defaultGeminiFallback(): GeminiPlanResponse {
  return {
    recommendations: [
      {
        action: 'Check outdoor air quality before opening windows',
        description: 'Verify local outdoor AQI levels before ventilating living areas to avoid introducing airborne pollutants.',
        confidence: 'low',
      },
      {
        action: 'Operate available indoor air filtration',
        description: 'Run air purifiers or mechanical ventilation on indoor recirculation mode if indoor air feels stale or hazy.',
        confidence: 'low',
      },
      {
        action: 'Minimize indoor particulate sources',
        description: 'Avoid unventilated indoor smoke, incense, unvented frying, or aerosol usage while air quality remains unverified.',
        confidence: 'low',
      },
    ],
    notes: 'AI-generated planning is temporarily unavailable. These standard conservative recommendations are provided as a safe default.',
  };
}
