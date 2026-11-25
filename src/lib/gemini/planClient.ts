import { HouseholdProfile } from '@/lib/household/types';
import { GeminiPlanResponse } from '@/lib/gemini/schema';

export interface PlanRequestPayload {
  ventilationSchedule: number[];
  indoorPlants?: number;
  hasAirPurifier?: boolean;
}

export type PlanClientResult =
  | { success: true; isFallback: boolean; plan: GeminiPlanResponse }
  | {
      success: false;
      errorType: 'CONSENT_REQUIRED' | 'RATE_LIMITED' | 'BAD_REQUEST' | 'SERVER_ERROR' | 'NETWORK_ERROR';
      message: string;
    };

/**
 * Extracts strictly the minimal household context required for the Gemini planner:
 * - ventilationSchedule: array of hours (defaults to empty array if not present)
 * - indoorPlants: optional non-negative count
 * - hasAirPurifier: optional boolean flag
 *
 * Ensures no extraneous household profile attributes or sensitive values are transmitted.
 */
export function buildPlanRequestPayload(profile: HouseholdProfile | null): PlanRequestPayload {
  const payload: PlanRequestPayload = {
    ventilationSchedule: profile?.ventilationSchedule ? [...profile.ventilationSchedule] : [],
  };

  if (profile?.indoorPlants !== undefined) {
    payload.indoorPlants = profile.indoorPlants;
  }

  if (profile?.hasAirPurifier !== undefined) {
    payload.hasAirPurifier = profile.hasAirPurifier;
  }

  return payload;
}

/**
 * Sends the minimal household context to POST /api/gemini/plan.
 *
 * Handles HTTP status codes and error states cleanly without exposing server internals:
 * - 403: Consent required / invalid
 * - 429: Rate-limit exceeded
 * - 400: Bad payload
 * - 500 / other: Generic server error
 * - Network failures: Generic network error
 */
export async function requestHouseholdPlan(
  payload: PlanRequestPayload,
  fetchFn: typeof fetch = fetch
): Promise<PlanClientResult> {
  try {
    const res = await fetchFn('/api/gemini/plan', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      credentials: 'include',
      body: JSON.stringify(payload),
    });

    if (res.status === 403) {
      return {
        success: false,
        errorType: 'CONSENT_REQUIRED',
        message: 'Consent is required to generate household recommendations. Please grant consent to continue.',
      };
    }

    if (res.status === 429) {
      return {
        success: false,
        errorType: 'RATE_LIMITED',
        message: 'Too many requests. Please wait a minute before requesting another plan.',
      };
    }

    if (res.status === 400) {
      return {
        success: false,
        errorType: 'BAD_REQUEST',
        message: 'Unable to process household settings. Please verify your configuration.',
      };
    }

    if (!res.ok) {
      return {
        success: false,
        errorType: 'SERVER_ERROR',
        message: 'Unable to generate recommendations at this time. Please try again later.',
      };
    }

    const data = await res.json();
    if (data?.ok === true && data?.plan && Array.isArray(data.plan.recommendations)) {
      return {
        success: true,
        isFallback: Boolean(data.isFallback),
        plan: data.plan,
      };
    }

    return {
      success: false,
      errorType: 'SERVER_ERROR',
      message: 'Received an unexpected response from the planning service.',
    };
  } catch {
    return {
      success: false,
      errorType: 'NETWORK_ERROR',
      message: 'Network error. Please check your connection and try again.',
    };
  }
}
