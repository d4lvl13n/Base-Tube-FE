import React from 'react';
import { Skeleton } from '../../ui';

/** The places of an open draft: its words, its thumbnail. */
export const EditorSkeleton = () => (
  <div aria-hidden="true" className="flex flex-wrap-reverse items-end gap-x-8 gap-y-6">
    <div className="grow-[999] basis-80 space-y-5">
      <Skeleton className="h-16 rounded-lg" />
      <Skeleton className="h-56 rounded-lg" />
      <Skeleton className="h-16 rounded-lg" />
    </div>
    <Skeleton className="aspect-video grow basis-64 rounded-lg" />
  </div>
);

export const ListSkeleton = () => (
  <div aria-hidden="true" className="space-y-4">
    {[0, 1, 2, 3].map((row) => (
      <div key={row} className="flex items-center gap-3">
        <Skeleton className="aspect-video w-20 shrink-0 rounded-lg" />
        <div className="flex-1 space-y-2"><Skeleton className="h-4 w-4/5" /><Skeleton className="h-3 w-2/5" /></div>
      </div>
    ))}
  </div>
);
