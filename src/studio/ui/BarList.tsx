import React from 'react';
import { cn } from '../../lib/utils';

export interface BarRow {
  key: string;
  label: React.ReactNode;
  value: number;
  /** The value as it is written: "1,204 views". */
  text: string;
}

export interface BarListProps {
  /** What is compared, read aloud. */
  label: string;
  rows: readonly BarRow[];
  /** The value of a full bar. The largest row by default. */
  max?: number;
  className?: string;
}

/** Amounts compared side by side: a name, a bar from 0, the amount. One color: it is one series. */
export function BarList({ label, rows, max, className }: BarListProps) {
  const full = max ?? Math.max(0, ...rows.map((row) => row.value));
  return (
    <ul aria-label={label} className={cn('space-y-3', className)}>
      {rows.map((row) => (
        <li key={row.key}>
          <div className="flex items-baseline justify-between gap-4 text-ui-sm">
            <span className="min-w-0 truncate text-st-fg">{row.label}</span>
            <span className="shrink-0 tabular-nums text-st-fg-2">{row.text}</span>
          </div>
          <div aria-hidden="true" className="mt-1.5 h-1.5 bg-st-fill-hover">
            <div className="h-full bg-st-fg" style={{ width: `${full > 0 ? Math.max(0, Math.min(1, row.value / full)) * 100 : 0}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
