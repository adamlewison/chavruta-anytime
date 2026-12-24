import { overlap, bitwiseOr, createEmptyBitmap, popcountHours, bitwiseAnd, bitwiseNot } from "@/domain/availability";
import { getUserTimezone } from "@/server/queries/users";
import { localStudyTimes, stringToBitmap } from "@/domain/study-availability";
import { db } from "@/db";
import { users, studyProfiles, subjects } from "@/db/schema";
import { and, eq, inArray } from "drizzle-orm";

/** A user's public profile fields plus their raw availability bitmap, for the profile page. */
export async function getPublicProfileWithAvailability(userId: string) {
  const [row] = await db()
    .select({
      id: users.id,
      name: users.name,
      image: users.image,
      bio: users.bio,
      country: users.country,
      timezone: users.timezone,
      languages: users.languages,
      availability: users.availability,
    })
    .from(users)
    .where(and(eq(users.id, userId), eq(users.profileVisible, true)));
  return row ?? null;
}

/** A user's subjects with Hebrew names, for the profile page's interests list. */
export async function listUserSubjectsWithHebrew(userId: string) {
  return db()
    .select({
      name: subjects.name,
      hebrewName: subjects.hebrewName,
    })
    .from(studyProfiles)
    .innerJoin(subjects, eq(studyProfiles.subjectId, subjects.id))
    .where(and(eq(studyProfiles.userId, userId), eq(studyProfiles.active, true)));
}

export async function getSharedAvailability(viewerId: string, otherId: string) {
  const rows = await db().select({
    userId: studyProfiles.userId, subjectId: studyProfiles.subjectId,
    bits: studyProfiles.availabilityUtc,
  }).from(studyProfiles).where(and(
    inArray(studyProfiles.userId, [viewerId, otherId]), eq(studyProfiles.active, true),
  ));
  let strictMask = createEmptyBitmap();
  let nearMask = createEmptyBitmap();
  for (const mine of rows.filter(r => r.userId === viewerId)) {
    for (const other of rows.filter(r => r.userId === otherId && r.subjectId === mine.subjectId)) {
      const pair = overlap(stringToBitmap(mine.bits), stringToBitmap(other.bits));
      strictMask = bitwiseOr(strictMask, pair.strictMask);
      nearMask = bitwiseOr(nearMask, pair.nearMask);
    }
  }
  nearMask = bitwiseAnd(nearMask, bitwiseNot(strictMask));
  const zone = await getUserTimezone(viewerId) ?? "UTC";
  return { zone, strictMask: localStudyTimes(strictMask, zone), nearMask: localStudyTimes(nearMask, zone), exactHours: popcountHours(strictMask), nearHours: popcountHours(nearMask) };
}
