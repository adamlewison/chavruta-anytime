import { describe, it, expect } from "vitest";
import { readRanges, writeRanges } from "./time-ranges";
import { bitmapToString, stringToBitmap } from "./study-availability";

describe("weekly time ranges", () => {
  it("combines overlapping hours and groups days with the same hours", () => {
    const b = writeRanges([
      {days:[0,3],start:12,end:16}, {days:[0,3],start:15,end:17}, {days:[3],start:47,end:48},
    ]);
    expect(readRanges(b)).toEqual([{days:[0,3],start:12,end:17},{days:[3],start:47,end:48}]);
  });
  it("preserves every half hour in existing profiles", () => {
    for (const bits of ["0".repeat(336), "1".repeat(336), "101100".repeat(56), "1"+"0".repeat(334)+"1"]) {
      expect(bitmapToString(writeRanges(readRanges(stringToBitmap(bits))))).toBe(bits);
    }
  });
});
