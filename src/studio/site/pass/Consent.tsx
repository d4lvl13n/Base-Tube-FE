import React from 'react';
import {
  CREATOR_PASS_TERMS_PATH, creatorContactConsentText, PASS_BUYER_DISCLOSURE_TEXT, PASS_TERMS_OF_SALE_PATH, PASSES_PRIVACY_ANCHOR,
  TERMS_TEXT, WITHDRAWAL_TEXT, type SaleConsentPublic,
} from '../../../constants/passConsent';
import { pass as copy } from '../../copy/pass';
import { Checkbox } from '../../ui';
import type { PassCheckout } from './usePassCheckout';

const NewTab = ({ href, children }: { href: string; children: React.ReactNode }) => (
  <a href={href} target="_blank" rel="noopener noreferrer" className="rounded-sm text-st-fg underline underline-offset-2">{children}</a>
);

/** Its named parts become links. The sentence itself never changes: its exact text is recorded with the purchase. */
function withLinks(text: string, links: ReadonlyArray<{ phrase: string; href: string }>): React.ReactNode[] {
  const next = links.map((link) => ({ ...link, at: text.indexOf(link.phrase) })).filter(({ at }) => at >= 0).sort((a, b) => a.at - b.at)[0];
  if (!next) return [text];
  const end = next.at + next.phrase.length;
  return [text.slice(0, next.at), <NewTab key={`${next.phrase}-${text.length}`} href={next.href}>{next.phrase}</NewTab>, ...withLinks(text.slice(end), links)];
}

/** The two boxes without which nothing is sold, the one that is free to leave empty, and what the creator will know. */
export function Consent({ sentences, creator, checkout, disabled }: { sentences?: SaleConsentPublic; creator?: string | null; checkout: PassCheckout; disabled?: boolean }) {
  const { terms, setTerms, withdrawal, setWithdrawal, contact, setContact } = checkout;
  return (
    <div className="space-y-3.5">
      <Checkbox
        checked={terms}
        onChange={setTerms}
        disabled={disabled}
        label={withLinks(sentences?.terms_text ?? TERMS_TEXT, [{ phrase: 'Terms of Sale', href: PASS_TERMS_OF_SALE_PATH }, { phrase: 'Creator Pass Terms', href: CREATOR_PASS_TERMS_PATH }])}
      />
      <Checkbox
        checked={withdrawal}
        onChange={setWithdrawal}
        disabled={disabled}
        label={withLinks(sentences?.withdrawal_text ?? WITHDRAWAL_TEXT, [{ phrase: '14-day right of withdrawal', href: `${PASS_TERMS_OF_SALE_PATH}#withdrawal` }])}
      />
      <Checkbox checked={contact} onChange={setContact} disabled={disabled} label={creatorContactConsentText(creator)} />
      <p className="text-ui-xs text-st-fg-2">{PASS_BUYER_DISCLOSURE_TEXT} <NewTab href={PASSES_PRIVACY_ANCHOR}>{copy.pay.creatorsSee}</NewTab></p>
    </div>
  );
}
