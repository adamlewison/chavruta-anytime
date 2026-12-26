import { DateTime } from "luxon";
import { RRule, type Weekday } from "rrule";
import type { DB } from "@/db";
import {
  learningSessions, sessionOccurrences, sessionParticipants, sessionOccurrenceParticipants, subjects,
} from "@/db/schema";
import { weeklyDates } from "@/domain/weekly-schedule";
import { CHABURAS, chaburaId, connectionId, userId } from "./community";
import { minutesFromNow, seedId } from "./util";

type Series = {
  key: string;
  title: string;
  subject: string;
  zone: string;
  durationMin: number;
  /** Chavruta: [creator, partner]. Chabura: the chabura slug; its rosh creates it. */
  pair?: [string, string];
  chabura?: string;
  days: Weekday[];
  /** Local start time, or "soon": the next occurrence is 5 minutes from now, on today's weekday (`days` is ignored). */
  time: string | "soon";
  weeksOfHistory: number;
  status?: "active" | "paused";
  /** Past occurrences (counted back from the latest) that nobody turned up to. */
  missed?: number[];
  /** Upcoming occurrences (counted from the next) that were called off. */
  cancelled?: number[];
  /** Members (by key) who skipped the most recent past occurrence. */
  skippedLast?: string[];
  notes: string[];
};

export const sessionId = (key: string) => seedId("session:" + key);

export const SERIES: Series[] = [
  {
    key: "sarah-rivka", title: "Gemara Berachot with Rivka", subject: "gemara-berachot",
    pair: ["sarah", "rivka"], zone: "Europe/London", time: "soon", days: [], durationMin: 60,
    weeksOfHistory: 8, missed: [3],
    notes: [
      "Finished 9a. Next time: the machlokes about reading Shema at night.",
      "Slow week, mostly Rashi on 8b. Worth reviewing Tosafos before next time.",
      "Great back-and-forth on the bracha for mixed foods.",
    ],
  },
  {
    key: "avi-daniel", title: "Daf Yomi with Daniel", subject: "daf-yomi",
    pair: ["avi", "daniel"], zone: "America/New_York", time: "20:00", days: [RRule.TU, RRule.TH],
    durationMin: 45, weeksOfHistory: 6, missed: [1], cancelled: [1],
    notes: ["Covered the whole daf, finally.", "Got stuck on the second sugya; picking it up next time."],
  },
  {
    key: "avot", title: "Pirkei Avot Group Learning", subject: "mishna",
    chabura: "tuesday-night-avot", zone: "America/Chicago", time: "20:30", days: [RRule.TU],
    durationMin: 60, weeksOfHistory: 6, skippedLast: ["chana"],
    notes: ["Chapter 2, mishnayos 1–4. Good discussion on 'know what to answer'.", "Started chapter 3."],
  },
  {
    key: "daf-crew", title: "Sunday Daf Review", subject: "daf-yomi",
    chabura: "daf-yomi-crew", zone: "America/New_York", time: "09:30", days: [RRule.SU],
    durationMin: 45, weeksOfHistory: 4, notes: ["Reviewed the week's dapim."],
  },
  {
    key: "yosef-eli", title: "Chumash with Rashi", subject: "chumash-rashi",
    pair: ["eli", "yosef"], zone: "Asia/Jerusalem", time: "21:00", days: [RRule.SU],
    durationMin: 45, weeksOfHistory: 5, status: "paused", notes: ["Bereishis ch. 12 with Rashi."],
  },
];

export async function seedStudySessions(d: DB) {
  const subjectRows = await d.select({ id: subjects.id, slug: subjects.slug }).from(subjects);
  const subjectId = new Map(subjectRows.map((s) => [s.slug, s.id]));
  for (const series of SERIES) await seedSeries(d, series, subjectId.get(series.subject)!);
}

