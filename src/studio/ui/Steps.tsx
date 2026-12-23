import React from 'react';
import { Check, ChevronRight } from 'lucide-react';
import { cn } from '../../lib/utils';

export interface StepItem<T extends string> {
  value: T;
  label: string;
  /** What comes before is not finished: it cannot be opened yet. */
  disabled?: boolean;
}

export interface StepsProps<T extends string> {
  /** What the steps lead to, read aloud. */
  label: string;
  steps: ReadonlyArray<StepItem<T>>;
  current: T;
  onGo: (step: T) => void;
  className?: string;
}

/** Where a person is in a task of two to four named steps, and the way back to the earlier ones. */
export function Steps<T extends string>({ label, steps, current, onGo, className }: StepsProps<T>) {
  const now = steps.findIndex((step) => step.value === current);
  return (
    <nav aria-label={label} className={className}>
      <ol className="flex flex-wrap items-center gap-x-1 gap-y-1">
        {steps.map((step, index) => {
          const active = index === now;
          return (
            <li key={step.value} className="flex items-center gap-1">
              {index > 0 && <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-st-fg-3" />}
              <button
                type="button"
                aria-current={active ? 'step' : undefined}
                disabled={step.disabled}
                onClick={() => { if (!active) onGo(step.value); }}
                className={cn(
                  'flex h-8 items-center gap-1.5 rounded-lg px-2 text-ui-sm font-medium transition-colors duration-150 coarse:h-11',
                  active ? 'text-st-fg' : 'text-st-fg-2 hover:bg-st-fill-hover hover:text-st-fg disabled:pointer-events-none disabled:text-st-fg-3',
                )}
              >
                {index < now && <Check aria-hidden="true" className="size-3.5" />}
                {step.label}
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
