import React, { useState } from 'react';
import { useWallet } from '../../../../hooks/useWallet';
import type { CreatorSettlementPreference, PublishPassRequest } from '../../../../types/pass';
import { hubCreatePass } from '../../../copy/hubCreatePass';
import { Button, Field, InfoTip, Input, Segmented } from '../../../ui';

const words = hubCreatePass.review;
const ADDRESS = /^0x[0-9a-fA-F]{40}$/;

const short = (address: string) => `${address.slice(0, 6)}…${address.slice(-4)}`;

/** How the creator's share is paid. Nothing is chosen for them. */
export interface Payout {
  preference: CreatorSettlementPreference | '';
  /** A wallet typed by hand; empty for the connected one. */
  address: string;
}

export interface PayoutProblems {
  preference?: string;
  address?: string;
}

/** Euros go through the bank: only USDC needs a wallet. */
export function payoutProblems({ preference, address }: Payout, linkedWallet: string | undefined): PayoutProblems {
  if (!preference) return { preference: words.payoutNeeded };
  if (preference === 'fiat') return {};
  const typed = address.trim();
  if (typed) return ADDRESS.test(typed) ? {} : { address: words.walletWrong };
  return linkedWallet ? {} : { address: words.walletNeeded };
}

export function payoutRequest({ preference, address }: Payout): PublishPassRequest {
  const typed = address.trim();
  return { creator_settlement_preference: preference || undefined, ...(preference === 'crypto' && typed && { payout_address: typed }) };
}

export const useLinkedWallet = (): string | undefined => useWallet().data?.walletAddress || undefined;

export interface PayoutFieldsProps {
  payout: Payout;
  problems: PayoutProblems;
  linkedWallet?: string;
  disabled: boolean;
  onChange: (payout: Payout) => void;
}

export function PayoutFields({ payout, problems, linkedWallet, disabled, onChange }: PayoutFieldsProps) {
  const [other, setOther] = useState(Boolean(payout.address));
  const typing = other || !linkedWallet;
  return (
    <section aria-labelledby="pass-payout" className="space-y-5">
      <div data-invalid={Boolean(problems.preference)}>
        <div className="mb-3 flex items-center gap-1.5">
          <h3 id="pass-payout" className="text-ui font-semibold text-st-fg">{words.payout}</h3>
          <InfoTip label={words.payout}>{words.payoutInfo}</InfoTip>
        </div>
        <Segmented<Payout['preference']>
          label={words.payout}
          value={payout.preference}
          disabled={disabled}
          options={[{ value: 'fiat', label: words.payouts.fiat }, { value: 'crypto', label: words.payouts.crypto }]}
          onChange={(preference) => onChange({ ...payout, preference })}
        />
        {problems.preference && <p role="alert" className="mt-1.5 text-ui-xs text-st-danger-fg">{problems.preference}</p>}
      </div>
      {payout.preference === 'crypto' && (typing ? (
        <div className="space-y-2">
          <Field label={words.wallet} info={words.walletInfo} error={problems.address}>
            <Input autoComplete="off" spellCheck={false} disabled={disabled} value={payout.address} placeholder={words.walletExample} className="font-mono text-ui-sm" onChange={({ target }) => onChange({ ...payout, address: target.value })} />
          </Field>
          {linkedWallet && <Button size="sm" variant="ghost" className="-ml-2.5" disabled={disabled} onClick={() => { setOther(false); onChange({ ...payout, address: '' }); }}>{words.linkedWallet}</Button>}
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-ui-sm text-st-fg-2">
          <p>{words.walletLinked} <span title={linkedWallet} className="ml-1 font-mono text-st-fg">{short(linkedWallet)}</span></p>
          <Button size="sm" disabled={disabled} onClick={() => setOther(true)}>{words.otherWallet}</Button>
        </div>
      ))}
    </section>
  );
}
