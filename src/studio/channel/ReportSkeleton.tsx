import React from 'react';
import { Page, Skeleton } from '../ui';
import { ChannelAvatar } from './ChannelAvatar';

/** The report before its content, with the state of the audit where its tabs will be. */
export function ReportSkeleton({ name, back, children }: { name?: string; back?: React.ReactNode; children: React.ReactNode }) {
  return (
    <Page width="medium" className="[overflow-wrap:anywhere]">
      {back}
      <header className="flex min-h-12 items-center gap-4">
        {name
          ? <><ChannelAvatar name={name} className="size-12 text-title" /><h1 className="line-clamp-2 min-w-0 text-display font-semibold text-st-fg">{name}</h1></>
          : <><Skeleton className="size-12 shrink-0 rounded-full" /><Skeleton className="h-7 w-48" /></>}
      </header>
      <div className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-1.5">{children}</div>
      <div aria-hidden="true" className="mt-10 grid items-center gap-x-8 gap-y-5 md:grid-cols-2">
        <Skeleton className="aspect-video rounded-xl" />
        <div className="space-y-3">
          <Skeleton className="h-6 w-4/5" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-11/12" />
          <Skeleton className="h-4 w-2/3" />
        </div>
      </div>
      <div aria-hidden="true" className="mt-10 space-y-4">
        {[0, 1, 2].map((row) => (
          <div key={row} className="flex items-center gap-4">
            <Skeleton className="aspect-video w-28 shrink-0" />
            <Skeleton className="h-4 w-1/2" />
          </div>
        ))}
      </div>
    </Page>
  );
}
