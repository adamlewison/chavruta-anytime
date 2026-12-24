import { it, expect } from "vitest";
import { weeklyDates } from "./weekly-schedule";

it("keeps Monday evening in New York on Monday across DST and UTC midnight", () => {
  const start = new Date("2026-03-03T02:00:00Z");
  const dates = weeklyDates("RRULE:FREQ=WEEKLY;BYDAY=MO", start, "America/New_York", start, 2);
  expect(dates.map(d=>d.toISOString())).toEqual(["2026-03-03T02:00:00.000Z", "2026-03-10T01:00:00.000Z"]);
});
it("expands from now for an older series", () => {
  const dates = weeklyDates("FREQ=WEEKLY;BYDAY=TH",new Date("2020-01-02T07:00Z"),"Europe/London",new Date("2026-12-24T07:01Z"),1);
  expect(dates[0].toISOString()).toBe("2026-12-31T07:00:00.000Z");
});
