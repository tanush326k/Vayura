import { describe, it, expect, vi } from 'vitest';
import {
  buildPlanRequestPayload,
  requestHouseholdPlan,
  PlanRequestPayload,
} from '@/lib/gemini/planClient';
import { HouseholdProfile } from '@/lib/household/types';
import { GeminiPlanResponse } from '@/lib/gemini/schema';

describe('buildPlanRequestPayload', () => {
  it('returns an empty ventilation schedule when profile is null', () => {
    const payload = buildPlanRequestPayload(null);
    expect(payload).toEqual({
      ventilationSchedule: [],
    });
  });

  it('extracts ventilationSchedule from the household profile', () => {
    const profile: HouseholdProfile = {
      ventilationSchedule: [7, 8, 18],
    };
    const payload = buildPlanRequestPayload(profile);
    expect(payload).toEqual({
      ventilationSchedule: [7, 8, 18],
    });
  });

  it('includes indoorPlants and hasAirPurifier when present', () => {
    const profile: HouseholdProfile = {
      ventilationSchedule: [6, 12],
      indoorPlants: 4,
      hasAirPurifier: true,
    };
    const payload = buildPlanRequestPayload(profile);
    expect(payload).toEqual({
      ventilationSchedule: [6, 12],
      indoorPlants: 4,
      hasAirPurifier: true,
    });
  });

  it('omits optional fields when undefined', () => {
    const profile: HouseholdProfile = {
      ventilationSchedule: [10],
      indoorPlants: undefined,
      hasAirPurifier: undefined,
    };
    const payload = buildPlanRequestPayload(profile);
    expect(payload).toEqual({
      ventilationSchedule: [10],
    });
    expect('indoorPlants' in payload).toBe(false);
    expect('hasAirPurifier' in payload).toBe(false);
  });

  it('does not transmit extraneous profile attributes', () => {
    const dirtyProfile = {
      ventilationSchedule: [8],
      indoorPlants: 2,
      extraSensitiveData: 'secret',
      medicalCondition: 'asthma',
    } as unknown as HouseholdProfile;

    const payload = buildPlanRequestPayload(dirtyProfile);
    expect(payload).toEqual({
      ventilationSchedule: [8],
      indoorPlants: 2,
    });
    expect((payload as unknown as Record<string, unknown>).extraSensitiveData).toBeUndefined();
    expect((payload as unknown as Record<string, unknown>).medicalCondition).toBeUndefined();
  });
});

describe('requestHouseholdPlan', () => {
  const samplePayload: PlanRequestPayload = {
    ventilationSchedule: [7, 19],
    indoorPlants: 2,
    hasAirPurifier: true,
  };

  const samplePlan: GeminiPlanResponse = {
    recommendations: [
      {
        action: 'Check outdoor AQI before ventilating',
        description: 'Ensure outdoor air is clean before opening windows.',
        confidence: 'medium',
      },
    ],
    notes: 'Personalized advisory active.',
  };

  it('handles successful AI-generated recommendations (isFallback: false)', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        ok: true,
        isFallback: false,
        plan: samplePlan,
      }),
    });

    const result = await requestHouseholdPlan(samplePayload, mockFetch as unknown as typeof fetch);

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.isFallback).toBe(false);
      expect(result.plan).toEqual(samplePlan);
    }

    expect(mockFetch).toHaveBeenCalledWith(
      '/api/gemini/plan',
      expect.objectContaining({
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(samplePayload),
      })
    );
  });

  it('handles fallback recommendations (isFallback: true)', async () => {
    const fallbackPlan: GeminiPlanResponse = {
      recommendations: [
        {
          action: 'Operate indoor air filtration',
          description: 'Standard guidance description.',
          confidence: 'low',
        },
      ],
      notes: 'AI planning unavailable.',
    };

    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        ok: true,
        isFallback: true,
        plan: fallbackPlan,
      }),
    });

    const result = await requestHouseholdPlan(samplePayload, mockFetch as unknown as typeof fetch);

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.isFallback).toBe(true);
      expect(result.plan).toEqual(fallbackPlan);
    }
  });

  it('handles 403 consent rejection gracefully', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 403,
      json: async () => ({ error: 'Consent required' }),
    });

    const result = await requestHouseholdPlan(samplePayload, mockFetch as unknown as typeof fetch);

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.errorType).toBe('CONSENT_REQUIRED');
      expect(result.message).toMatch(/consent is required/i);
    }
  });

  it('handles 429 rate limit exceeded gracefully', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 429,
      json: async () => ({ error: 'Rate limit exceeded' }),
    });

    const result = await requestHouseholdPlan(samplePayload, mockFetch as unknown as typeof fetch);

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.errorType).toBe('RATE_LIMITED');
      expect(result.message).toMatch(/too many requests/i);
    }
  });

  it('handles 400 bad request gracefully', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 400,
      json: async () => ({ error: 'Invalid payload' }),
    });

    const result = await requestHouseholdPlan(samplePayload, mockFetch as unknown as typeof fetch);

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.errorType).toBe('BAD_REQUEST');
      expect(result.message).toMatch(/unable to process household settings/i);
    }
  });

  it('handles 500 server error without exposing server internals', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 500,
      json: async () => ({ error: 'Database connection failed at internal-host:5432' }),
    });

    const result = await requestHouseholdPlan(samplePayload, mockFetch as unknown as typeof fetch);

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.errorType).toBe('SERVER_ERROR');
      expect(result.message).not.toContain('Database connection');
      expect(result.message).toMatch(/unable to generate recommendations/i);
    }
  });

  it('handles network failure (fetch rejected) gracefully', async () => {
    const mockFetch = vi.fn().mockRejectedValue(new Error('Failed to fetch'));

    const result = await requestHouseholdPlan(samplePayload, mockFetch as unknown as typeof fetch);

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.errorType).toBe('NETWORK_ERROR');
      expect(result.message).toMatch(/network error/i);
    }
  });

  it('handles unexpected response body gracefully', async () => {
    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ unexpected: true }),
    });

    const result = await requestHouseholdPlan(samplePayload, mockFetch as unknown as typeof fetch);

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.errorType).toBe('SERVER_ERROR');
      expect(result.message).toMatch(/unexpected response/i);
    }
  });
});
