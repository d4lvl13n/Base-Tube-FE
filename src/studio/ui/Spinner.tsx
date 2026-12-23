import React from 'react';
import { cn } from '../../lib/utils';

/** A small turning circle: work is running. Hidden from screen readers (the text says it). */
export function Spinner({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      data-testid="studio-spinner"
      viewBox="0 0 16 16"
      className={cn('size-4 shrink-0 animate-spin [animation-duration:700ms]', className)}
      fill="none"
    >
      <circle cx="8" cy="8" r="6" stroke="currentColor" strokeOpacity="0.22" strokeWidth="2" />
      <path d="M14 8a6 6 0 0 0-6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
