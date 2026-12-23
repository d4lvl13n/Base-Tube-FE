import React from 'react';
import type { Pass } from '../../../../types/pass';
import { gridOf } from '../../../../utils/passPricing';
import { maxPerBuyerOf, pctText, resaleTermsOf, supplyCapOf } from '../../../../utils/passTerms';
import { hubCreatePass } from '../../../copy/hubCreatePass';
import { InfoTip, Panel, Row, Rows } from '../../../ui';
import { formatCount } from '../../business/businessFormat';
import { CREATOR_PRIMARY_PCT } from '../../monetization/revenueModel';
import { passPriceText } from '../passHelpers';
import { PriceTable } from '../PriceTable';

const words = hubCreatePass.review;

const Explained = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <span className="flex items-center gap-1.5">{label}<InfoTip label={label}>{children}</InfoTip></span>
);

/** What publishing settles for good, and what stays open. Read from the saved draft: that is what is published. */
export function PassPromise({ pass, children }: { pass: Pass; /** The last thing to settle: how the creator is paid. */ children: React.ReactNode }) {
  const cap = supplyCapOf(pass);
  const limit = maxPerBuyerOf(pass);
  const resale = resaleTermsOf(pass);
  const grid = gridOf(pass);
  return (
    <div className="space-y-4">
      <Panel title={words.fixed}>
        <Rows>
          <Row label={words.price}>{passPriceText(pass)}</Row>
          <Row label={words.cap}>{cap ? formatCount(cap) : words.notSet}</Row>
          {limit && <Row label={words.limit}>{formatCount(limit)}</Row>}
          <Row label={<Explained label={words.resale}>{words.resaleInfo(pctText(resale.platformPct), pctText(resale.sellerPct), pctText(CREATOR_PRIMARY_PCT))}</Explained>}>{pctText(resale.creatorPct)}</Row>
        </Rows>
        {grid.length >= 2 && <div className="-mx-3 mt-6"><PriceTable rows={grid} currency={pass.currency} /></div>}
        <div className="mt-8">{children}</div>
      </Panel>
      <Panel title={words.open}>
        <Rows>
          <Row label={words.text}>{words.textValue}</Row>
          <Row label={<Explained label={words.videos}>{words.videosInfo}</Explained>}>{words.addOnly}</Row>
        </Rows>
      </Panel>
    </div>
  );
}
