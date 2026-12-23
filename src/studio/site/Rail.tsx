import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useContentPrefetch } from '../../hooks/useContentPrefetch';
import { site } from '../copy/site';
import { cn, IconButton } from '../ui';
import { prefersStill } from '../ui/inputMode';

export interface RailProps {
  title: string;
  /** Beside the title: the way to all of them. */
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}

/** Cards on one line that slides, as wide as the window. A finger pushes it, a mouse has two buttons. */
export function Rail({ title, action, children, className }: RailProps) {
  const prefetch = useContentPrefetch();
  const line = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState({ before: false, after: false });
  const measure = useCallback(() => {
    const node = line.current;
    if (!node) return;
    const before = node.scrollLeft > 4;
    const after = node.scrollLeft + node.clientWidth < node.scrollWidth - 4;
    setMore((was) => (was.before === before && was.after === after ? was : { before, after }));
  }, []);
  useEffect(() => {
    measure();
    if (!line.current || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(line.current);
    return () => observer.disconnect();
  }, [measure, children]);
  const slide = (side: 1 | -1) => line.current?.scrollBy({ left: side * line.current.clientWidth * 0.8, behavior: prefersStill() ? 'auto' : 'smooth' });
  return (
    <section aria-label={title} className={className}>
      <header className="mb-4 flex min-h-9 items-center justify-between gap-4">
        <h2 className="min-w-0 truncate text-heading font-semibold text-st-fg">{title}</h2>
        <div className="flex shrink-0 items-center gap-1">
          {action}
          {(more.before || more.after) && (
            <span className="flex coarse:hidden">
              <IconButton label={site.home.before} tooltip={false} disabled={!more.before} onClick={() => slide(-1)}><ChevronLeft aria-hidden="true" /></IconButton>
              <IconButton label={site.home.after} tooltip={false} disabled={!more.after} onClick={() => slide(1)}><ChevronRight aria-hidden="true" /></IconButton>
            </span>
          )}
        </div>
      </header>
      {/* It reaches the edges of the window, and its cards have room for the ground they light up. */}
      <div ref={line} {...prefetch} onScroll={measure} className={cn('st-scroll-x -mx-4 -my-2 flex snap-x snap-proximity scroll-px-4 gap-5 px-4 py-2 sm:-mx-6 sm:scroll-px-6 sm:px-6 lg:-mx-10 lg:scroll-px-10 lg:px-10')}>{children}</div>
    </section>
  );
}

/** One place on the line. */
export const RailItem = ({ className, children }: { className?: string; children: React.ReactNode }) => <div className={cn('shrink-0 snap-start', className)}>{children}</div>;
