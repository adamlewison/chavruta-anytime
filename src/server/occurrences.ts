import "server-only";
import { db } from "@/db";
import { learningSessions, sessionOccurrences, sessionParticipants, sessionOccurrenceParticipants } from "@/db/schema";
import { eq } from "drizzle-orm";

type Series = Pick<typeof learningSessions.$inferSelect, "id" | "durationMin" | "meetUrl">;

export async function addScheduledDates(series: Series, dates: Date[]) {
  if (!dates.length) return 0;
  const added = await db().insert(sessionOccurrences).values(dates.map(startsAt => ({
    sessionId: series.id,
    startsAt,
    endsAt: new Date(startsAt.getTime() + (series.durationMin ?? 60) * 60000),
    meetUrl: series.meetUrl,
  }))).onConflictDoNothing().returning({ id: sessionOccurrences.id });
  if (added.length) {
    const members = await db().select({ userId: sessionParticipants.userId })
      .from(sessionParticipants).where(eq(sessionParticipants.sessionId, series.id));
    if (members.length) await db().insert(sessionOccurrenceParticipants)
      .values(added.flatMap(({id}) => members.map(({userId}) => ({
        occurrenceId: id, userId, status: "invited" as const,
      })))).onConflictDoNothing();
  }
  return added.length;
}
