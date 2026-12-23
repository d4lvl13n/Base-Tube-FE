import React, { useRef } from 'react';
import { LoadError } from '../../ui';
import { useNear } from '../scroll';

export interface WallEndProps {
  hasMore: boolean;
  loading: boolean;
  failed: boolean;
  error: string;
  onMore: () => void;
  /** The places of the next ones, while they come. */
  children: React.ReactNode;
}

/** The wall goes on by itself. A failure is said, and waits for the person. */
export function WallEnd({ hasMore, loading, failed, error, onMore, children }: WallEndProps) {
  const mark = useRef<HTMLDivElement>(null);
  useNear(mark, onMore, hasMore && !loading && !failed);
  return (
    <div ref={mark}>
      {failed && !loading && <LoadError className="mx-4 mt-6" onRetry={onMore}>{error}</LoadError>}
      {loading && children}
    </div>
  );
}

/** In place of the wall, clear of the menu that floats at the top. */
export const Instead = ({ children }: { children: React.ReactNode }) => <div className="px-4 pt-6 sm:px-6 md:pt-24">{children}</div>;
