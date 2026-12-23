import React from 'react';
import { hubAnalytics } from '../../copy/hubAnalytics';
import { cn, InfoTip, LoadError } from '../../ui';

export const count = (value: number) => value.toLocaleString('en-US');

interface Request { isError: boolean; isFetching: boolean; refetch: () => unknown }

/** Said once for a view when one of its requests failed: what is missing, and the way to ask again. */
export function FailedRequests({ requests, children = hubAnalytics.failed, className }: { requests: readonly Request[]; children?: React.ReactNode; className?: string }) {
  const failed = requests.filter((request) => request.isError);
  if (!failed.length) return null;
  return (
    <LoadError className={className} retrying={failed.some((request) => request.isFetching)} onRetry={() => failed.forEach((request) => void request.refetch())}>
      {children}
    </LoadError>
  );
}

/** The figures of the last period stay in place, paler, while the next ones load. */
export const Previous = ({ shown, className, children }: { shown: boolean; className?: string; children: React.ReactNode }) => (
  <div aria-busy={shown || undefined} className={cn('transition-opacity duration-150', shown && 'opacity-60', className)}>{children}</div>
);

/** Two short facts on the line under a figure. What is not known is left out. */
export const Facts = ({ items }: { items: ReadonlyArray<string | null | undefined | false> }) => (
  <span className="flex flex-wrap gap-x-4">{items.map((item) => item && <span key={item}>{item}</span>)}</span>
);

/** The title of a panel, and what explains it behind a button. */
export const TitleWithInfo = ({ leading, title, children }: { leading?: React.ReactNode; title: string; children: React.ReactNode }) => (
  <span className="flex items-center gap-1.5">{leading}{title}{children && <InfoTip label={title}>{children}</InfoTip>}</span>
);
