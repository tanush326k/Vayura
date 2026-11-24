import { z } from "zod";

export const HouseholdProfileSchema = z.object({
  // Array of integer hours representing ventilation schedule (0‑23 inclusive)
  ventilationSchedule: z.array(z.number().int().min(0).max(23)),
  // Optional number of indoor plants; must be a non‑negative integer if provided
  indoorPlants: z.number().int().min(0).optional(),
  // Optional flag indicating whether an air purifier is present
  hasAirPurifier: z.boolean().optional(),
});

export type HouseholdProfile = z.infer<typeof HouseholdProfileSchema>;
