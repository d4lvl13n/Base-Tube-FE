import React from 'react';
import { MIN_TIERED_SUPPLY, MIN_TIER_SIZE, MIN_PRICE_TIERS, MAX_PRICE_TIERS, DEFAULT_TIER_COUNT } from '../../../../utils/passPricing';
import { hubCreatePass } from '../../../copy/hubCreatePass';
import { Button, cn, Field, InfoTip, Segmented, Select } from '../../../ui';
import { CountInput, MoneyInput } from './NumberInputs';
import { DEFAULT_CURRENCY, changed, withLimitInBounds, type Problems } from './passForm';
import { TierGrid } from './TierGrid';
import type { PassForm, PricingMode } from './types';

const words = hubCreatePass.details;
const CURRENCIES = ['USD', 'EUR', 'GBP'];
const TIER_COUNTS = Array.from({ length: MAX_PRICE_TIERS - MIN_PRICE_TIERS + 1 }, (_, index) => String(index + MIN_PRICE_TIERS));

export interface TermsFieldsProps {
  form: PassForm;
  problems: Problems;
  /** The draft is saved: the server takes no other currency for it. */
  currencyFixed: boolean;
  onChange: (next: (form: PassForm) => PassForm) => void;
  onEstimate: () => void;
}

/** What is promised to customers: how many passes exist, how many each may buy, and what they cost. */
export function TermsFields({ form, problems, currencyFixed, onChange, onEstimate }: TermsFieldsProps) {
  const set = (patch: Partial<PassForm>) => onChange((now) => changed(now, patch));
  const tiered = form.pricing_mode === 'tiered';
  const hasGrid = Boolean(form.price_tiers?.length);
  const tiersAllowed = (form.supply_cap ?? 0) >= MIN_TIERED_SUPPLY;
  return (
    <section aria-labelledby="pass-terms" className="space-y-5">
      <header className="flex min-h-8 flex-wrap items-center justify-between gap-3">
        <h2 id="pass-terms" className="text-title font-semibold text-st-fg">{words.terms}</h2>
        <Button size="sm" onClick={onEstimate}>{words.estimate}</Button>
      </header>
      <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">
        <Field label={words.cap} info={words.capInfo} error={problems.supply_cap}>
          <CountInput value={form.supply_cap} onValue={(supply_cap) => set({ supply_cap })} onBlur={() => onChange(withLimitInBounds)} />
        </Field>
        <Field label={words.limit} info={words.limitInfo} error={problems.max_per_buyer}>
          <CountInput value={form.max_per_buyer} onValue={(max_per_buyer) => set({ max_per_buyer })} />
        </Field>
      </div>
      <div>
        <p className="mb-1.5 flex min-h-5 items-center gap-1.5 text-ui-sm font-medium text-st-fg">
          <span aria-hidden="true">{words.pricing}</span>
          <InfoTip label={words.pricing}>{words.tiersInfo(MIN_TIERED_SUPPLY)}</InfoTip>
        </p>
        <Segmented<PricingMode>
          label={words.pricing}
          value={form.pricing_mode ?? 'single'}
          options={[{ value: 'single', label: words.onePrice }, { value: 'tiered', label: words.tiers, disabled: !tiersAllowed && !tiered }]}
          onChange={(pricing_mode) => set({ pricing_mode })}
        />
      </div>
      <div className={cn('grid grid-cols-2 gap-x-4 gap-y-5', tiered && 'lg:grid-cols-4')}>
        <Field label={tiered ? words.startPrice : words.price} error={problems.price_cents}>
          <MoneyInput value={form.price_cents} onValue={(price_cents) => set({ price_cents })} />
        </Field>
        {tiered && (
          <>
            <Field label={words.finalPrice} info={words.finalPriceInfo} error={problems.final_price_cents}>
              <MoneyInput value={form.final_price_cents} onValue={(final_price_cents) => set({ final_price_cents })} />
            </Field>
            {/* No grid could be made: too many tiers for the passes, or for the gap between the two prices. */}
            <Field label={words.tierCount} info={words.tierCountInfo(MIN_TIER_SIZE)} error={!hasGrid && problems.price_tiers}>
              <Select value={String(form.tier_count ?? DEFAULT_TIER_COUNT)} onChange={({ target }) => set({ tier_count: Number(target.value) })}>
                {TIER_COUNTS.map((count) => <option key={count} value={count}>{count}</option>)}
              </Select>
            </Field>
          </>
        )}
        <Field label={words.currency} info={currencyFixed && words.currencyFixed}>
          <Select value={form.currency || DEFAULT_CURRENCY} disabled={currencyFixed} onChange={({ target }) => set({ currency: target.value })}>
            {CURRENCIES.map((code) => <option key={code} value={code}>{code}</option>)}
          </Select>
        </Field>
      </div>
      {tiered && hasGrid && <TierGrid form={form} problem={problems.price_tiers} onChange={onChange} />}
    </section>
  );
}
