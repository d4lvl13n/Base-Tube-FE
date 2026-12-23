import React from 'react';
import { Check } from 'lucide-react';
import { Badge } from '../ui';

export interface PlanColumnProps {
  name: string;
  /** Said beside the name: the account's own plan. */
  badge?: string;
  price: string;
  /** "/month", beside the price. */
  per?: string;
  /** What is really charged, and when. */
  billed: string;
  button: React.ReactNode;
  /** What it makes: the line to compare. */
  makes: string;
  lines: string[];
}

/** One column of the comparison. Every column has the same rows at the same height. */
export function PlanColumn({ name, badge, price, per, billed, button, makes, lines }: PlanColumnProps) {
  return (
    <article aria-label={name} className="flex flex-col bg-st-raised p-6">
      <div className="flex min-h-5 items-center gap-2">
        <h2 className="text-title font-semibold text-st-fg">{name}</h2>
        {badge && <Badge>{badge}</Badge>}
      </div>
      <p className="mt-4 flex items-baseline gap-1">
        <span className="text-hero font-semibold tabular-nums tracking-tight text-st-fg">{price}</span>
        {per && <span className="text-ui text-st-fg-2">{per}</span>}
      </p>
      <p className="mt-1 text-ui-sm text-st-fg-2">{billed}</p>
      <p className="mt-6 text-title font-semibold text-st-fg">{makes}</p>
      <div className="mt-4">{button}</div>
      <ul className="mt-8 space-y-2.5 text-ui-sm text-st-fg-2">
        {lines.map((line) => (
          <li key={line} className="flex gap-2.5">
            <Check aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-st-fg-3" />
            {line}
          </li>
        ))}
      </ul>
    </article>
  );
}
