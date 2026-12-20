import { TimePicker } from "@/components/availability/time-picker";

export function LearningProfileAvailabilityStep({ bitmap, timezone, onBitmapChange }: {
  bitmap: Uint8Array;
  timezone: string;
  onBitmapChange: (bitmap: Uint8Array) => void;
}) {
  return <TimePicker value={bitmap} timezone={timezone} onChange={onBitmapChange} />;
}
