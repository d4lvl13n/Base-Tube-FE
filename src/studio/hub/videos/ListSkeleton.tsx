import React from 'react';
import { Skeleton } from '../../ui';

const ROWS = 6;

/** The shape of the list: its line, then its rows. */
export function ListSkeleton() {
  return (
    <div aria-hidden="true">
      <div className="flex h-14 items-center gap-3 pl-2 sm:px-3"><Skeleton className="size-4 rounded" /><Skeleton className="ml-2.5 h-4 w-20" /></div>
      {Array.from({ length: ROWS }, (_, row) => (
        <div key={row} className="flex items-center gap-3 py-2 pl-2 pr-1 sm:px-3">
          <Skeleton className="size-4 shrink-0 rounded" />
          <Skeleton className="ml-2.5 aspect-video w-24 shrink-0 rounded-lg sm:w-32" />
          <div className="min-w-0 flex-1 space-y-2"><Skeleton className="h-4 w-2/5" /><Skeleton className="h-3 w-1/4" /></div>
        </div>
      ))}
    </div>
  );
}
