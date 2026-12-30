import React from 'react';
import { hubBusiness } from '../../copy/hubBusiness';
import { Rows } from '../../ui';
import { formatMinor } from './businessFormat';

/** One amount per currency, never added together. A currency at zero is only said when it is alone. */
export function Money({ lines }: { lines: ReadonlyArray<{ currency: string; decimals: number; amount: number }> }) {
  const some = lines.filter(({ amount }) => amount !== 0);
  return (
    <span className="flex flex-col">
      {(some.length ? some : lines.slice(0, 1)).map(({ currency, decimals, amount }) => <span key={currency} className="whitespace-nowrap">{formatMinor(amount, currency, decimals)}</span>)}
    </span>
  );
}

/** What already arrived, under what is on its way. */
export const Paid = ({ children }: { children: React.ReactNode }) => (
  <div>
    <h3 className="mb-3 text-ui-sm text-st-fg-2">{hubBusiness.payouts.paid}</h3>
    <Rows>{children}</Rows>
  </div>
);
