"use server";

import { auth } from "@/server/auth";
import { db } from "@/db";
import { users, studyProfiles, subjects } from "@/db/schema";
import { eq, inArray } from "drizzle-orm";
import { bitmapToString, computeUtcString } from "@/domain/study-availability";
import { identitySchema, completeOnboardingSchema } from "@/domain/schemas/onboarding";
import { firstError } from "@/domain/schemas/common";

export async function saveIdentityStep(data: {
  name: string;
  bio: string;
  image: string | null;
}): Promise<{ success: boolean; error?: string }> {
  try {
    const session = await auth();
    if (!session?.user?.id) return { success: false, error: "Not authenticated" };

    const identity = identitySchema.safeParse(data);
    if (!identity.success) return { success: false, error: firstError(identity.error) };
    await db()
      .update(users)
      .set({
        name: data.name.trim(),
        bio: data.bio,
        ...(data.image ? { image: data.image } : {}),
        updatedAt: new Date(),
      })
      .where(eq(users.id, session.user.id));

    return { success: true };
  } catch {
    return { success: false, error: "Failed to save" };
  }
}

export async function completeOnboarding(data: {
  name: string;
  bio: string;
  image: string | null;
  gender: "male" | "female";
  country: string;
  postCode: string;
  languages: string[];
  timezone: string;
  subjects: string[];
  availability: number[];
}): Promise<{ success: boolean; error?: string }> {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return { success: false, error: "Not authenticated" };
    }

    const parsed = completeOnboardingSchema.safeParse(data);
    if (!parsed.success) return { success: false, error: firstError(parsed.error) };

    const userId = session.user.id;

    const ids = [...new Set(parsed.data.subjects)];
    const options = await db().select({ id: subjects.id }).from(subjects)
      .where(inArray(subjects.id, ids));
    if (options.length !== ids.length) {
      return { success: false, error: "Please choose your subjects again." };
    }
    const bitmap = data.availability.length ? Uint8Array.from(data.availability) : new Uint8Array(42);
    const availabilityLocal = bitmapToString(bitmap);
    const availabilityUtc = computeUtcString(bitmap, data.timezone);
    const existing = await db().select({ id: studyProfiles.subjectId }).from(studyProfiles)
      .where(eq(studyProfiles.userId, userId));
    const missing = ids.filter(id => !existing.some(row => row.id === id));
    if (missing.length) {
      await db().insert(studyProfiles).values(missing.map(subjectId => ({
        userId, subjectId, availabilityLocal, availabilityUtc,
      })));
    }

    await db()
      .update(users)
      .set({
        name: data.name,
        bio: data.bio,
        image: data.image,
        gender: data.gender,
        country: data.country,
        postCode: data.postCode,
        languages: data.languages,
        timezone: data.timezone,
        availability: Buffer.from(bitmap),
        onboardedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId));

    return { success: true };
  } catch (error) {
    console.error("completeOnboarding error:", error);
    return { success: false, error: "Failed to complete onboarding" };
  }
}
