import React, { useState } from 'react';
import { cn } from '../../lib/utils';

/** The picture of a person or a channel, or the first letter of its name. Decorative: the name stands beside it. */
export function Avatar({ src, name, className }: { src?: string | null; name: string; className?: string }) {
  const [failed, setFailed] = useState<string | null>(null);
  return (
    <span aria-hidden="true" className={cn('grid size-7 shrink-0 place-items-center overflow-hidden rounded-full bg-st-fill-active text-ui-xs font-semibold text-st-fg', className)}>
      {src && failed !== src ? <img src={src} alt="" className="size-full object-cover" onError={() => setFailed(src)} /> : name.trim().slice(0, 1).toUpperCase()}
    </span>
  );
}
