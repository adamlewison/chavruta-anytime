import { createEmptyBitmap, getBit, setBit } from "./availability";

export type TimeRange = { days: number[]; start: number; end: number };

export function readRanges(bitmap: Uint8Array) {
  const groups = new Map<string, TimeRange>();
  for (let day = 0; day < 7; day++) {
    let slot = 0;
    while (slot < 48) {
      const start = slot;
      while (slot < 48 && getBit(bitmap, day * 48 + slot)) slot++;
      if (slot === start) {
        slot++;
        continue;
      }
      const key = start + "-" + slot;
      const row = groups.get(key) ?? { days: [], start, end: slot };
      row.days.push(day);
      groups.set(key, row);
    }
  }
  return Array.from(groups.values()).sort((a, b) => a.start - b.start);
}

export function writeRanges(rows: TimeRange[]) {
  const bitmap = createEmptyBitmap();
  for (const { days, start, end } of rows) {
    for (const day of days) {
      for (let i = start; i < end; i++) setBit(bitmap, day * 48 + i);
    }
  }
  return bitmap;
}

export function clockLabel(slot: number) {
  if (slot === 48) return "Midnight";
  const hour = Math.floor(slot / 2);
  return (
    (hour % 12 || 12) +
    (slot % 2 ? ":30" : ":00") +
    (hour >= 12 ? " PM" : " AM")
  );
}
