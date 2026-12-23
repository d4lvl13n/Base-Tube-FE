import React from 'react';
import { Coins } from 'lucide-react';
import { common } from '../copy/common';

/**
 * What a click costs, at the end of its button. An unknown price shows nothing. Free work shows
 * nothing either, unless the same button costs credits at other times (`sayFree`).
 */
export function Price({ credits, sayFree }: { credits: number | null | undefined; sayFree?: boolean }) {
  if (credits === 0 && sayFree) return <span className="ml-1 font-medium opacity-80">{common.free}</span>;
  if (!credits) return null;
  return (
    <>
      {' '}
      <span className="ml-1 inline-flex items-center gap-1 font-medium tabular-nums opacity-80 [&_svg]:size-3.5">
        <Coins aria-hidden="true" />
        {credits.toLocaleString('en-US')}
        <span className="sr-only"> {common.creditUnit(credits)}</span>
      </span>
    </>
  );
}
