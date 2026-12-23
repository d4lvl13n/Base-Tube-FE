import React from 'react';
import { hubBusiness } from '../../copy/hubBusiness';
import { cn } from '../../ui';
import { formatMinor } from './businessFormat';

type Line = { currency: string; decimals: number; amountUnknownPurchases?: number } & ({ proceeds: number } | { amount: number });

const minorOf = (line: Line) => ('proceeds' in line ? line.proceeds : line.amount);

/**
 * What a row earned: one amount per currency, never added together. A purchase whose amount was
 * not recorded is counted in words, and never makes the amount a 0.
 */
export function Amounts({ lines, align = 'end' }: { lines: readonly Line[]; align?: 'start' | 'end' }) {
  if (!lines.length) return <span><span aria-hidden="true">—</span><span className="sr-only">{hubBusiness.nothingPaid}</span></span>;
  return (
    <span className={cn('flex flex-col tabular-nums', align === 'end' && 'items-end')}>
      {lines.map((line) => {
        const unknown = line.amountUnknownPurchases ?? 0;
        const minor = minorOf(line);
        return (
          <React.Fragment key={line.currency}>
            {(minor !== 0 || !unknown) && <span className="whitespace-nowrap font-medium text-st-fg">{formatMinor(minor, line.currency, line.decimals)}</span>}
            {unknown > 0 && <span className="text-ui-xs text-st-fg-2 max-sm:max-w-28 max-sm:whitespace-normal">{hubBusiness.amountsUnknown(unknown)}</span>}
          </React.Fragment>
        );
      })}
    </span>
  );
}
