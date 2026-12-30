import React from 'react';
import { useBusinessPayouts } from '../../../hooks/useCreatorBusiness';
import { hubBusiness } from '../../copy/hubBusiness';
import type { PayoutsResponse } from '../../../types/creatorBusiness';
import { ButtonLink, Disclosure, InfoTip, Panel, Row, Rows, Skeleton } from '../../ui';
import { PASSES_OPEN } from '../nav';
import { BusinessPage } from './BusinessPage';
import { READINESS_ID, screenWords } from './businessFormat';
import { NoPass } from './NextStepPanel';
import { PayoutLines } from './PayoutLines';
import { StripeAccount } from './StripeAccount';
import { StripeBalance } from './StripeBalance';
import { useBusinessScope } from './useBusinessScope';

const words = hubBusiness.payouts;

const Title = ({ name, children }: { name: string; children: React.ReactNode }) => (
  <span className="flex items-center gap-1.5">{name}<InfoTip label={name}>{children}</InfoTip></span>
);

/** Card sales go to each channel's own Stripe account: what it received, and what it still needs. */
function CardSales({ data, search }: { data: PayoutsResponse; search: string }) {
  const { channels } = data.card;
  const notReady = channels.some(({ stripeAccount }) => !stripeAccount.canReceiveCardMoney);
  return (
    <Panel
      title={<Title name={words.card}>{words.cardInfo}</Title>}
      actions={notReady && <ButtonLink size="sm" variant="ghost" className="max-sm:-ml-2.5" to={`/creator-hub/business${search}#${READINESS_ID}`}>{words.everyStep}</ButtonLink>}
    >
      <ul className="space-y-10">
        {channels.map(({ channelId, name, stripeAccount, lines }) => (
          <li key={channelId} className="space-y-5">
            {channels.length > 1 && <h3 className="truncate text-ui font-semibold text-st-fg">{name}</h3>}
            {lines.length
              ? <PayoutLines lines={lines} lastPaidAt={(line) => line.lastSettledAt} />
              : <p className="text-ui-sm text-st-fg-2">{data.range ? words.noCardInPeriod : words.noCard}</p>}
            {!stripeAccount.canReceiveCardMoney && <StripeAccount channelId={channelId} returnTo="payouts" unknown={<p className="text-ui-sm text-st-warning-fg">{stripeAccount.summary}</p>} />}
          </li>
        ))}
      </ul>
    </Panel>
  );
}

/** Crypto sales go to a wallet per pass, through a split that runs on the chain. */
function CryptoSales({ data }: { data: PayoutsResponse }) {
  const { lines, destinations } = data.crypto;
  return (
    <Panel title={<Title name={words.crypto}>{words.cryptoInfo}</Title>} bodyClassName="space-y-8">
      {lines.length
        ? <PayoutLines lines={lines} lastPaidAt={(line) => line.lastDistributionAt} />
        : <p className="text-ui-sm text-st-fg-2">{data.range ? words.noCryptoInPeriod : words.noCrypto}</p>}
      {destinations.length > 0 && (
        <div>
          <h3 className="mb-3 text-ui font-semibold text-st-fg">{words.destinations}</h3>
          <ul className="space-y-4 text-ui-sm">
            {destinations.map(({ walletMasked, routing, routingLabel, passes }) => (
              <li key={`${walletMasked}/${routing}`} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
                <span className={walletMasked ? 'font-mono text-st-fg' : 'text-st-warning-fg'}>{walletMasked ?? words.noWallet}</span>
                <span className="flex flex-wrap gap-x-4 text-st-fg-2"><span>{routingLabel}</span><span className="tabular-nums">{hubBusiness.passes(passes)}</span></span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Panel>
  );
}

/**
 * Where the earnings are. First what Stripe holds and sends to the bank, read live; then what
 * each way of selling brought in, from what the API stored.
 */
export default function PayoutsPage() {
  // "Where is my money" is asked about all of it, unless a period is chosen.
  const scope = useBusinessScope({ fallback: 'all' });
  const payouts = useBusinessPayouts(scope.apiParams, { enabled: PASSES_OPEN });
  return (
    <BusinessPage
      title={words.title}
      scope={scope}
      query={payouts}
      what={words.failed}
      skeleton={<div aria-hidden="true" className="grid gap-6 lg:grid-cols-2"><Skeleton className="h-64 rounded-2xl" /><Skeleton className="h-64 rounded-2xl" /></div>}
    >
      {(data) => (data.scope.passCount === 0 ? <NoPass /> : (
        <>
          {data.card.channels.filter(({ stripeAccount }) => stripeAccount.canReceiveCardMoney).map(({ channelId, name }, _, ready) => (
            <StripeBalance key={channelId} channelId={channelId} name={ready.length > 1 ? name : undefined} />
          ))}
          <div className="grid items-start gap-6 lg:grid-cols-2">
            <CardSales data={data} search={scope.linkSearch()} />
            <CryptoSales data={data} />
          </div>
          {data.payoutChoices.length > 0 && (
            <Panel title={words.choices}>
              <Rows>{data.payoutChoices.map(({ preference, label, passes }) => <Row key={preference ?? 'none'} label={label}>{hubBusiness.passes(passes)}</Row>)}</Rows>
            </Panel>
          )}
          {data.notes.length > 0 && (
            <Panel bodyClassName="px-5 py-1.5">
              <Disclosure summary={words.notes}><ul className="space-y-2 text-ui-sm text-st-fg-2">{data.notes.map((note) => <li key={note}>{screenWords(note)}</li>)}</ul></Disclosure>
            </Panel>
          )}
        </>
      ))}
    </BusinessPage>
  );
}
