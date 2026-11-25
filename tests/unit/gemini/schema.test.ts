import { describe, it, expect } from 'vitest';
import {
  GeminiPlanResponseSchema,
  GeminiRecommendationSchema,
} from '@/lib/gemini/schema';

describe('GeminiPlanResponseSchema', () => {
  it('validates a valid response with recommendations and optional notes', () => {
    const validData = {
      recommendations: [
        {
          action: 'Keep windows closed',
          description: 'Outdoor PM2.5 levels are elevated; avoid natural ventilation until levels drop.',
          confidence: 'high',
        },
        {
          action: 'Run air purifier',
          description: 'Operate your purifier on medium or high in living spaces.',
          confidence: 'medium',
        },
      ],
      notes: 'Plan tailored based on current household configuration.',
    };

    const result = GeminiPlanResponseSchema.safeParse(validData);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.recommendations).toHaveLength(2);
      expect(result.data.notes).toBe(validData.notes);
    }
  });

  it('validates a valid response without optional notes', () => {
    const validData = {
      recommendations: [
        {
          action: 'Run air purifier',
          description: 'Operate purifier in continuous mode during daytime peak pollution.',
          confidence: 'low',
        },
      ],
    };

    const result = GeminiPlanResponseSchema.safeParse(validData);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.notes).toBeUndefined();
    }
  });

  it('allows empty recommendations list', () => {
    const validData = {
      recommendations: [],
    };

    const result = GeminiPlanResponseSchema.safeParse(validData);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.recommendations).toEqual([]);
    }
  });

  it('allows up to 3 recommendations', () => {
    const validData = {
      recommendations: [
        { action: 'Action 1', description: 'Desc 1', confidence: 'low' },
        { action: 'Action 2', description: 'Desc 2', confidence: 'medium' },
        { action: 'Action 3', description: 'Desc 3', confidence: 'high' },
      ],
    };

    const result = GeminiPlanResponseSchema.safeParse(validData);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.recommendations).toHaveLength(3);
    }
  });

  it('rejects more than 3 recommendations', () => {
    const invalidData = {
      recommendations: [
        { action: 'Action 1', description: 'Desc 1', confidence: 'low' },
        { action: 'Action 2', description: 'Desc 2', confidence: 'medium' },
        { action: 'Action 3', description: 'Desc 3', confidence: 'high' },
        { action: 'Action 4', description: 'Desc 4', confidence: 'low' },
      ],
    };

    const result = GeminiPlanResponseSchema.safeParse(invalidData);
    expect(result.success).toBe(false);
  });

  it('rejects invalid confidence values', () => {
    const invalidData = {
      recommendations: [
        {
          action: 'Action 1',
          description: 'Desc 1',
          confidence: 'very-high', // invalid
        },
      ],
    };

    const result = GeminiPlanResponseSchema.safeParse(invalidData);
    expect(result.success).toBe(false);
  });

  it('rejects missing required recommendation fields', () => {
    const missingAction = {
      recommendations: [
        {
          description: 'Desc 1',
          confidence: 'medium',
        },
      ],
    };
    expect(GeminiPlanResponseSchema.safeParse(missingAction).success).toBe(false);

    const missingDesc = {
      recommendations: [
        {
          action: 'Action 1',
          confidence: 'medium',
        },
      ],
    };
    expect(GeminiPlanResponseSchema.safeParse(missingDesc).success).toBe(false);

    const missingConfidence = {
      recommendations: [
        {
          action: 'Action 1',
          description: 'Desc 1',
        },
      ],
    };
    expect(GeminiPlanResponseSchema.safeParse(missingConfidence).success).toBe(false);

    const missingRecommendations = {
      notes: 'Some notes',
    };
    expect(GeminiPlanResponseSchema.safeParse(missingRecommendations).success).toBe(false);
  });

  it('rejects empty or whitespace-only action and description strings', () => {
    const emptyAction = {
      recommendations: [
        {
          action: '   ',
          description: 'Valid description',
          confidence: 'low',
        },
      ],
    };
    expect(GeminiPlanResponseSchema.safeParse(emptyAction).success).toBe(false);

    const emptyDesc = {
      recommendations: [
        {
          action: 'Valid action',
          description: '',
          confidence: 'low',
        },
      ],
    };
    expect(GeminiPlanResponseSchema.safeParse(emptyDesc).success).toBe(false);
  });

  it('rejects unknown fields on recommendation object and root object', () => {
    const unknownRootField = {
      recommendations: [],
      extraRootField: 'not allowed',
    };
    expect(GeminiPlanResponseSchema.safeParse(unknownRootField).success).toBe(false);

    const unknownRecField = {
      recommendations: [
        {
          action: 'Action 1',
          description: 'Desc 1',
          confidence: 'medium',
          extraProperty: 'not allowed',
        },
      ],
    };
    expect(GeminiPlanResponseSchema.safeParse(unknownRecField).success).toBe(false);
  });

  it('rejects oversized strings for action, description, and notes', () => {
    const oversizedAction = {
      recommendations: [
        {
          action: 'a'.repeat(101),
          description: 'Desc 1',
          confidence: 'low',
        },
      ],
    };
    expect(GeminiPlanResponseSchema.safeParse(oversizedAction).success).toBe(false);

    const oversizedDesc = {
      recommendations: [
        {
          action: 'Action 1',
          description: 'd'.repeat(301),
          confidence: 'low',
        },
      ],
    };
    expect(GeminiPlanResponseSchema.safeParse(oversizedDesc).success).toBe(false);

    const oversizedNotes = {
      recommendations: [],
      notes: 'n'.repeat(501),
    };
    expect(GeminiPlanResponseSchema.safeParse(oversizedNotes).success).toBe(false);
  });
});
