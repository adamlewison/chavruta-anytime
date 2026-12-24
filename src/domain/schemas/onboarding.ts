import { z } from "zod";
import { countryCode, optionalText, text, timezone, uuid } from "./common";

export const completeOnboardingSchema = z.object({
  name: text(100),
  bio: optionalText(280),
  image: z.string().max(2048).nullable(),
  gender: z.enum(["male", "female"]),
  country: countryCode,
  postCode: optionalText(20),
  languages: z.array(z.string().min(1).max(20)).min(1, "Select at least one language"),
  timezone,
  // Subject IDs only — proficiency levels are set later, not during onboarding.
  subjects: z.array(uuid).min(1, "Select at least one subject").max(100),
  availability: z
    .array(z.number().int().min(0).max(255))
    .length(42)
    .refine(a => a.some(Boolean), "Pick a study time to find a partner."),
});

export const identitySchema = completeOnboardingSchema.pick({ name: true, bio: true, image: true });
