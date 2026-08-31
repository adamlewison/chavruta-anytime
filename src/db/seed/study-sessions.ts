import { RRule } from "rrule";
import { DB } from "@/db";
import {
  learningSessions,
  sessionOccurrences,
  sessionParticipants,
  sessionOccurrenceParticipants,
} from "../schema";
import { daysAgo, daysFromNow } from "./util";
import type { SeededCommunity } from "./community";

/** Seeds learning sessions, their occurrences, and participants. */
export async function seedStudySessions(d: DB, community: SeededCommunity) {
  const { subjectBySlug } = community;
  const { avi, sarah, rivka, moshe, daniel, leah, chana } = community.users;
  const { aviDanielConnection, sarahRivkaConnection } = community.connections;
  const { avotChabura } = community.chaburas;

  // A 1:1 chavruta session (Avi & Daniel, Daf Yomi) — weekly, ongoing.
  const [avidanielSession] = await d
    .insert(learningSessions)
    .values({
      type: "chavruta",
      chavrutaPairId: aviDanielConnection.id,
      subjectId: subjectBySlug.get("daf-yomi")!.id,
      title: "Daf Yomi with Daniel",
      rrule: new RRule({ freq: RRule.WEEKLY, byweekday: [RRule.TU] }).toString(),
      dtstart: daysAgo(21, 20, 0),
      durationMin: 45,
      timezone: "America/New_York",
      status: "active",
      createdById: avi.id,
    })
    .returning({ id: learningSessions.id });

  // A 1:1 chavruta session (Sarah & Rivka, Gemara Berachot) — weekly.
  const [sarahRivkaSession] = await d
    .insert(learningSessions)
    .values({
      type: "chavruta",
      chavrutaPairId: sarahRivkaConnection.id,
      subjectId: subjectBySlug.get("gemara-berachot")!.id,
      title: "Gemara Berachot with Rivka",
      rrule: new RRule({ freq: RRule.WEEKLY, byweekday: [RRule.TH] }).toString(),
      dtstart: daysAgo(14, 7, 0),
      durationMin: 60,
      timezone: "Europe/London",
      status: "active",
      createdById: sarah.id,
    })
    .returning({ id: learningSessions.id });

  // A chabura session (Tuesday Night Pirkei Avot) — weekly.
  const [avotSession] = await d
    .insert(learningSessions)
    .values({
      type: "chabura",
      chaburaId: avotChabura.id,
      subjectId: subjectBySlug.get("mishna")!.id,
      title: "Pirkei Avot Group Learning",
      rrule: new RRule({ freq: RRule.WEEKLY, byweekday: [RRule.TU] }).toString(),
      dtstart: daysAgo(28, 20, 30),
      durationMin: 60,
      timezone: "America/Chicago",
      status: "active",
      createdById: moshe.id,
    })
    .returning({ id: learningSessions.id });

  await d.insert(sessionParticipants).values([
    { sessionId: avidanielSession.id, userId: avi.id, role: "creator" },
    { sessionId: avidanielSession.id, userId: daniel.id, role: "partner" },
    { sessionId: sarahRivkaSession.id, userId: sarah.id, role: "creator" },
    { sessionId: sarahRivkaSession.id, userId: rivka.id, role: "partner" },
    { sessionId: avotSession.id, userId: moshe.id, role: "creator" },
    { sessionId: avotSession.id, userId: leah.id, role: "participant" },
    { sessionId: avotSession.id, userId: chana.id, role: "participant" },
  ]);

  // Occurrences: a couple completed in the past, one happening soon.
  const insertedOccurrences = await d
    .insert(sessionOccurrences)
    .values([
      {
        sessionId: avidanielSession.id,
        startsAt: daysAgo(14, 20, 0),
        endsAt: daysAgo(14, 20, 45),
        status: "completed",
        actualStartedAt: daysAgo(14, 20, 2),
        actualEndedAt: daysAgo(14, 20, 44),
        actualDurationMin: 42,
        completedAt: daysAgo(14, 20, 44),
      },
      {
        sessionId: avidanielSession.id,
        startsAt: daysAgo(7, 20, 0),
        endsAt: daysAgo(7, 20, 45),
        status: "completed",
        actualStartedAt: daysAgo(7, 20, 0),
        actualEndedAt: daysAgo(7, 20, 45),
        actualDurationMin: 45,
        completedAt: daysAgo(7, 20, 45),
      },
      {
        sessionId: avidanielSession.id,
        startsAt: daysFromNow(2, 20, 0),
        endsAt: daysFromNow(2, 20, 45),
        status: "scheduled",
      },
      {
        sessionId: sarahRivkaSession.id,
        startsAt: daysAgo(7, 7, 0),
        endsAt: daysAgo(7, 8, 0),
        status: "completed",
        actualStartedAt: daysAgo(7, 7, 0),
        actualEndedAt: daysAgo(7, 8, 0),
        actualDurationMin: 60,
        completedAt: daysAgo(7, 8, 0),
      },
      {
        sessionId: sarahRivkaSession.id,
        startsAt: daysFromNow(4, 7, 0),
        endsAt: daysFromNow(4, 8, 0),
        status: "scheduled",
      },
      {
        sessionId: avotSession.id,
        startsAt: daysAgo(7, 20, 30),
        endsAt: daysAgo(7, 21, 30),
        status: "completed",
        actualStartedAt: daysAgo(7, 20, 30),
        actualEndedAt: daysAgo(7, 21, 28),
        actualDurationMin: 58,
        completedAt: daysAgo(7, 21, 28),
      },
      {
        sessionId: avotSession.id,
        startsAt: daysFromNow(3, 20, 30),
        endsAt: daysFromNow(3, 21, 30),
        status: "scheduled",
      },
    ])
    .returning({
      id: sessionOccurrences.id,
      sessionId: sessionOccurrences.sessionId,
      status: sessionOccurrences.status,
    });

  const avotUpcoming = insertedOccurrences.find(
    (o) => o.sessionId === avotSession.id && o.status === "scheduled",
  )!;
  const avotCompleted = insertedOccurrences.find(
    (o) => o.sessionId === avotSession.id && o.status === "completed",
  )!;

  await d.insert(sessionOccurrenceParticipants).values([
    { occurrenceId: avotCompleted.id, userId: moshe.id, status: "attended", minutesAttended: 58 },
    { occurrenceId: avotCompleted.id, userId: leah.id, status: "attended", minutesAttended: 55 },
    { occurrenceId: avotCompleted.id, userId: chana.id, status: "missed" },
    { occurrenceId: avotUpcoming.id, userId: moshe.id, status: "accepted" },
    { occurrenceId: avotUpcoming.id, userId: leah.id, status: "accepted" },
    { occurrenceId: avotUpcoming.id, userId: chana.id, status: "invited" },
  ]);

  return {
    sessions: { avidanielSession, sarahRivkaSession, avotSession },
    occurrences: insertedOccurrences,
  };
}

export type SeededStudySessions = Awaited<ReturnType<typeof seedStudySessions>>;
