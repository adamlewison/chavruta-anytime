export type AvailabilityWindow = { day: number; startSlot: number; slots: number };

// Morning (7-8:30am) and evening (8-9:30pm) windows on a few weekdays —
// reused as a reasonable default across seeded users.
export const DEFAULT_WINDOWS: AvailabilityWindow[] = [
  { day: 1, startSlot: 14, slots: 3 }, // Mon 7:00-8:30
  { day: 3, startSlot: 14, slots: 3 }, // Wed 7:00-8:30
  { day: 2, startSlot: 40, slots: 3 }, // Tue 20:00-21:30
  { day: 4, startSlot: 40, slots: 3 }, // Thu 20:00-21:30
];

// A 336-bit ('0'/'1' per slot, Sunday=0, 48 half-hour slots/day) availability
// string with a few realistic 1-2 hour windows turned on.
export function bitString(windows: AvailabilityWindow[]): string {
  const bits = new Array(336).fill("0");
  for (const { day, startSlot, slots } of windows) {
    for (let i = 0; i < slots; i++) {
      bits[day * 48 + startSlot + i] = "1";
    }
  }
  return bits.join("");
}

export function availabilityBuffer(windows: AvailabilityWindow[]) {
  const bytes = new Array(42).fill(0);
  for (const { day, startSlot, slots } of windows) {
    for (let i = 0; i < slots; i++) {
      const bit = day * 48 + startSlot + i;
      bytes[bit >> 3] |= 1 << (bit & 7);
    }
  }
  return Buffer.from(bytes);
}

export function daysAgo(n: number, hour = 20, minute = 0) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  d.setHours(hour, minute, 0, 0);
  return d;
}

export function daysFromNow(n: number, hour = 20, minute = 0) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  d.setHours(hour, minute, 0, 0);
  return d;
}
