"use server";

import { auth } from "@/server/auth";
import { db } from "@/db";
import { learningSessions, sessionOccurrences } from "@/db/schema";
import { eq } from "drizzle-orm";
import { saveOccurrenceNotesSchema } from "@/domain/schemas/sessions";
import { firstError } from "@/domain/schemas/common";

export async function saveOccurrenceNotes(
  occurrenceId: string,
  notes: string,
): Promise<{ success: boolean; error?: string }> {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return { success: false, error: "Not authenticated" };
    }

    const parsed = saveOccurrenceNotesSchema.safeParse({ occurrenceId, notes });
    if (!parsed.success) return { success: false, error: firstError(parsed.error) };

    const [occ] = await db()
      .select({
        sessionId: sessionOccurrences.sessionId,
        startsAt: sessionOccurrences.startsAt,
      })
      .from(sessionOccurrences)
      .where(eq(sessionOccurrences.id, occurrenceId));

    if (!occ) return { success: false, error: "Occurrence not found" };

    // Notes editable for 7 days after the session starts
    const sevenDaysAfter = new Date(
      occ.startsAt.getTime() + 7 * 24 * 60 * 60 * 1000,
    );
    if (new Date() > sevenDaysAfter) {
      return {
        success: false,
        error: "Notes can only be edited within 7 days of the session",
      };
    }

    const [ls] = await db()
      .select({ createdById: learningSessions.createdById })
      .from(learningSessions)
      .where(eq(learningSessions.id, occ.sessionId));

    if (!ls) return { success: false, error: "Session not found" };
    if (ls.createdById !== session.user.id) {
      return { success: false, error: "Not authorized" };
    }

    await db()
      .update(sessionOccurrences)
      .set({ notes: notes.trim() || null })
      .where(eq(sessionOccurrences.id, occurrenceId));

    return { success: true };
  } catch (error) {
    console.error("saveOccurrenceNotes error:", error);
    return { success: false, error: "Failed to save notes" };
  }
}
