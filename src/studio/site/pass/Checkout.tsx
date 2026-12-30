import React from 'react';
import { CircleAlert, Minus, Play, Plus } from 'lucide-react';
import { WITHDRAWAL_TEXT } from '../../../constants/passConsent';
import type { CryptoPurchasePhase } from '../../../types/onchainPass';
import type { Pass } from '../../../types/pass';
import { publicSaleCopy } from '../../../utils/passSaleCopy';
import type { PassPricingDto } from '../../../utils/passPricing';
import { pass as copy } from '../../copy/pass';
import { common } from '../../copy/common';
import { Button, ButtonLink, cn, Disclosure, IconButton, Notice, Segmented, Spinner } from '../../ui';
import { StagePanel } from '../watch/StagePanel';
import { Consent } from './Consent';
import { money, unitPriceOf } from './offer';
import { channelOf } from './PassStage';
import { usePassCheckout, type PassCheckout, type PayMethod } from './usePassCheckout';

const words = copy.pay;
const METHODS = (['card', 'crypto'] as const).map((value) => ({ value, label: words.methods[value] }));
const TEST_NETWORK = process.env.REACT_APP_TESTNET_MODE === 'true';

export interface CheckoutProps {
  pass: Pass;
  open: boolean;
  onOpen: () => void;
  onClose: () => void;
  onPriceMoved: () => void;
  className?: string;
}

/** Buying, beside the picture of the pass: how many, the boxes to tick, and one button. */
export function Checkout({ pass, open, onOpen, onClose, onPriceMoved, className }: CheckoutProps) {
  const checkout = usePassCheckout(pass, { onOpen, onPriceMoved });
  if (!open) return null;
  if (checkout.following) return <StagePanel title={words.title} onClose={onClose} className={className}><WalletPayment pass={pass} checkout={checkout} /></StagePanel>;
  return <StagePanel title={words.title} onClose={onClose} className={className} footer={<Pay pass={pass} checkout={checkout} />}><Form pass={pass} checkout={checkout} /></StagePanel>;
}

function Form({ pass, checkout }: { pass: Pass; checkout: PassCheckout }) {
  const { method, chooseMethod, quantity, setQuantity, most, limit, pricing, busy, buyable } = checkout;
  const closed = !buyable && publicSaleCopy({ ...pass, can_purchase: false, pricing });
  if (closed) return <Notice title={closed.headline}>{closed.body}</Notice>;
  return (
    <div className="space-y-6">
      <Segmented<PayMethod> block label={words.method} value={method} options={METHODS} onChange={chooseMethod} disabled={busy} />
      {method === 'crypto' && TEST_NETWORK && <Notice title={words.testNetwork} />}
      <div>
        <div className="flex items-center justify-between gap-4">
          <span id="pass-quantity" className="text-ui font-medium text-st-fg">{words.quantity}</span>
          <div role="group" aria-labelledby="pass-quantity" className="flex items-center gap-1">
            <IconButton label={words.fewer} tooltip={false} variant="secondary" disabled={busy || quantity <= 1} onClick={() => setQuantity(quantity - 1)}><Minus aria-hidden="true" /></IconButton>
            <output aria-live="polite" className="w-10 text-center text-ui font-medium tabular-nums text-st-fg">{quantity}</output>
            <IconButton label={words.more} tooltip={false} variant="secondary" disabled={busy || quantity >= most} onClick={() => setQuantity(quantity + 1)}><Plus aria-hidden="true" /></IconButton>
          </div>
        </div>
        {limit && <p className="mt-1.5 text-ui-sm text-st-fg-2">{limit}</p>}
        <Prices pricing={pricing} currency={pass.currency} />
      </div>
      <Consent sentences={pass.sale_consent} creator={channelOf(pass)?.name} checkout={checkout} disabled={busy} />
    </div>
  );
}

