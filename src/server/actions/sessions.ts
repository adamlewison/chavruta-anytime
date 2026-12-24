"use server";

import { notify } from "@/server/notify";
import { auth } from "@/server/auth";
import { db } from "@/db";
import {
  learningSessions,
  sessionParticipants,
  connections,
  subjects,
  chaburaMembers,
  users,
} from "@/db/schema";
import { eq } from "drizzle-orm";
import { addScheduledDates } from "@/server/occurrences";
import { weeklyDates } from "@/domain/weekly-schedule";
import { createSessionSchema } from "@/domain/schemas/sessions";
import { firstError } from "@/domain/schemas/common";

/* ------------------------------------------------------------------ */
/*  Internal helpers                                                   */
/* ------------------------------------------------------------------ */

async function resolveSessionParticipants(
  type: "chavruta" | "chabura",
  chavrutaPairId: string | null | undefined,
  chaburaId: string | null | undefined,
  creatorId: string,
): Promise<{ userId: string; role: string }[]> {
  const participants: { userId: string; role: string }[] = [
    { userId: creatorId, role: "creator" },
  ];

  if (type === "chavruta" && chavrutaPairId) {
    const [conn] = await db()
      .select({
        status: connections.status,
        requesterId: connections.requesterId,
        addresseeId: connections.addresseeId,
      })
      .from(connections)
      .where(eq(connections.id, chavrutaPairId));
    if (conn?.status !== "accepted" || ![conn.requesterId, conn.addresseeId].includes(creatorId)) return [];
    {
      const otherId =
        conn.requesterId === creatorId ? conn.addresseeId : conn.requesterId;
      participants.push({ userId: otherId, role: "participant" });
    }
  } else if (type === "chabura" && chaburaId) {
    const members = await db()
      .select({ userId: chaburaMembers.userId, role: chaburaMembers.role })
      .from(chaburaMembers)
      .where(eq(chaburaMembers.chaburaId, chaburaId));
    if (!members.some(m => m.userId === creatorId && m.role === "rosh")) return [];
    for (const m of members) {
      if (m.userId !== creatorId && m.role !== "pending") {
        participants.push({ userId: m.userId, role: m.role });
      }
    }
  }

  return participants;
}

async function addSessionParticipants(
  sessionId: string,
  participants: { userId: string; role: string }[],
): Promise<void> {
  if (participants.length === 0) return;
  await db()
    .insert(sessionParticipants)
    .values(
      participants.map((p) => ({ sessionId, userId: p.userId, role: p.role })),
    )
    .onConflictDoNothing();
}

export async function createSession(data: {
  type: "chavruta" | "chabura";
  chavrutaPairId?: string;
  chaburaId?: string;
  subjectId: string;
  title: string;
  rrule: string;
  dtstart: string;
  durationMin: number;
  timezone: string;
}): Promise<{ success: boolean; sessionId?: string; error?: string }> {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return { success: false, error: "Not authenticated" };
    }

    const parsed = createSessionSchema.safeParse(data);
    if (!parsed.success) return { success: false, error: firstError(parsed.error) };

    const userId = session.user.id;
    data = parsed.data;
    const [subjectRow] = await db()
      .select({ id: subjects.id })
      .from(subjects)
      .where(eq(subjects.id, data.subjectId));

    if (!subjectRow) {
      return { success: false, error: "Invalid subject" };
    }

    // Resolve all participants (creator + partner/members)
    const participants = await resolveSessionParticipants(
      data.type,
      data.chavrutaPairId,
      data.chaburaId,
      userId,
    );

    if (!participants.length) return { success: false, error: "You cannot schedule for this group or connection." };

    const occurrences = weeklyDates(data.rrule, new Date(data.dtstart), data.timezone, new Date());
    if (!occurrences.length) return { success: false, error: "Choose a weekly schedule with a valid day and time." };

    // Insert learning session
    const [learningSession] = await db()
      .insert(learningSessions)
      .values({
        type: data.type,
        chavrutaPairId: data.chavrutaPairId ?? null,
        chaburaId: data.chaburaId ?? null,
        subjectId: subjectRow.id,
        title: data.title,
        rrule: data.rrule,
        dtstart: new Date(data.dtstart),
        durationMin: data.durationMin,
        timezone: data.timezone,
        status: "active",
        createdById: userId,
      })
      .returning();

    await addSessionParticipants(learningSession.id, participants);
    await addScheduledDates(learningSession, occurrences);

    // Get creator name for notification payloads
    const [creator] = await db()
      .select({ name: users.name })
      .from(users)
      .where(eq(users.id, userId));

    // Notify all non-creator participants
    for (const p of participants) {
      if (p.userId === userId) continue;
      await notify({
          userId: p.userId,
          type: "session_invite",
          payload: {
            sessionId: learningSession.id,
            title: data.title,
            fromUserId: userId,
            name: creator?.name ?? null,
          },
        });
    }

    return { success: true, sessionId: learningSession.id };
  } catch (error) {
    console.error("createSession error:", error);
    return { success: false, error: "Failed to create session" };
  }
}
