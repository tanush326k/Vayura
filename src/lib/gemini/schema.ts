import { z } from 'zod';

/**
 * Strict schema for individual Gemini recommendations.
 * - action: non-empty string, max 100 characters.
 * - description: non-empty string, max 300 characters.
 * - confidence: exactly 'low', 'medium', or 'high'.
 * - Unknown fields rejected.
 */
export const GeminiRecommendationSchema = z
  .object({
    action: z.string().trim().min(1, 'Action must not be empty').max(100, 'Action cannot exceed 100 characters'),
    description: z.string().trim().min(1, 'Description must not be empty').max(300, 'Description cannot exceed 300 characters'),
    confidence: z.enum(['low', 'medium', 'high']),
  })
  .strict();

export type GeminiRecommendation = z.infer<typeof GeminiRecommendationSchema>;

/**
 * Strict runtime schema for the Gemini action planner response.
 * - recommendations: array of 0 to 3 recommendations.
 * - notes: optional string, max 500 characters.
 * - Unknown fields rejected.
 */
export const GeminiPlanResponseSchema = z
  .object({
    recommendations: z
      .array(GeminiRecommendationSchema)
      .max(3, 'At most 3 recommendations are allowed'),
    notes: z.string().trim().max(500, 'Notes cannot exceed 500 characters').optional(),
  })
  .strict();

export type GeminiPlanResponse = z.infer<typeof GeminiPlanResponseSchema>;
