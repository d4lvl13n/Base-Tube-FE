import React, { useId, useState } from 'react';
import { common } from '../copy/common';
import { Button, cn, InfoTip } from '../ui';

/** One group of the plan: a small title, and its explanation behind an info button. */
export function Section({ title, info, aside, className, children }: { title: string; info?: React.ReactNode; aside?: React.ReactNode; className?: string; children: React.ReactNode }) {
  const id = useId();
  return (
    <section aria-labelledby={id} className={cn('min-w-0', className)}>
      <div className="mb-3 flex min-h-6 items-center gap-1.5">
        <h2 id={id} className="min-w-0 text-title font-semibold text-st-fg">{title}</h2>
        {info && <InfoTip label={title}>{info}</InfoTip>}
        {aside && <span className="ml-auto shrink-0 pl-4 text-ui-sm tabular-nums text-st-fg-3">{aside}</span>}
      </div>
      {children}
    </section>
  );
}

/** A list that stops after `limit` rows until the rest is asked for. */
export function ShortList({ limit, className, children }: { limit: number; className?: string; children: React.ReactNode }) {
  const [all, setAll] = useState(false);
  const rows = React.Children.toArray(children);
  const long = rows.length > limit + 1;
  return (
    <>
      <ul className={className}>{long && !all ? rows.slice(0, limit) : rows}</ul>
      {long && (
        <Button variant="ghost" size="sm" className="mt-2 -ml-2.5" aria-expanded={all} onClick={() => setAll((was) => !was)}>
          {all ? common.showLess : common.showMore}
        </Button>
      )}
    </>
  );
}

/** A short label and what it says, stacked: "Thumbnail", then the brief. */
export function Point({ label, strong = false, children }: { label: string; strong?: boolean; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-ui-sm text-st-fg-3">{label}</dt>
      <dd className={cn('mt-0.5 text-ui', strong ? 'text-st-fg' : 'text-st-fg-2')}>{children}</dd>
    </div>
  );
}
