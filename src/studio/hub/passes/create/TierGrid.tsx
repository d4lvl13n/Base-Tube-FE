import React from 'react';
import { STEEP_GRID_RATIO, firstPriceReach, gridRatio, priceText, revenueLevels, validateTiers, type PriceTierDto } from '../../../../utils/passPricing';
import { pctText } from '../../../../utils/passTerms';
import { hubCreatePass } from '../../../copy/hubCreatePass';
import { Button, Disclosure, Notice, Row, Rows, Table, type TableColumn } from '../../../ui';
import { formatMinor } from '../../business/businessFormat';
import { CREATOR_PRIMARY_PCT } from '../../monetization/revenueModel';
import { CountInput, MoneyInput } from './NumberInputs';
import { DEFAULT_CURRENCY, withTier } from './passForm';
import type { PassForm } from './types';

const words = hubCreatePass.grid;

export interface TierGridProps {
  form: PassForm;
  problem?: string;
  onChange: (next: (form: PassForm) => PassForm) => void;
}

/** The grid built from the entries above, editable tier by tier, and what it means for customers. */
export function TierGrid({ form, problem, onChange }: TierGridProps) {
  const tiers = form.price_tiers ?? [];
  const set = (index: number, patch: Partial<PriceTierDto>) => onChange((now) => withTier(now, index, patch));
  const columns: TableColumn<PriceTierDto & { index: number }>[] = [
    { key: 'tier', header: words.tier, cell: ({ index }) => <span className="tabular-nums text-st-fg">{index + 1}</span> },
    { key: 'passes', header: words.passes, cell: ({ index, size }) => <CountInput aria-label={words.passesOf(index + 1)} value={size} onValue={(next) => set(index, { size: next ?? NaN })} className="w-24 sm:w-32" /> },
    { key: 'price', header: words.price, cell: ({ index, priceCents }) => <MoneyInput aria-label={words.priceOf(index + 1)} value={priceCents} onValue={(next) => set(index, { priceCents: next ?? NaN })} className="w-24 sm:w-32" /> },
  ];
  return (
    <div className="space-y-4">
      <div data-invalid={Boolean(problem)}>
        <Table label={words.label} columns={columns} rows={tiers.map((tier, index) => ({ ...tier, index }))} rowKey={(row) => String(row.index)} />
      </div>
      {problem && <p role="alert" className="text-ui-xs text-st-danger-fg">{problem}</p>}
      {validateTiers(tiers, form.supply_cap) === true && <GridEffects tiers={tiers} form={form} onLimit={(max_per_buyer) => onChange((now) => ({ ...now, max_per_buyer }))} />}
    </div>
  );
}

function GridEffects({ tiers, form, onLimit }: { tiers: PriceTierDto[]; form: PassForm; onLimit: (limit: number) => void }) {
  const currency = form.currency || DEFAULT_CURRENCY;
  const { wholeTier, suggestedLimit } = firstPriceReach(tiers, form.max_per_buyer, currency);
  const ratio = gridRatio(tiers);
  const [first] = tiers;
  const reach = words.reach(Math.ceil(first.size / Math.max(1, form.max_per_buyer ?? 1)), first.size, priceText(first.priceCents, currency));
  return (
    <>
      {wholeTier
        ? <Notice tone="warning" title={words.wholeTier} action={suggestedLimit && <Button size="sm" onClick={() => onLimit(suggestedLimit)}>{words.lowerLimit(suggestedLimit)}</Button>}><p>{reach}</p></Notice>
        : <p className="text-ui-sm text-st-fg-2">{reach}</p>}
      {ratio > STEEP_GRID_RATIO && <Notice title={words.steep(String(ratio))}><p>{words.steepWhy}</p></Notice>}
      <Disclosure summary={words.keep} value={words.keepShare(pctText(CREATOR_PRIMARY_PCT))}>
        <Rows>
          {revenueLevels(tiers).map(({ pct, units, buyersPayCents }) => (
            <Row key={pct} label={words.sold(pct, units)}>{formatMinor(Math.round((buyersPayCents * CREATOR_PRIMARY_PCT) / 100), currency, 2, { locale: 'en-US' })}</Row>
          ))}
        </Rows>
      </Disclosure>
    </>
  );
}
