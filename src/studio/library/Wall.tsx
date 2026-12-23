import React from 'react';
import { common } from '../copy/common';
import { library } from '../copy/library';
import { Button, ButtonLink, cn, EmptyState, LoadError, Skeleton, Thumb, type ThumbProps, type ThumbShape } from '../ui';

const COLUMNS = {
  /** A picture and its name: one large column on a phone. */
  cards: 'grid-cols-[repeat(auto-fill,minmax(min(100%,16.25rem),1fr))] gap-x-4 gap-y-7',
  /** Pictures only: two columns on a phone. */
  images: 'grid-cols-2 gap-2 sm:grid-cols-[repeat(auto-fill,minmax(16.25rem,1fr))] sm:gap-3',
  /** Shorts only: tall, narrow columns. */
  shorts: 'grid-cols-3 gap-2 sm:grid-cols-[repeat(auto-fill,minmax(10.5rem,1fr))] sm:gap-3',
};
export type WallKind = keyof typeof COLUMNS;

/** The grid both pages of the library share. */
export function Wall({ kind, label, className, children }: { kind: WallKind; label: string; className?: string; children: React.ReactNode }) {
  return <ul aria-label={label} className={cn('grid', COLUMNS[kind], className)}>{children}</ul>;
}

/** The wall before it is loaded: the same grid, the same sizes. */
export function WallSkeleton({ kind }: { kind: WallKind }) {
  return (
    <div role="status">
      <span className="sr-only">{common.loading}</span>
      <div aria-hidden="true" className={cn('grid', COLUMNS[kind])}>
        {Array.from({ length: 12 }, (_, index) => (
          <div key={index}>
            <Skeleton className={cn('rounded-lg', kind === 'shorts' ? 'aspect-[9/16]' : 'aspect-video')} />
            {kind === 'cards' && <Skeleton className="mt-3 h-4 w-3/4" />}
          </div>
        ))}
      </div>
    </div>
  );
}

/** A thumbnail in the wall. A Short stands whole in a wide frame; a video fills it. */
export function WallThumb({ shape = 'landscape', frame = 'landscape', ...rest }: Omit<ThumbProps, 'fit'> & { frame?: ThumbShape }) {
  return <Thumb shape={frame} fit={shape === frame ? 'cover' : 'contain'} {...rest} />;
}

/** Under the wall: more of it, or why the rest is missing, then what is seldom needed. */
export function WallEnd({ hasMore, loading, failed, onMore, children }: { hasMore: boolean; loading: boolean; failed?: string | null; onMore: () => void; children?: React.ReactNode }) {
  return (
    <div className="mt-8 flex flex-wrap items-center justify-center gap-2 empty:hidden">
      {failed ? <LoadError className="w-full" retrying={loading} onRetry={onMore}>{failed}</LoadError> : hasMore && <Button loading={loading} onClick={onMore}>{common.showMore}</Button>}
      {children}
    </div>
  );
}

/** Nothing yet: what will be here, and the button that makes the first one. */
export function EmptyLibrary({ title }: { title: string }) {
  return (
    <EmptyState
      title={title}
      art={
        <span aria-hidden="true" className="flex items-center">
          <span className="aspect-video w-24 rounded-lg bg-st-raised" />
          <span className="z-10 -mx-8 aspect-video w-32 rounded-lg bg-st-overlay" />
          <span className="aspect-video w-24 rounded-lg bg-st-raised" />
        </span>
      }
      action={<ButtonLink variant="primary" to="/ai-thumbnails/generate">{library.createFirst}</ButtonLink>}
    />
  );
}
