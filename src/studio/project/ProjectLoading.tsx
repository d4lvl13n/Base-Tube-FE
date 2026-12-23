import React from 'react';
import { project as text } from '../copy/project';
import { Skeleton } from '../ui';

/** The workspace before its project is read, line for line. */
export function ProjectLoading() {
  return (
    <div role="status" className="flex flex-col lg:h-full">
      <span className="sr-only">{text.opening}</span>
      <div className="flex min-h-[var(--st-topbar)] shrink-0 items-center gap-3 px-3"><Skeleton className="size-8 rounded-lg" /><Skeleton className="h-4 w-52" /></div>
      <div className="flex flex-col lg:min-h-0 lg:flex-1 lg:flex-row">
        <div className="flex min-w-0 flex-col px-3 pb-3 sm:px-5 lg:flex-1"><Skeleton className="aspect-video w-full rounded-xl lg:aspect-auto lg:flex-1" /></div>
        <div className="space-y-6 border-st-line p-4 lg:w-80 lg:border-l xl:w-[22.5rem]">
          <Skeleton className="h-9 w-full rounded-lg" />
          {[0, 1, 2].map((line) => <div key={line} className="space-y-2"><Skeleton className="h-3.5 w-24" /><Skeleton className="h-10 w-full rounded-lg" /></div>)}
        </div>
      </div>
    </div>
  );
}
