import "server-only";
import { DateTime } from "luxon";
import { refreshAvailability } from "@/server/availability";
import { weeklyDates } from "@/domain/weekly-schedule";
import { listActiveSessions, listOccurrencesStartingSoon, countFutureOccurrences } from "@/server/queries/sessions";
import { getConnectionPair } from "@/server/queries/connections";
import { listChaburaMemberIds } from "@/server/queries/chaburas";
import { listWeeklyMatches } from "@/server/queries/matches";
import { notify } from "@/server/notify";
import { addScheduledDates } from "@/server/occurrences";

export async function topUpOccurrences() {
  const now = new Date();
  let created = 0;
  for (const series of await listActiveSessions()) {
    if (!series.rrule || !series.dtstart) continue;
    if (await countFutureOccurrences(series.id, now) >= 10) continue;
    const dates = weeklyDates(series.rrule, series.dtstart, series.timezone ?? "UTC", now);
    created += await addScheduledDates(series, dates);
  }
  return created;
}

export async function remindLearners() {
  const now = DateTime.utc();
  const upcoming = await listOccurrencesStartingSoon(
    now.minus({minutes: 5}).toJSDate(), now.plus({minutes: 15}).toJSDate(),
  );
  let created = 0;
  for (const { session, occurrence } of upcoming) {
    let recipients: string[] = [];
    if (session.chavrutaPairId) {
      const pair = await getConnectionPair(session.chavrutaPairId);
      if (pair?.status === "accepted") recipients = [pair.requesterId, pair.addresseeId];
    } else if (session.chaburaId) recipients = await listChaburaMemberIds(session.chaburaId);
    const type = occurrence.startsAt.getTime() <= now.toMillis()
      ? "session_starting_now" : "session_starting_soon";
    const payload = {
      occurrenceId: occurrence.id, sessionId: session.id,
      title: session.title, startsAt: occurrence.startsAt.toISOString(),
    };
    for (const userId of recipients) {
      if (await notify({ userId, type, payload }, occurrence.id + payload.startsAt)) created++;
    }
  }
  return created;
}

export async function weeklyMatchDigest() {
  await refreshAvailability();
  const week = DateTime.utc().startOf("week").toISODate()!;
  let created = 0;
  for (const { id, count } of await listWeeklyMatches()) {
    if (await notify({ userId: id, type: "match_found", payload: { count } }, week)) created++;
  }
  return created;
}