/** Every price of a pass that costs more as it sells. */
function Prices({ pricing, currency }: { pricing: PassPricingDto; currency?: string }) {
  if (pricing.mode !== 'tiered' || pricing.tiers.length < 2) return null;
  return (
    <Disclosure summary={words.prices} className="mt-2">
      <ol className="space-y-1.5 text-ui-sm tabular-nums">
        {pricing.tiers.map(({ size, priceCents, state }, index) => (
          <li key={index} className={cn('flex gap-4', state === 'current' ? 'font-medium text-st-fg' : state === 'sold' ? 'text-st-fg-3' : 'text-st-fg-2')}>
            <span className="flex-1">{words.tier(size)}</span>
            {state !== 'upcoming' && <span>{state === 'current' ? words.now : words.sold}</span>}
            <span className="w-20 text-right">{money(priceCents, currency)}</span>
          </li>
        ))}
      </ol>
    </Disclosure>
  );
}

function Pay({ pass, checkout }: { pass: Pass; checkout: PassCheckout }) {
  const { method, quantity, unitCents, pricing, problem, agreed, buyable, busy, pay, walletConnected } = checkout;
  const total = unitCents == null ? unitPriceOf(pass, pricing) : money(unitCents * quantity, pass.currency);
  return (
    <>
      {problem && <p role="alert" className="mb-3 text-ui-sm text-st-danger-fg">{problem}</p>}
      <p className="mb-3 flex items-baseline justify-between gap-4 tabular-nums"><span className="text-ui text-st-fg-2">{words.total}</span><span className="text-heading font-semibold text-st-fg">{total}</span></p>
      <Button block size="lg" variant="primary" loading={busy} disabled={!agreed || !buyable} onClick={() => void pay()}>
        {method === 'card' ? words.withCard : walletConnected ? words.withWallet : words.connect}
      </Button>
    </>
  );
}

const STEPS: Partial<Record<CryptoPurchasePhase, string>> = {
  reserving: words.steps.reserving,
  'awaiting-signature': words.steps.signing,
  'tx-pending': words.steps.sending,
  confirming: words.steps.confirming,
  polling: words.steps.confirming,
};
/** The payment has left the wallet: the page is no longer needed. */
const LEFT: readonly CryptoPurchasePhase[] = ['tx-pending', 'confirming', 'polling'];

/** What the wallet's payment is doing, in place of the form. */
function WalletPayment({ pass, checkout }: { pass: Pass; checkout: PassCheckout }) {
  const { wallet: { phase, message, explorerUrl, conflict }, payAgain, backToForm } = checkout;
  const proof = explorerUrl && <a href={explorerUrl} target="_blank" rel="noopener noreferrer" className="mt-5 inline-block rounded-sm text-ui-sm text-st-fg-2 underline underline-offset-2 hover:text-st-fg">{words.transaction}</a>;
  if (phase === 'completed') {
    return (
      <div role="status" className="pt-2">
        <p className="text-heading font-semibold text-st-fg">{words.done}</p>
        <ButtonLink block variant="solid" size="lg" to={`/watch/${pass.id}`} className="mt-5"><Play aria-hidden="true" className="fill-current" />{copy.sale.watch}</ButtonLink>
        <p className="mt-5 text-ui-xs text-st-fg-2">{WITHDRAWAL_TEXT}</p>
        {proof}
      </div>
    );
  }
  if (phase === 'failed') {
    return (
      <div role="alert" className="pt-2">
        <p className="flex items-start gap-2.5 text-title font-semibold text-st-fg"><CircleAlert aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-st-danger-fg" />{words.notDone}</p>
        {message && <p className="mt-2 break-words text-ui text-st-fg-2">{message}</p>}
        <div className="mt-5 flex flex-wrap gap-2">
          {!conflict && <Button variant="solid" onClick={() => void payAgain()}>{words.again}</Button>}
          <Button onClick={backToForm}>{common.back}</Button>
        </div>
        {proof}
      </div>
    );
  }
  return (
    <div role="status" className="pt-2">
      <p className="flex items-center gap-3 text-title font-semibold text-st-fg"><Spinner className="size-5" />{STEPS[phase] ?? words.steps.reserving}</p>
      {LEFT.includes(phase) && <p className="mt-2 text-ui text-st-fg-2">{words.canClose}</p>}
      {proof}
    </div>
  );
}
