import React from 'react';
import { hubBusiness } from '../../copy/hubBusiness';
import type { PayoutLine } from '../../../types/creatorBusiness';
import { Figure, Figures } from '../../ui';
import { amountUnknownText, formatMinor, formatMomentDate, screenWords } from './businessFormat';

const words = hubBusiness.payouts;
/** The API's name for sales whose currency was not recorded. */
const NO_CURRENCY = 'UNKNOWN';

const Detail = ({ children }: { children: React.ReactNode }) => <span className="flex flex-wrap gap-x-4">{children}</span>;

/** One currency of one way of being paid: what arrived, what is on its way, what failed. */
function CurrencyLine({ line, lastPaidAt, named }: { line: PayoutLine; lastPaidAt: string | null; named: boolean }) {
  const money = (minor: number) => formatMinor(minor, line.currency, line.decimals);
  /** Purchases without a recorded amount are said: 0 would be false. */
  const amount = (minor: number, purchases: number) => (minor === 0 && purchases > 0 && line.withoutAmount > 0 ? hubBusiness.amountNotRecorded : money(minor));
  const label = (name: string) => (named && line.currency !== NO_CURRENCY ? words.inCurrency(name, line.currency) : name);
  const apart = [
    line.refundedCount > 0 && words.refunds(line.refundedCount, money(line.refundedGross)),
    line.disputedCount > 0 && words.disputes(line.disputedCount, money(line.disputedGross)),
    line.withoutAmount > 0 && amountUnknownText(line.withoutAmount),
  ].filter((entry): entry is string => Boolean(entry));

  return (
    <div>
      <Figures className="grid gap-x-6 gap-y-5 sm:grid-cols-3">
        <Figure
          size="lg"
          label={label(words.reached)}
          value={amount(line.settled, line.settledCount)}
          detail={<Detail><span>{hubBusiness.purchases(line.settledCount)}</span>{lastPaidAt && <span>{words.lastOn(formatMomentDate(lastPaidAt))}</span>}</Detail>}
          className="sm:col-span-3"
        />
        {line.pendingCount > 0 && (
          <Figure
            label={label(words.onTheWay)}
            info={line.pendingRoutes.length > 0 && <span className="flex flex-col gap-2">{line.pendingRoutes.map((route) => <span key={route.route}>{screenWords(route.label)}</span>)}</span>}
            value={amount(line.pending, line.pendingCount)}
            detail={<Detail><span>{hubBusiness.purchases(line.pendingCount)}</span>{line.pendingSince && <span>{words.oldestFrom(formatMomentDate(line.pendingSince))}</span>}</Detail>}
          />
        )}
        {line.failedCount > 0 && (
          <Figure
            label={label(words.failedPayouts)}
            value={<span className="text-st-danger-fg">{amount(line.failed, line.failedCount)}</span>}
            detail={words.didNotGoThrough(line.failedCount)}
          />
        )}
      </Figures>
      {apart.length > 0 && <ul className="mt-4 space-y-1 text-ui-sm tabular-nums text-st-fg-2">{apart.map((entry) => <li key={entry}>{entry}</li>)}</ul>}
    </div>
  );
}

/** Where the earnings of one way of being paid are. Currencies are never added together. */
export const PayoutLines = ({ lines, lastPaidAt }: { lines: readonly PayoutLine[]; /** When money last reached the creator this way. */ lastPaidAt: (line: PayoutLine) => string | null }) => (
  <div className="space-y-8">
    {lines.map((line) => <CurrencyLine key={line.currency} line={line} lastPaidAt={lastPaidAt(line)} named={lines.length > 1} />)}
  </div>
);
