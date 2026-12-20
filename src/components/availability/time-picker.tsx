"use client";

import { Plus, Trash2, Sunrise, Moon, Coffee } from "lucide-react";
import {
  readRanges,
  writeRanges,
  clockLabel,
  type TimeRange,
} from "@/domain/time-ranges";
import { popcountHours } from "@/domain/availability";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const TIMES = Array.from({ length: 49 }, (_, i) => i);
const PRESETS = [
  { name: "Mornings", icon: Sunrise, start: 12, end: 18 },
  { name: "Lunch", icon: Coffee, start: 24, end: 26 },
  { name: "Evenings", icon: Moon, start: 38, end: 44 },
];

interface Props {
  value: Uint8Array;
  timezone: string;
  onChange: (value: Uint8Array) => void;
}

export function TimePicker({ value, onChange, timezone }: Props) {
  const rows = readRanges(value);
  function update(index: number, row?: TimeRange) {
    const next = [...rows];
    next.splice(index, 1, ...(row ? [row] : []));
    onChange(writeRanges(next));
  }
  function addTime() {
    for (const start of [38, 16, 24, ...TIMES.slice(0, 48)]) {
      for (const day of [1, 2, 3, 4, 5, 0, 6]) {
        if (
          !rows.some(
            (r) => r.days.includes(day) && r.start <= start && r.end > start,
          )
        ) {
          update(rows.length, {
            days: [day],
            start,
            end: Math.min(48, start + 2),
          });
          return;
        }
      }
    }
  }
  return (
    <div className="space-y-4 text-left">
      <p className="text-sm text-muted-foreground">
        Quick add · Monday to Friday
      </p>
      <div className="grid grid-cols-3 gap-2">
        {PRESETS.map(({ name, icon: Icon, start, end }) => (
          <button
            key={name}
            type="button"
            className="rounded-xl border p-2 hover:border-primary hover:bg-primary/5"
            onClick={() =>
              update(rows.length, { days: [1, 2, 3, 4, 5], start, end })
            }
          >
            <Icon className="mx-auto mb-1 size-4 text-primary" />
            <span className="block text-sm font-medium">{name}</span>
            <span className="text-xs text-muted-foreground">
              {clockLabel(start).replace(":00", "").split(" ")[0]}–
              {clockLabel(end).replace(":00", "")}
            </span>
          </button>
        ))}
      </div>
      {rows.map((row, index) => (
        <RangeEditor
          key={index}
          row={row}
          index={index}
          change={(r) => update(index, r)}
        />
      ))}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={addTime}
          disabled={popcountHours(value) === 168}
          className="inline-flex items-center gap-1 rounded-lg border px-3 py-2 text-sm font-medium hover:bg-muted"
        >
          <Plus size={16} />{" "}
          {rows.length ? "Add another time" : "Choose my own time"}
        </button>
        <span aria-live="polite" className="text-sm font-medium">
          {popcountHours(value)} hrs/week
        </span>
      </div>
      <p className="text-xs text-muted-foreground">
        Repeats weekly in {timezone.replaceAll("_", " ")}. Overlapping times
        combine automatically.
      </p>
    </div>
  );
}

function RangeEditor({
  row,
  index,
  change,
}: {
  row: TimeRange;
  index: number;
  change: (row?: TimeRange) => void;
}) {
  const { days, start, end } = row;
  function toggle(day: number) {
    const next = days.includes(day)
      ? days.filter((d) => d !== day)
      : [...days, day];
    if (next.length) change({ ...row, days: next });
  }
  return (
    <fieldset className="min-w-0 space-y-3 rounded-xl border bg-muted/30 p-3">
      <legend className="sr-only">Study time {index + 1}</legend>
      <div className="grid grid-cols-7 gap-1">
        {DAYS.map((name, i) => (
          <button
            type="button"
            key={name}
            aria-pressed={days.includes(i)}
            disabled={days.length === 1 && days.includes(i)}
            onClick={() => toggle(i)}
            className="h-10 rounded-lg text-xs font-medium hover:bg-muted aria-pressed:bg-primary aria-pressed:text-primary-foreground"
          >
            {name}
          </button>
        ))}
      </div>
      <div className="flex items-center gap-2">
        <select
          className="min-w-0 flex-1 rounded-md border bg-background p-2 text-sm"
          aria-label="From"
          value={start}
          onChange={(e) =>
            change({
              days,
              start: +e.target.value,
              end: Math.min(48, +e.target.value + end - start),
            })
          }
        >
          {TIMES.slice(0, 48).map((t) => (
            <option key={t} value={t}>
              {clockLabel(t)}
            </option>
          ))}
        </select>
        <span className="text-sm">to</span>
        <select
          className="min-w-0 flex-1 rounded-md border bg-background p-2 text-sm"
          aria-label="Until"
          value={end}
          onChange={(e) => change({ ...row, end: +e.target.value })}
        >
          {TIMES.slice(start + 1).map((t) => (
            <option key={t} value={t}>
              {clockLabel(t)}
            </option>
          ))}
        </select>
        <button
          type="button"
          aria-label={"Remove time " + (index + 1)}
          className="p-2 hover:text-destructive"
          onClick={() => change()}
        >
          <Trash2 size={16} />
        </button>
      </div>
    </fieldset>
  );
}
