import {
  getBit,
  setBit,
  createEmptyBitmap,
  expandToUtcWeek,
  getNextSundayUtc,
} from "./availability";

export function bitmapToString(bitmap: Uint8Array): string {
  let s = "";
  for (let i = 0; i < 336; i++) s += getBit(bitmap, i) ? "1" : "0";
  return s;
}

export function stringToBitmap(s: string): Uint8Array {
  const bitmap = createEmptyBitmap();
  for (let i = 0; i < Math.min(s.length, 336); i++) {
    if (s[i] === "1") setBit(bitmap, i);
  }
  return bitmap;
}

export function computeUtcString(bitmap: Uint8Array, timezone: string): string {
  const utcBitmap = expandToUtcWeek(bitmap, timezone, getNextSundayUtc());
  return bitmapToString(utcBitmap);
}

export function localStudyTimes(utc: Uint8Array, zone: string) {
  const week = getNextSundayUtc();
  const local = createEmptyBitmap();
  for (let i = 0; i < 336; i++) {
    if (!getBit(utc, i)) continue;
    const time = week.plus({ minutes: i * 30 }).setZone(zone);
    setBit(local, (time.weekday % 7) * 48 + time.hour * 2 + Math.floor(time.minute / 30));
  }
  return local;
}
