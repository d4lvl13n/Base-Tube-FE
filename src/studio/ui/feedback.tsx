import React from 'react';
import { ChevronRight, CircleAlert, CircleCheck, Info, TriangleAlert } from 'lucide-react';
import { cn } from '../../lib/utils';
import { common } from '../copy/common';
import { Button } from './Button';
import { Spinner } from './Spinner';

/** The shape of what is loading, never a spinner in an empty page. */
export function Skeleton({ className }: { className?: string }) {
  return <span aria-hidden="true" className={cn('st-skeleton block rounded-md', className)} />;
}

export type Tone = 'neutral' | 'accent' | 'success' | 'warning' | 'danger';

const BADGES: Record<Tone, string> = {
  neutral: 'bg-st-fill-hover text-st-fg-2',
  accent: 'bg-st-accent/15 text-st-accent-fg',
  success: 'bg-st-success/15 text-st-success-fg',
  warning: 'bg-st-warning/15 text-st-warning-fg',
  danger: 'bg-st-danger/15 text-st-danger-fg',
};

/** An exception to notice, in one or two words. The normal case and plain facts get no badge. */
export function Badge({ tone = 'neutral', className, children }: { tone?: Tone; className?: string; children: React.ReactNode }) {
  return (
    <span className={cn('inline-flex h-5 shrink-0 items-center gap-1 whitespace-nowrap rounded-md px-1.5 text-ui-xs font-medium tabular-nums [&_svg]:size-3', BADGES[tone], className)}>
      {children}
    </span>
  );
}

const NOTICES = {
  info: { frame: 'bg-st-fill', icon: <Info className="text-st-fg-2" /> },
  success: { frame: 'bg-st-success/10', icon: <CircleCheck className="text-st-success-fg" /> },
  warning: { frame: 'bg-st-warning/10', icon: <TriangleAlert className="text-st-warning-fg" /> },
  danger: { frame: 'bg-st-danger/10', icon: <CircleAlert className="text-st-danger-fg" /> },
};

export interface NoticeProps {
  tone?: keyof typeof NOTICES;
  title?: React.ReactNode;
  children?: React.ReactNode;
  /** What to do about it: a button or a link. */
  action?: React.ReactNode;
  className?: string;
  /** `alert` interrupts a screen reader, `status` waits. Defaults by tone. */
  role?: 'alert' | 'status' | 'note';
}

/** Something to know, in the page, next to what it is about. */
export function Notice({ tone = 'info', title, children, action, className, role }: NoticeProps) {
  const { frame, icon } = NOTICES[tone];
  // A title alone is short enough to share its line with the button, even on a phone.
  const short = !children;
  return (
    <div role={role ?? (tone === 'danger' ? 'alert' : tone === 'info' ? 'note' : 'status')} className={cn('flex flex-wrap items-center gap-x-4 gap-y-3 rounded-xl px-4 py-3 text-ui-sm', frame, className)}>
      <div className={cn('flex min-w-0 flex-1 gap-3', short ? 'basis-40' : 'basis-64')}>
        <span aria-hidden="true" className="mt-px shrink-0 [&_svg]:size-4">{icon}</span>
        <div className="min-w-0 space-y-1 text-st-fg-2">
          {title && <p className="font-medium text-st-fg">{title}</p>}
          {children}
        </div>
      </div>
      {action && <div className={cn('flex shrink-0 flex-wrap items-center gap-2', !short && 'pl-7 sm:pl-0')}>{action}</div>}
    </div>
  );
}

/** Something could not be read: what, and the way to try again. */
export function LoadError({ children, onRetry, retrying, other, className }: { children: React.ReactNode; onRetry?: () => void; retrying?: boolean; /** Another way to get there. */ other?: React.ReactNode; className?: string }) {
  return (
    <Notice tone="danger" className={className} action={(onRetry || other) && <>{onRetry && <Button size="sm" loading={retrying} onClick={onRetry}>{common.retry}</Button>}{other}</>}>
      {children}
    </Notice>
  );
}

export interface EmptyStateProps {
  /** `h1` when it is the whole page. */
  heading?: 'h1' | 'h2';
  title: React.ReactNode;
  /** Only when the title and the button do not say it all. */
  children?: React.ReactNode;
  action?: React.ReactNode;
  /** A picture of what will be here. Falls back to nothing: no stock icon in a circle. */
  art?: React.ReactNode;
  className?: string;
}

/** Nothing here yet, and the button that fills it. Shown only where a person can add something. */
export function EmptyState({ title, heading: Heading = 'h2', children, action, art, className }: EmptyStateProps) {
  return (
    <div className={cn('flex flex-col items-center px-6 py-16 text-center', className)}>
      {art && <div className="mb-6">{art}</div>}
      <Heading className="text-title font-semibold text-st-fg">{title}</Heading>
      {children && <div className="mt-1.5 text-ui text-st-fg-2">{children}</div>}
      {action && <div className="mt-5 flex flex-wrap items-center justify-center gap-2">{action}</div>}
    </div>
  );
}

/** What is running now, next to a spinner. */
export const Working = ({ children, className }: { children: React.ReactNode; className?: string }) => (
  <span className={cn('inline-flex items-center gap-2 text-st-fg-2', className)}><Spinner className="size-3.5" />{children}</span>
);

/** Progress that is known. `value` from 0 to 100. */
export function ProgressBar({ value, label, className }: { value: number; label: string; className?: string }) {
  const now = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={now} className={cn('h-1 overflow-hidden rounded-full bg-st-fill-hover', className)}>
      <div className="h-full w-full origin-left rounded-full bg-st-fg transition-transform duration-500 ease-st-out" style={{ transform: `scaleX(${now / 100})` }} />
    </div>
  );
}

export interface DisclosureProps {
  summary: React.ReactNode;
  /** The current setting, shown while closed. */
  value?: React.ReactNode;
  children: React.ReactNode;
  defaultOpen?: boolean;
  className?: string;
}

/** An optional part, closed until wanted. Its content stays in the page. */
export function Disclosure({ summary, value, children, defaultOpen = false, className }: DisclosureProps) {
  return (
    <details open={defaultOpen || undefined} className={cn('group/d border-b border-st-line last:border-b-0', className)}>
      <summary className="flex cursor-pointer list-none items-center gap-2 rounded-md py-3 text-ui-sm font-medium text-st-fg [&::-webkit-details-marker]:hidden">
        <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-st-fg-3 transition-transform duration-200 ease-st-out group-open/d:rotate-90" />
        <span className="min-w-0 flex-1">{summary}</span>
        {value && <span className="max-w-[55%] truncate font-normal text-st-fg-3">{value}</span>}
      </summary>
      <div className="pb-4 pt-1">{children}</div>
    </details>
  );
}
