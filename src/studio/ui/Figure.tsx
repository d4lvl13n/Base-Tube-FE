import React from 'react';
import { cn } from '../../lib/utils';
import { common } from '../copy/common';
import { Skeleton } from './feedback';
import { InfoTip } from './InfoTip';

export interface FigureProps {
  label: string;
  /** How it is counted, behind a button. */
  info?: React.ReactNode;
  /** Not known yet: its place is held. */
  loading?: boolean;
  /** It could not be read: said in place of the value, never shown as 0. */
  failed?: boolean;
  value: React.ReactNode;
  /** One line that gives the value a scale: the week before, the total. */
  detail?: React.ReactNode;
  size?: 'md' | 'lg';
  className?: string;
}

const SIZES = {
  md: { value: 'text-heading', wait: 'h-5 w-20' },
  lg: { value: 'text-hero', wait: 'h-8 w-32' },
};

/** One number: its name, its value, its scale. Stands in a `Figures`. */
export function Figure({ label, info, loading = false, failed = false, value, detail, size = 'md', className }: FigureProps) {
  const { value: text, wait } = SIZES[size];
  return (
    <div className={cn('min-w-0', className)}>
      <dt className="flex items-center gap-1.5 text-ui-sm text-st-fg-2">{label}{info && <InfoTip label={label}>{info}</InfoTip>}</dt>
      <dd className={cn('mt-1 flex items-center font-semibold tabular-nums text-st-fg', text)}>
        {/* A letter's height in every state: nothing moves when the value arrives. */}
        <span aria-hidden="true" className="w-0">&#8203;</span>
        {loading ? <><Skeleton className={wait} /><span className="sr-only">{common.loading}</span></> : failed ? <span className="text-ui font-normal text-st-fg-3">{common.notLoaded}</span> : value}
      </dd>
      <dd className="mt-0.5 min-h-4 text-ui-xs tabular-nums text-st-fg-2">{!loading && !failed && detail}</dd>
    </div>
  );
}

/** A group of figures, read as one list. */
export const Figures = ({ children, className }: { children: React.ReactNode; className?: string }) => <dl className={className}>{children}</dl>;
