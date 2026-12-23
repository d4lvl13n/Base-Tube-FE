import React from 'react';
import { cn } from '../ui';

/** What rises over a picture as the page goes down. The picture stays behind it. */
export const RisingSheet = React.forwardRef<HTMLElement, { label: string; className?: string; children: React.ReactNode }>(function RisingSheet({ label, className, children }, ref) {
  return (
    <section ref={ref} tabIndex={-1} aria-label={label} className={cn('relative z-10 min-h-[var(--st-page-height)] rounded-t-3xl bg-st-surface px-4 pb-20 pt-7 shadow-st-float outline-none sm:px-6 lg:px-10', className)}>
      {children}
    </section>
  );
});
