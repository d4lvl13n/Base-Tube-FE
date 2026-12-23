import React from 'react';
import { cn, type ThumbShape } from '../ui';

const FIT = {
  landscape: 'aspect-video w-full lg:w-[min(100cqw,calc(100cqh*16/9))]',
  portrait: 'aspect-[9/16] h-[52dvh] lg:h-[min(100cqh,calc(100cqw*16/9))]',
};

/** One image as large as its place allows, whole, and centered. It never moves what is around it. */
export function Frame({ shape, className, children }: { shape: ThumbShape; className?: string; children: React.ReactNode }) {
  return (
    <div className={cn('grid place-items-center lg:h-full lg:min-h-0 lg:flex-1 lg:[container-type:size]', className)}>
      <div className={cn('relative', FIT[shape])}>{children}</div>
    </div>
  );
}
