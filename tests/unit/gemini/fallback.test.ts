import { describe, it, expect } from 'vitest';
import { defaultGeminiFallback } from '@/lib/gemini/fallback';
import { GeminiPlanResponseSchema } from '@/lib/gemini/schema';

describe('defaultGeminiFallback', () => {
  it('returns an object compatible with GeminiPlanResponseSchema', () => {
    const fallback = defaultGeminiFallback();
    const parseResult = GeminiPlanResponseSchema.safeParse(fallback);

    expect(parseResult.success).toBe(true);
  });

  it('contains at most 3 recommendations', () => {
    const fallback = defaultGeminiFallback();

    expect(fallback.recommendations.length).toBeGreaterThan(0);
    expect(fallback.recommendations.length).toBeLessThanOrEqual(3);
  });

  it('assigns low confidence to all fallback recommendations', () => {
    const fallback = defaultGeminiFallback();

    for (const rec of fallback.recommendations) {
      expect(rec.confidence).toBe('low');
    }
  });

  it('clearly indicates in notes that AI planning is unavailable', () => {
    const fallback = defaultGeminiFallback();

    expect(fallback.notes).toBeDefined();
    expect(fallback.notes).toContain('temporarily unavailable');
  });

  it('returns strictly identical content across repeated calls (deterministic)', () => {
    const call1 = defaultGeminiFallback();
    const call2 = defaultGeminiFallback();

    expect(call1).toEqual(call2);
    expect(JSON.stringify(call1)).toBe(JSON.stringify(call2));
  });

  it('does not include unrecognized fields like fallback flag due to strict schema contract', () => {
    const fallback = defaultGeminiFallback();

    expect((fallback as any).fallback).toBeUndefined();

    // Verify that adding a fallback property would fail the strict schema
    const withFallbackFlag = {
      ...fallback,
      fallback: true,
    };
    const invalidResult = GeminiPlanResponseSchema.safeParse(withFallbackFlag);
    expect(invalidResult.success).toBe(false);
  });
});
