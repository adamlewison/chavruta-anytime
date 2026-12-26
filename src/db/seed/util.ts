import { createHash } from "node:crypto";
import { DateTime } from "luxon";
import { createEmptyBitmap, setBit } from "@/domain/availability";
import { bitmapToString, computeUtcString } from "@/domain/study-availability";

/**
 * Stable UUID for a seed key, so ids (and therefore URLs like
 * /sessions/<id>) survive a reseed. `seedId("user:sarah")` is the same on
 * every machine and every run.
 */
export function seedId(key: string): string {
  const hex = createHash("sha256").update("chavruta-seed/" + key).digest("hex");
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    "4" + hex.slice(13, 16),
    "8" + hex.slice(17, 20),
    hex.slice(20, 32),
  ].join("-");
}

/** Weekdays as the availability bitmap counts them: Sunday = 0. */
export const SUN = 0, MON = 1, TUE = 2, WED = 3, THU = 4, FRI = 5, SAT = 6;

/** A weekly window in the person's own time zone, e.g. Mon+Wed 20:00–21:30. */
export type Window = { days: number[]; from: string; to: string };

/**
 * Builds availability exactly the way onboarding does: a local bitmap, plus
 * the UTC string the matcher compares, converted by the app's own domain code.
 */
export function availability(windows: Window[], zone: string) {
  const local = createEmptyBitmap();
  for (const { days, from, to } of windows) {
    for (const day of days) {
      for (let slot = toSlot(from); slot < toSlot(to); slot++) setBit(local, day * 48 + slot);
    }
  }
  return {
    bitmap: Buffer.from(local),
    local: bitmapToString(local),
    utc: computeUtcString(local, zone),
  };
}

function toSlot(time: string) {
  const [hour, minute] = time.split(":").map(Number);
  return hour * 2 + (minute >= 30 ? 1 : 0);
}

/** Now, minus `days`, at a wall-clock time in `zone` (default: same time as now). */
export function daysAgo(days: number, zone = "UTC", time?: string) {
  return at(DateTime.now().setZone(zone).minus({ days }), time);
}

export function minutesFromNow(minutes: number) {
  return DateTime.now().plus({ minutes }).startOf("minute").toJSDate();
}

function at(day: DateTime, time?: string) {
  if (!time) return day.toJSDate();
  const [hour, minute] = time.split(":").map(Number);
  return day.set({ hour, minute, second: 0, millisecond: 0 }).toJSDate();
}
