import React from 'react';
import { DECIDED_RESALE_TERMS, pctText } from '../../../utils/passTerms';
import { MIN_PRICE_TIERS, MIN_TIER_SIZE, maxTierCountFor } from '../../../utils/passPricing';
import { hubMonetization } from '../../copy/hubMonetization';
import { cn, Disclosure, Field, Input, Notice, Segmented, Select } from '../../ui';
import { amountText, readAmount, wholeText } from './readNumber';
import { CURRENCIES, type Simulation } from './useSimulation';

const words = hubMonetization.simulator;

interface NumberInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange'> {
  onText: (text: string) => void;
  /** No cents. */
  whole?: boolean;
  percent?: boolean;
}

/** A number as text: a person may write 5,000 or 12,50. It takes the id and descriptions of its `Field`. */
function NumberInput({ onText, whole = false, percent = false, ...rest }: NumberInputProps) {
  return (
    <span className="relative block">
      <Input type="text" autoComplete="off" inputMode={whole ? 'numeric' : 'decimal'} onChange={(event) => onText((whole ? wholeText : amountText)(event.target.value))} {...rest} className={cn('tabular-nums', percent && 'pr-9')} />
      {percent && <span aria-hidden="true" className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-st-fg-3">{words.percent}</span>}
    </span>
  );
}

/** What the estimate is made from. The pass itself is left out when a form beside the simulator already asks for it. */
export function SimulatorFields({ simulation, className }: { simulation: Simulation; className?: string }) {
  const { fields, change, linked, passPrice } = simulation;
  return (
    <div className={cn('space-y-5', className)}>
      <Field label={words.audience} info={words.audienceInfo}>
        <NumberInput whole value={fields.audience} onText={(audience) => change({ audience })} />
      </Field>
      <Field label={words.share} info={words.shareInfo}>
        <NumberInput percent value={fields.buyerShare} onText={(buyerShare) => change({ buyerShare })} />
      </Field>
      {!linked && <PassFields simulation={simulation} />}
      <Disclosure summary={words.resales} value={words.resalesSummary(pctText(readAmount(fields.resold)))} className="border-t">
        <div className="space-y-5 pt-2">
          <Field label={words.resold} info={words.resoldInfo(pctText(DECIDED_RESALE_TERMS.creatorPct))}>
            <NumberInput percent value={fields.resold} onText={(resold) => change({ resold })} />
          </Field>
          <Field label={words.resalePrice} info={words.resalePriceInfo}>
            <NumberInput value={fields.resalePrice} placeholder={passPrice > 0 ? String(passPrice) : undefined} onText={(resalePrice) => change({ resalePrice })} />
          </Field>
        </div>
      </Disclosure>
    </div>
  );
}

function PassFields({ simulation: { fields, change, typedCap, gridError } }: { simulation: Simulation }) {
  return (
    <>
      <Field label={words.cap} info={words.capInfo}>
        <NumberInput whole value={fields.cap} onText={(next) => change({ cap: next })} />
      </Field>
      <Segmented
        block
        label={words.pricing}
        value={fields.tiered ? 'tiers' : 'one'}
        options={[{ value: 'one', label: words.onePrice }, { value: 'tiers', label: words.tiers }]}
        onChange={(pricing) => change({ tiered: pricing === 'tiers' })}
      />
      <div className="grid grid-cols-2 gap-3">
        <Field label={fields.tiered ? words.startPrice : words.price}>
          <NumberInput value={fields.price} onText={(price) => change({ price })} />
        </Field>
        <Field label={words.currency}>
          <Select value={fields.currency} onChange={(event) => change({ currency: event.target.value })}>
            {CURRENCIES.map((code) => <option key={code} value={code}>{code}</option>)}
          </Select>
        </Field>
        {fields.tiered && (
          <>
            <Field label={words.finalPrice}>
              <NumberInput value={fields.finalPrice} onText={(finalPrice) => change({ finalPrice })} />
            </Field>
            <Field label={words.tierCount} info={words.tierCountInfo(MIN_PRICE_TIERS, Math.max(MIN_PRICE_TIERS, maxTierCountFor(typedCap)), MIN_TIER_SIZE)}>
              <NumberInput whole value={fields.tierCount} onText={(tierCount) => change({ tierCount })} />
            </Field>
          </>
        )}
      </div>
      {gridError && <Notice tone="warning">{gridError}</Notice>}
    </>
  );
}
