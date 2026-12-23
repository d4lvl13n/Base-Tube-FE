import React from 'react';
import { Coins } from 'lucide-react';
import { common } from '../copy/common';

/** What a click costs, at the end of its button. Free work and an unknown price show nothing. */
export function Price({ credits }: { credits: number | null | undefined }) {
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
