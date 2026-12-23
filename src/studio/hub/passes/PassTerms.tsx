import React from 'react';
import type { PassSummary } from '../../../types/creatorBusiness';
import type { Pass } from '../../../types/pass';
import { GRID_FROZEN_AFTER_FIRST_SALE, gridOf } from '../../../utils/passPricing';
import { FROZEN_AFTER_FIRST_SALE, maxPerBuyerOf, pctText, resaleCreatorSentence, resaleTermsOf, supplyCapOf } from '../../../utils/passTerms';
import { hubPasses } from '../../copy/hubPasses';
import { CopyField, Disclosure, InfoTip, Panel, Row, Rows } from '../../ui';
import { formatCount, formatMinor } from '../business/businessFormat';
import { passPriceText, soldCount } from './passHelpers';
import { PriceTable } from './PriceTable';

const words = hubPasses.terms;
/** Resales are settled in USDC, which has six decimals. */
const RESALE = { currency: 'USDC', decimals: 6 };

const Explained = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <span className="flex items-center gap-1.5">{label}<InfoTip label={label}>{children}</InfoTip></span>
);

/** What the pass promises its holders: its price, how many exist, and what a resale pays. */
export function PassTerms({ pass, price }: { pass: Pass; price?: PassSummary['price'] }) {
  const grid = gridOf(pass);
  const tiered = grid.length >= 2;
  const rows = pass.tier_sales && pass.tier_sales.length >= 2 ? pass.tier_sales : grid;
  const cap = supplyCapOf(pass);
  const perPerson = maxPerBuyerOf(pass);
  const resale = resaleTermsOf(pass);
  const activity = pass.resale_activity;
  return (
    <Panel title={words.title}>
      <Rows>
        {!tiered && <Row label={<Explained label={words.price}>{FROZEN_AFTER_FIRST_SALE}</Explained>}>{passPriceText(pass, price)}</Row>}
        <Row label={words.sold}>{cap ? hubPasses.soldOf(soldCount(pass), cap) : formatCount(soldCount(pass))}</Row>
        {!cap && <Row label={words.supply}>{words.notSet}</Row>}
        {perPerson && <Row label={words.perPerson}>{words.upTo(perPerson)}</Row>}
      </Rows>
      {tiered && (
        <section aria-labelledby="pass-tiers" className="mt-8">
          <h3 id="pass-tiers" className="mb-1 text-ui font-semibold text-st-fg"><Explained label={hubPasses.prices.label}><span className="block">{words.refundedTier}</span><span className="mt-2 block">{GRID_FROZEN_AFTER_FIRST_SALE}</span></Explained></h3>
          <div className="-mx-3"><PriceTable rows={rows} currency={pass.currency} /></div>
        </section>
      )}
      <Disclosure summary={words.more} className="mt-5">
        <Rows>
          <Row label={<Explained label={words.royalty}>{resaleCreatorSentence(resale)}</Explained>}>{pctText(resale.creatorPct)}</Row>
          {activity && <Row label={words.resales}>{formatCount(activity.settledResales)}</Row>}
          {activity && <Row label={words.royalties}>{formatMinor(Number(activity.royaltyAtomic), RESALE.currency, RESALE.decimals)}</Row>}
        </Rows>
        {pass.lock_address && <CopyField mono label={words.contract} value={pass.lock_address} className="mt-5" />}
      </Disclosure>
    </Panel>
  );
}
