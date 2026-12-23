import React from 'react';
import { cn } from '../ui';

export interface AuditFrameProps {
  /** The thumbnail, or the place to put one. Without it the other side takes the width. */
  media?: React.ReactNode;
  /** The image alone on its row. */
  large?: boolean;
  /** The frame already stands on a surface (a sheet). */
  bare?: boolean;
  children: React.ReactNode;
}

/** The thumbnail on one side, what is asked or said about it on the other. It holds its place from the form to the result. */
export function AuditFrame({ media, large = false, bare = false, children }: AuditFrameProps) {
  return (
    <section
      className={cn(
        'grid min-w-0 break-words',
        bare ? 'gap-6' : 'gap-3 rounded-2xl bg-st-raised p-3',
        media && !large && (bare ? 'lg:grid-cols-[minmax(0,1fr)_20rem]' : 'lg:grid-cols-[minmax(0,1fr)_18rem] xl:grid-cols-[minmax(0,1fr)_22rem]'),
      )}
    >
      {media && <div className="min-w-0">{media}</div>}
      <div className={cn('flex min-w-0 flex-col', !bare && 'p-2 lg:p-3')}>{children}</div>
    </section>
  );
}
