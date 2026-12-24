import "server-only";
import { db } from "@/db";
import { eq } from "drizzle-orm";
import { studyProfiles, users } from "@/db/schema";
import { computeUtcString, stringToBitmap } from "@/domain/study-availability";

// Local selections are the source of truth. Recompute on zone changes and
// at the weekly boundary to account for daylight saving transitions.
export async function refreshAvailability(userId?: string) {
  const rows = await db().select({
    id: studyProfiles.id, local: studyProfiles.availabilityLocal,
    utc: studyProfiles.availabilityUtc, timezone: users.timezone,
  }).from(studyProfiles).innerJoin(users, eq(studyProfiles.userId, users.id))
    .where(userId ? eq(users.id, userId) : undefined);
  for (const row of rows) {
    const utc = computeUtcString(stringToBitmap(row.local), row.timezone ?? "UTC");
    if (row.utc !== utc) {
      await db().update(studyProfiles).set({availabilityUtc: utc}).where(eq(studyProfiles.id, row.id));
    }
  }
}
