import { z } from 'zod';

export const ConsentSchema = z.object({
  consentGiven: z.boolean(),
});

export type Consent = z.infer<typeof ConsentSchema>;
