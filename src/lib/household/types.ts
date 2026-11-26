import { z } from "zod";

export const HomeTypeSchema = z.enum(["apartment", "independent_house", "high_rise"]);
export const PurifierUsageSchema = z.enum(["continuous", "night_only", "peak_hours", "none"]);
export const WindowAccessSchema = z.enum(["cross_ventilation", "single_side", "sealed_ac"]);
export const CookingMethodSchema = z.enum([
  "lpg_with_chimney",
  "lpg_no_chimney",
  "electric_induction",
  "solid_fuel",
]);
export const RoutineSchema = z.enum(["work_from_home", "daytime_commute", "mixed"]);
export const OutdoorActivityPrefSchema = z.enum(["morning", "evening", "indoor_focus"]);

export const HouseholdProfileSchema = z.object({
  ventilationSchedule: z.array(z.number().int().min(0).max(23)),
  indoorPlants: z.number().int().min(0).optional(),
  hasAirPurifier: z.boolean().optional(),
  homeType: HomeTypeSchema.optional(),
  purifierCount: z.number().int().min(0).max(10).optional(),
  purifierUsage: PurifierUsageSchema.optional(),
  windowAccess: WindowAccessSchema.optional(),
  hasChildren: z.boolean().optional(),
  hasOlderAdults: z.boolean().optional(),
  respiratorySensitivity: z.boolean().optional(),
  hasPets: z.boolean().optional(),
  cookingMethod: CookingMethodSchema.optional(),
  routine: RoutineSchema.optional(),
  outdoorActivityPref: OutdoorActivityPrefSchema.optional(),
});

export type HouseholdProfile = z.infer<typeof HouseholdProfileSchema>;
