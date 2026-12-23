import React from 'react';
import { cn } from '../../lib/utils';

/** Keys of a shortcut, one box per key: "⌘ K". */
export function Kbd({ children, tone = 'default', className }: { children: string; tone?: 'default' | 'inverse'; className?: string }) {
  return (
    <span aria-hidden="true" className={cn('inline-flex shrink-0 items-center gap-0.5 coarse:hidden', className)}>
      {children.split(' ').map((key) => (
        <kbd
          key={key}
          className={cn(
            'grid h-[1.125rem] min-w-[1.125rem] place-items-center rounded px-1 font-studio text-[0.6875rem] font-medium leading-none',
            tone === 'inverse' ? 'bg-st-shell/15 text-st-shell' : 'bg-st-fill-hover text-st-fg-3',
          )}
        >
          {key}
        </kbd>
      ))}
    </span>
  );
}
