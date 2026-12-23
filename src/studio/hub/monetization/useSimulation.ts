import { useMemo, useState } from 'react';
import { buildTiers, DEFAULT_TIER_COUNT, type PriceTierDto } from '../../../utils/passPricing';
import { DECIDED_RESALE_TERMS } from '../../../utils/passTerms';
import { readAmount, readWhole } from './readNumber';
import { simulate } from './revenueModel';

/** The pass in the form beside the simulator: its price and its number of passes are read there. */
export interface LinkedPass {
  /** Price in the currency's main unit, when the form has one. */
  price?: number;
  cap?: number;
  currency?: string;
  /** The grid, when the pass's price rises by tiers (minor units). */
  tiers?: PriceTierDto[];
}

export const CURRENCIES = ['EUR', 'USD', 'GBP', 'USDC'] as const;

/** Where the simulator starts: a careful guess, to replace with one's own numbers. */
const START = {
  audience: '5000',
  buyerShare: '2',
  price: '10',
  currency: CURRENCIES[0] as string,
  cap: '500',
  tiered: false,
  finalPrice: '25',
  tierCount: String(DEFAULT_TIER_COUNT),
  resold: '10',
  /** Empty: a resale counts at the price of the pass. */
  resalePrice: '',
};
export type SimulatorFields = typeof START;

const cents = (amount: number) => Math.round(amount * 100);

/** What is typed in the simulator, or read from the form beside it, and what the pass would earn. */
export function useSimulation(linked?: LinkedPass) {
  const [fields, setFields] = useState(START);
  const change = (next: Partial<SimulatorFields>) => setFields((now) => ({ ...now, ...next }));

  const price = linked ? linked.price ?? 0 : readAmount(fields.price);
  const typedCap = linked ? linked.cap ?? 0 : readWhole(fields.cap);
  const tiered = linked ? Boolean(linked.tiers) : fields.tiered;
  const grid = useMemo(() => {
    if (linked || !fields.tiered) return null;
    return buildTiers({
      supplyCap: typedCap,
      startPriceCents: cents(price),
      finalPriceCents: cents(readAmount(fields.finalPrice)),
      count: readWhole(fields.tierCount),
    });
  }, [linked, fields.tiered, fields.finalPrice, fields.tierCount, typedCap, price]);
  const tiers = linked ? linked.tiers : grid && 'tiers' in grid ? grid.tiers : undefined;
  // A grid says how many passes there are.
  const cap = tiers ? tiers.reduce((sum, { size }) => sum + size, 0) : typedCap;
  // A grid's first price stands for a form that has no other.
  const passPrice = price || (tiers?.[0]?.priceCents ?? 0) / 100;

  const result = simulate({
    audience: readWhole(fields.audience),
    buyerSharePct: readAmount(fields.buyerShare),
    price: passPrice,
    cap,
    tiers,
    resoldPerYearPct: readAmount(fields.resold),
    resalePrice: fields.resalePrice ? readAmount(fields.resalePrice) : passPrice,
  }, DECIDED_RESALE_TERMS.creatorPct);

  return {
    fields,
    change,
    linked: Boolean(linked),
    tiered,
    typedCap,
    cap,
    passPrice,
    currency: (linked ? linked.currency : fields.currency) || CURRENCIES[0],
    /** Why the tiers typed here make no grid. */
    gridError: grid && 'error' in grid ? grid.error : null,
    /** Missing while the pass has no price or no number of passes: there is nothing to count yet. */
    result: cap > 0 && (tiered ? tiers : passPrice > 0) ? result : null,
  };
}

export type Simulation = ReturnType<typeof useSimulation>;