async function seedSeries(d: DB, s: Series, subjectId: string) {
  const { dtstart, rrule, days } = schedule(s);
  const members = membersOf(s);
  const id = sessionId(s.key);
  await d.insert(learningSessions).values({
    id, type: s.pair ? "chavruta" : "chabura", subjectId, title: s.title,
    chavrutaPairId: s.pair && connectionId(...s.pair),
    chaburaId: s.chabura && chaburaId(s.chabura),
    rrule, dtstart, durationMin: s.durationMin, timezone: s.zone,
    status: s.status ?? "active", createdById: userId(members[0].key), createdAt: dtstart,
  });
  await d.insert(sessionParticipants).values(
    members.map((m) => ({ sessionId: id, userId: userId(m.key), role: m.role })),
  );

  const now = Date.now();
  const dates = weeklyDates(rrule, dtstart, s.zone, dtstart, (s.weeksOfHistory + 6) * days.length);
  const past = dates.filter((date) => date.getTime() + s.durationMin * 60000 < now).reverse();
  const future = dates.filter((date) => date.getTime() >= now).slice(0, 6);
  const occurrences = [
    ...past.map((startsAt, i) => occurrence(s, startsAt, s.missed?.includes(i) ? "missed" : "completed", i)),
    ...future.map((startsAt, i) => occurrence(s, startsAt, s.cancelled?.includes(i) ? "cancelled" : "scheduled", i)),
  ];
  await d.insert(sessionOccurrences).values(occurrences);
  await d.insert(sessionOccurrenceParticipants).values(occurrences.flatMap((o, i) =>
    members.map((m) => attendance(o, m.key, i === 0 && s.skippedLast?.includes(m.key))),
  ));
}

/** The weekly rule and a first date far enough back to have `weeksOfHistory`. */
function schedule(s: Series) {
  if (s.time !== "soon") {
    const [hour, minute] = s.time.split(":").map(Number);
    const start = DateTime.now().setZone(s.zone).minus({ weeks: s.weeksOfHistory })
      .set({ hour, minute, second: 0, millisecond: 0 });
    return { dtstart: start.toJSDate(), days: s.days, rrule: weekly(s.days) };
  }
  // The next occurrence starts 5 minutes from now, inside the 10-minute join
  // window and the reminder job's window, so "Join Call" works straight away.
  const next = DateTime.fromJSDate(minutesFromNow(5), { zone: s.zone });
  const days = [[RRule.MO, RRule.TU, RRule.WE, RRule.TH, RRule.FR, RRule.SA, RRule.SU][next.weekday - 1]];
  return { dtstart: next.minus({ weeks: s.weeksOfHistory }).toJSDate(), days, rrule: weekly(days) };
}

const weekly = (byweekday: Weekday[]) => new RRule({ freq: RRule.WEEKLY, byweekday }).toString();

function membersOf(s: Series) {
  if (s.pair) return [{ key: s.pair[0], role: "creator" }, { key: s.pair[1], role: "participant" }];
  const chabura = CHABURAS.find((c) => c.slug === s.chabura)!;
  return chabura.members
    .filter(([, role]) => role !== "pending")
    .map(([key, role]) => ({ key, role: role === "rosh" ? "creator" : role }));
}

type Occurrence = typeof sessionOccurrences.$inferInsert & { id: string; startsAt: Date };

function occurrence(s: Series, startsAt: Date, status: Occurrence["status"], index: number): Occurrence {
  const endsAt = new Date(startsAt.getTime() + s.durationMin * 60000);
  const base = { id: seedId(`occurrence:${s.key}:${startsAt.toISOString()}`), sessionId: sessionId(s.key), startsAt, endsAt, status };
  if (status !== "completed") return base;
  const started = new Date(startsAt.getTime() + (index % 3) * 60000);
  const minutes = s.durationMin - (index % 4);
  return {
    ...base,
    actualStartedAt: started,
    actualEndedAt: new Date(started.getTime() + minutes * 60000),
    actualDurationMin: minutes,
    completedAt: new Date(started.getTime() + minutes * 60000),
    notes: index < s.notes.length ? s.notes[index] : null,
  };
}

function attendance(o: Occurrence, key: string, skipped?: boolean) {
  const row = { occurrenceId: o.id, userId: userId(key) };
  if (o.status === "scheduled") return { ...row, status: "invited" as const };
  if (o.status === "cancelled") return { ...row, status: "cancelled" as const };
  if (o.status === "missed" || skipped) return { ...row, status: "missed" as const };
  return { ...row, status: "attended" as const, joinedAt: o.actualStartedAt, leftAt: o.actualEndedAt, minutesAttended: o.actualDurationMin };
}
