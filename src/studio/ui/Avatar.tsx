import React, { useState } from 'react';
import { cn } from '../../lib/utils';

/** The grey figure the server sends for a person without a picture. The first letter of a name says more. */
const STAND_IN = /^https?:\/\/([a-z]+\.)?gravatar\.com\/avatar\/?\?d=mp/;
export const ownPicture = (src?: string | null): string | undefined => (src && !STAND_IN.test(src) ? src : undefined);

/** The picture of a person or a channel, or the first letter of its name. Decorative: the name stands beside it. */
export function Avatar({ src, name, className }: { src?: string | null; name: string; className?: string }) {
  const [failed, setFailed] = useState<string | null>(null);
  const picture = ownPicture(src);
  return (
    <span aria-hidden="true" className={cn('grid size-7 shrink-0 place-items-center overflow-hidden rounded-full bg-st-fill-active text-ui-xs font-semibold text-st-fg', className)}>
      {picture && failed !== picture ? <img src={picture} alt="" className="size-full object-cover" onError={() => setFailed(picture)} /> : name.trim().slice(0, 1).toUpperCase()}
    </span>
  );
}
