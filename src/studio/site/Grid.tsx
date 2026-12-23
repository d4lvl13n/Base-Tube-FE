import React from 'react';
import { common } from '../copy/common';
import { useContentPrefetch } from '../../hooks/useContentPrefetch';
import { Button, cn, LoadError } from '../ui';

/** Cards of one kind, as many per line as fit. Pointing at one starts loading its page. */
export function Grid({ className, children }: { className?: string; children: React.ReactNode }) {
  const prefetch = useContentPrefetch();
  return <div {...prefetch} className={cn('grid grid-cols-[repeat(auto-fill,minmax(min(100%,15.5rem),1fr))] gap-x-5 gap-y-8', className)}>{children}</div>;
}

/** The placeholders of a grid: `count` times the same card. */
export const several = (count: number, card: (index: number) => React.ReactNode) => Array.from({ length: count }, (_, index) => <React.Fragment key={index}>{card(index)}</React.Fragment>);

export interface MoreProps {
  hasMore: boolean;
  loading: boolean;
  failed: boolean;
  /** Said when the next ones could not be read. */
  error: string;
  onMore: () => void;
}

/** Under a long list: the next ones. A failure keeps what is already there. */
export function More({ hasMore, loading, failed, error, onMore }: MoreProps) {
  if (failed && !loading) return <LoadError className="mt-10" onRetry={onMore}>{error}</LoadError>;
  if (!hasMore) return null;
  return <div className="mt-10 flex justify-center"><Button loading={loading} onClick={onMore}>{common.showMore}</Button></div>;
}
