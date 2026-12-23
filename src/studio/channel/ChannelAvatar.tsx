import React from 'react';
import { cn } from '../ui';

/** An audit carries no picture of the channel, so its first letter stands for it. */
export function ChannelAvatar({ name, className }: { name: string; className?: string }) {
  const letter = Array.from(name.replace(/^@/, '').trim())[0]?.toUpperCase() ?? '';
  return (
    <span aria-hidden="true" className={cn('grid size-8 shrink-0 place-items-center rounded-full bg-st-fill-active text-ui-sm font-semibold text-st-fg', className)}>
      {letter}
    </span>
  );
}
