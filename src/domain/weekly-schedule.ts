import { DateTime } from "luxon";
import { RRule } from "rrule";

// Weekdays belong to the organizer's calendar. Resolve each date separately
// so that a recurring evening session keeps its hour when offsets change.
export function weeklyDates(
  rule: string,
  start: Date,
  zone: string,
  after: Date,
  count = 12,
) {
  const options = RRule.fromString(rule).options;
  const days = options.byweekday;
  if (options.freq !== RRule.WEEKLY || !days?.length || options.interval !== 1)
    return [];
  const original = DateTime.fromJSDate(start, { zone });
  const floor = DateTime.fromJSDate(after, { zone });
  if (!original.isValid || !floor.isValid) return [];
  const first = DateTime.max(original, floor).startOf("day");
  const result: Date[] = [];
  for (let i = 0; result.length < count && i <= count * 7 + 7; i++) {
    const day = first.plus({ days: i });
    if (!days.includes(day.weekday - 1)) continue;
    const slot = day.set({ hour: original.hour, minute: original.minute });
    if (slot >= original && slot >= floor && slot.hour === original.hour)
      result.push(slot.toJSDate());
  }
  return result;
}
