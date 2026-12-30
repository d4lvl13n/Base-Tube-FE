import React from 'react';
import { useMutation } from '@tanstack/react-query';
import { ExternalLink } from 'lucide-react';
import { passApi } from '../../../api/pass';
import { useStripeBalance } from '../../../hooks/usePass';
import type { StripeBalance, StripeMoney } from '../../../types/pass';
import { hubBusiness } from '../../copy/hubBusiness';
import { Button, Figure, Figures, LoadError, Notice, Row } from '../../ui';
import { hubError } from '../hubError';
import { formatMinor } from './businessFormat';
import { formatDay } from './businessPeriod';
import { Money, Paid } from './payoutParts';

const words = hubBusiness.payouts;
/** Stripe has the rest. */
const SHOWN = 3;

/** All that Stripe still holds, one amount per currency: ready to leave or not, it is on its way to the bank. */
function held({ available, pending }: StripeBalance): StripeMoney[] {
  const sums = new Map<string, StripeMoney>();
  for (const line of [...available, ...pending]) {
    sums.set(line.currency, { ...line, amount: line.amount + (sums.get(line.currency)?.amount ?? 0) });
  }
  return Array.from(sums.values());
}

/** The tab opens before the link is asked for: a browser refuses one that a click did not open. */
export function OpenStripe({ channelId }: { channelId: number }) {
  const open = useMutation({
    mutationFn: async () => {
      const tab = window.open('', '_blank');
      if (tab) tab.opener = null;
      try {
        const url = await passApi.createStripeDashboardLink(channelId);
        if (tab) tab.location.replace(url);
        else window.location.assign(url);
      } catch (error) {
        tab?.close();
        throw error;
      }
    },
  });
  return (
    <span className="flex flex-wrap items-center justify-end gap-x-3 gap-y-1">
      {open.isError && <span role="alert" className="text-ui-sm text-st-danger-fg">{hubError(open.error, words.stripeNotOpened)}</span>}
      <Button size="sm" loading={open.isPending} onClick={() => open.mutate()}><ExternalLink aria-hidden="true" />{words.openStripe}</Button>
    </span>
  );
}

/** What is on its way to the bank of one channel, and what was sent, read live from Stripe. */
export function BankPayouts({ channelId }: { channelId: number }) {
  const { data, isError, isFetching, refetch } = useStripeBalance(channelId);
  if (isError && !data) return <LoadError retrying={isFetching} onRetry={() => void refetch()}>{words.stripeFailed}</LoadError>;
  const lines = data ? held(data) : [];
  return (
    <>
      {lines.some(({ amount }) => amount < 0) && <Notice tone="warning">{words.belowZero}</Notice>}
      {data?.payouts[0]?.status === 'failed' && <Notice tone="danger">{words.bankRefused}</Notice>}
      <Figures>
        <Figure size="lg" loading={!data} label={words.onTheWay} value={<Money lines={lines} />} detail={data && words.toBank(data.schedule.interval, data.schedule.delayDays)} />
      </Figures>
      {data && data.payouts.length > 0 && (
        <Paid>
          {data.payouts.slice(0, SHOWN).map(({ id, arrivesAt, status, amount, currency, decimals }) => (
            // Stripe gives a day, not a moment: it is the same day everywhere.
            <Row key={id} label={formatDay(arrivesAt.slice(0, 10))}>
              {status !== 'paid' && <span className={status === 'failed' ? 'mr-4 font-normal text-st-danger-fg' : 'mr-4 font-normal text-st-fg-2'}>{words.status[status] ?? status}</span>}
              {formatMinor(amount, currency, decimals)}
            </Row>
          ))}
        </Paid>
      )}
    </>
  );
}
