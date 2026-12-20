"use client";

import { cn } from "@/lib/utils";
import type { OnboardingData } from "@/components/onboarding/types";

interface StepSubjectsProps {
  subjects: { id: string; name: string; hebrew: string | null }[];
  data: OnboardingData;
  onChange: (updates: Partial<OnboardingData>) => void;
}

export function StepSubjects({ subjects, data, onChange }: StepSubjectsProps) {
  const selected = new Set(data.subjects);

  const toggle = (id: string) => {
    const next = new Set(selected);
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }
    onChange({ subjects: Array.from(next) });
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="text-center">
        <h2 className="text-xl font-semibold text-foreground">
          What do you want to learn?
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Select the subjects you&apos;re interested in
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 max-h-[48vh] overflow-y-auto p-1">
        {subjects.map((subject) => {
          const isSelected = selected.has(subject.id);
          return (
            <button
              key={subject.id}
              aria-pressed={isSelected}
              type="button"
              onClick={() => toggle(subject.id)}
              className={cn(
                "flex flex-col items-center gap-1 rounded-xl border-2 px-4 py-4 text-center transition-all",
                isSelected
                  ? "border-accent bg-accent/10 text-accent"
                  : "border-border bg-background text-muted-foreground hover:border-accent/50",
              )}
            >
              <span className="text-lg font-medium">{subject.name}</span>
              <span className="text-xs opacity-70">{subject.hebrew}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
