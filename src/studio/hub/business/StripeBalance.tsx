import React from 'react';
import { useMutation } from '@tanstack/react-query';
import { ExternalLink } from 'lucide-react';
import { passApi } from '../../../api/pass';
import { useStripeBalance } from '../../../hooks/usePass';
import type { StripeBalance as Balance, StripeMoney } from '../../../types/pass';
import { hubBusiness } from '../../copy/hubBusiness';
import { Button, Figure, Figures, LoadError, Notice, Panel, Row, Rows } from '../../ui';
import { hubError } from '../hubError';
import { formatMinor } from './businessFormat';
import { formatDay } from './businessPeriod';

const words = hubBusiness.stripeBalance;

const text = ({ amount, currency, decimals }: StripeMoney) => formatMinor(amount, currency, decimals);
/** Stripe gives a day, not a moment: it is the same day everywhere. */
const day = (iso: string) => formatDay(iso.slice(0, 10));

/** One amount per currency, never added together. A currency at zero is only said when it is alone. */
function Money({ lines }: { lines: readonly StripeMoney[] }) {
  const held = lines.filter(({ amount }) => amount !== 0);
  return <span className="flex flex-col">{(held.length ? held : lines.slice(0, 1)).map((line) => <span key={line.currency} className="whitespace-nowrap">{text(line)}</span>)}</span>;
}

/** Opened before the link is asked for: a browser refuses a new tab that a click did not open. */
function useOpenStripe(channelId: number) {
  return useMutation({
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
}

function Payouts({ payouts }: { payouts: Balance['payouts'] }) {
  return (
    <div>
      <h3 className="mb-3 text-ui-sm text-st-fg-2">{words.sent}</h3>
      {payouts.length ? (
        <Rows>
          {payouts.map((payout) => (
            <Row key={payout.id} label={<span className="tabular-nums">{day(payout.arrivesAt)}</span>}>
              <span className="mr-4 font-normal text-st-fg-2">{payout.status === 'failed' ? <span className="text-st-danger-fg">{words.status.failed}</span> : words.status[payout.status] ?? payout.status}</span>
              {text(payout)}
            </Row>
          ))}
        </Rows>
      ) : <p className="text-ui-sm text-st-fg">{words.nothingSent}</p>}
    </div>
  );
}

/** What Stripe holds for one channel, when it goes to the bank, and the way into Stripe. */
export function StripeBalance({ channelId, name }: { channelId: number; /** Said when several channels each have an account. */ name?: string }) {
  const balance = useStripeBalance(channelId);
  const open = useOpenStripe(channelId);
  const { data } = balance;
  return (
    <Panel
      title={name ? `${words.title}, ${name}` : words.title}
      actions={<Button size="sm" loading={open.isPending} onClick={() => open.mutate()}><ExternalLink aria-hidden="true" />{words.open}</Button>}
      bodyClassName="space-y-5"
    >
      {open.isError && <Notice tone="danger">{hubError(open.error, words.openFailed)}</Notice>}
      {balance.isError && !data ? (
        <LoadError retrying={balance.isFetching} onRetry={() => void balance.refetch()}>{words.failed}</LoadError>
      ) : (
        <>
          {data && <p className="text-ui-sm text-st-fg-2">{words.schedule(data.schedule.interval, data.schedule.delayDays)}</p>}
          {data?.available.some(({ amount }) => amount < 0) && <Notice tone="warning">{words.owed}</Notice>}
          {data?.payouts[0]?.status === 'failed' && <Notice tone="danger">{words.checkBank}</Notice>}
          <div className="grid items-start gap-x-6 gap-y-8 lg:grid-cols-2">
            <Figures className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
              <Figure size="lg" loading={!data} label={words.available} info={words.availableInfo} value={data && <Money lines={data.available} />} />
              <Figure size="lg" loading={!data} label={words.pending} info={words.pendingInfo} value={data && <Money lines={data.pending} />} />
            </Figures>
            {data && <Payouts payouts={data.payouts} />}
          </div>
        </>
      )}
    </Panel>
  );
}
