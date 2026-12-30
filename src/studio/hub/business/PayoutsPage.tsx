import React from 'react';
import { useBusinessPayouts } from '../../../hooks/useCreatorBusiness';
import { hubBusiness } from '../../copy/hubBusiness';
import type { PayoutLine, PayoutsResponse } from '../../../types/creatorBusiness';
import { Figure, Figures, Panel, Row, Skeleton } from '../../ui';
import { PASSES_OPEN } from '../nav';
import { BankPayouts, OpenStripe } from './BankPayouts';
import { BusinessPage } from './BusinessPage';
import { formatMinor, formatMomentDate } from './businessFormat';
import { NoPass } from './NextStepPanel';
import { Money, Paid } from './payoutParts';
import { StripeAccount } from './StripeAccount';
import { useBusinessScope } from './useBusinessScope';

const words = hubBusiness.payouts;

const amounts = (lines: readonly PayoutLine[], what: 'pending' | 'failed') =>
  lines.filter((line) => line[what] > 0).map(({ currency, decimals, [what]: amount }) => ({ currency, decimals, amount }));

/** Money that needs a word: drawn only when there is some. */
function Apart({ label, lines, danger }: { label: string; lines: ReturnType<typeof amounts>; danger?: boolean }) {
  if (!lines.length) return null;
  return <Figures><Figure label={label} value={<span className={danger ? 'text-st-danger-fg' : undefined}><Money lines={lines} /></span>} /></Figures>;
}

/** One channel's card sales: Stripe sends them to the bank. */
function Bank({ channel: { channelId, name, stripeAccount, lines }, named }: { channel: PayoutsResponse['card']['channels'][number]; named: boolean }) {
  const ready = stripeAccount.canReceiveCardMoney;
  return (
    <Panel title={named ? words.bankOf(name) : words.bank} actions={ready && <OpenStripe channelId={channelId} />} bodyClassName="space-y-6">
      {ready
        ? <BankPayouts channelId={channelId} />
        : <StripeAccount channelId={channelId} returnTo="payouts" unknown={<p className="text-ui-sm text-st-warning-fg">{stripeAccount.summary}</p>} />}
      <Apart label={words.fromBaseTube} lines={amounts(lines, 'pending')} />
      <Apart label={words.failedPayouts} lines={amounts(lines, 'failed')} danger />
    </Panel>
  );
}

/** Crypto sales: a split on the chain sends them to the wallet, or to us when the creator is paid at the bank. */
function Wallet({ crypto: { lines, destinations } }: { crypto: PayoutsResponse['crypto'] }) {
  const wallets = Array.from(new Set(destinations.flatMap(({ walletMasked }) => walletMasked ?? [])));
  // Someone who chose the bank is paid by us for a sale in crypto: that money never goes to a wallet.
  const byUs = (line: PayoutLine) => line.pendingRoutes.length > 0 && line.pendingRoutes.every(({ route }) => route === 'crypto_cross_rail');
  const due = amounts(lines.filter(byUs), 'pending');
  const pending = amounts(lines.filter((line) => !byUs(line)), 'pending');
  const paid = lines.filter(({ settled }) => settled > 0);
  return (
    <Panel title={due.length && !pending.length ? words.crypto : words.wallet} actions={wallets.length === 1 && <span className="font-mono text-ui-sm text-st-fg-2">{wallets[0]}</span>} bodyClassName="space-y-6">
      {(pending.length > 0 || !due.length) && (
        <Figures>
          <Figure size="lg" label={words.onTheWay} value={<Money lines={pending.length ? pending : [{ currency: 'USDC', decimals: 6, amount: 0 }]} />} detail={words.toWallet} />
        </Figures>
      )}
      <Apart label={words.fromBaseTube} lines={due} />
      <Apart label={words.failedPayouts} lines={amounts(lines, 'failed')} danger />
      {paid.length > 0 && (
        <Paid>
          {paid.map(({ currency, decimals, settled, lastDistributionAt }) => (
            <Row key={currency} label={lastDistributionAt ? words.lastOn(formatMomentDate(lastDistributionAt)) : words.total}>{formatMinor(settled, currency, decimals)}</Row>
          ))}
        </Paid>
      )}
    </Panel>
  );
}

/**
 * What is on its way to the creator and what arrived, at the bank and in the wallet. Nothing else:
 * what was sold, refunded or disputed is on Earnings and Customers. Always all of it: money on its
 * way has no period.
 */
export default function PayoutsPage() {
  const scope = useBusinessScope({ fallback: 'all' });
  const payouts = useBusinessPayouts({ range: 'all', channelId: scope.apiParams.channelId }, { enabled: PASSES_OPEN });
  return (
    <BusinessPage
      title={words.title}
      scope={scope}
      periods={false}
      query={payouts}
      what={words.failed}
      skeleton={<div aria-hidden="true" className="grid gap-6 lg:grid-cols-2"><Skeleton className="h-64 rounded-2xl" /><Skeleton className="h-64 rounded-2xl" /></div>}
    >
      {({ scope: { passCount }, card: { channels }, crypto, payoutChoices }) => (passCount === 0 ? <NoPass /> : (
        <div className="grid items-start gap-6 lg:grid-cols-2">
          {channels.map((channel) => <Bank key={channel.channelId} channel={channel} named={channels.length > 1} />)}
          {(crypto.lines.length > 0 || payoutChoices.some(({ preference }) => preference === 'crypto')) && <Wallet crypto={crypto} />}
        </div>
      ))}
    </BusinessPage>
  );
}
