/**
 * The arithmetic of the earnings simulator. Pure: no React.
 *
 * It follows the product as it is sold: one fixed price or a grid that rises by tiers, a fixed
 * number of passes, 90% of each first sale to the creator, and a royalty on each resale. Nothing
 * assumes a sell-out: the number sold is the share of the audience that buys, never more than the
 * passes that exist. With a grid, the cheapest passes sell first, so a partial sale earns the early
 * prices.
 */
import { DECIDED_RESALE_TERMS } from '../../../utils/passTerms';
import { revenueAt, SALES_LEVELS_PCT, type PriceTierDto } from '../../../utils/passPricing';

/** The creator's share of a first sale. Base.Tube keeps the rest. */
export const CREATOR_PRIMARY_PCT = 90;

export interface SimulatorInputs {
  /** People who follow the creator (subscribers). */
  audience: number;
  /** Share of that audience who buy one pass, in percent (2 = 2%). */
  buyerSharePct: number;
  /** The pass price, in the currency's main unit (10 = 10.00). With a grid: unused. */
  price: number;
  /** A price grid (minor units). When given, it decides the price and the number of passes. */
  tiers?: PriceTierDto[] | null;
  /** How many passes exist. */
  cap: number;
  /** Share of sold passes that change hands in a year, in percent. */
  resoldPerYearPct: number;
  /** The average price of a resale, in the currency's main unit. */
  resalePrice: number;
}

export interface FirstSaleEstimate {
  /** People who would buy at this share, before the cap. */
  wouldBuy: number;
  /** Passes actually sold: never more than exist. */
  sold: number;
  soldOut: boolean;
  /** What customers pay in total. */
  buyersPay: number;
  /** The creator's 90%, before the card fee. */
  creatorEarns: number;
}

export interface SimulatorResult extends FirstSaleEstimate {
  /** Share of the audience that has to buy for every pass to sell, in percent. Null without an audience. */
  shareNeededToSellOutPct: number | null;
  /** Resales in a year. */
  resalesPerYear: number;
  /** The creator's royalty on those resales. */
  royaltyPerYear: number;
  /** First sales plus one year of royalties. */
  firstYearTotal: number;
  /** What the creator keeps at 25%, 50%, 75% and all sold (never the sell-out figure alone). */
  levels: Array<{
    pct: number;
    sold: number;
    creatorEarns: number;
    /** Share of the audience that has to buy to get there, in percent. Null without an audience. */
    sharePct: number | null;
  }>;
}

const clean = (n: number): number => (Number.isFinite(n) && n > 0 ? n : 0);
const round2 = (n: number): number => Math.round(n * 100) / 100;

const gridOk = (tiers: PriceTierDto[] | null | undefined): tiers is PriceTierDto[] => Array.isArray(tiers) && tiers.length >= 2;

/** What customers pay for `sold` passes: one price, or the grid's cheapest passes first. */
function paidFor(sold: number, price: number, tiers?: PriceTierDto[] | null): number {
  return gridOk(tiers) ? round2(revenueAt(tiers, sold) / 100) : round2(sold * clean(price));
}

export function firstSales(
  audience: number,
  buyerSharePct: number,
  price: number,
  cap: number,
  tiers?: PriceTierDto[] | null
): FirstSaleEstimate {
  const passes = Math.floor(clean(cap));
  const wouldBuy = Math.floor((clean(audience) * clean(buyerSharePct)) / 100);
  const sold = Math.min(wouldBuy, passes);
  const buyersPay = paidFor(sold, price, tiers);
  return {
    wouldBuy,
    sold,
    soldOut: passes > 0 && sold >= passes,
    buyersPay,
    creatorEarns: round2((buyersPay * CREATOR_PRIMARY_PCT) / 100),
  };
}

export function simulate(inputs: SimulatorInputs, royaltyPct: number = DECIDED_RESALE_TERMS.creatorPct): SimulatorResult {
  const audience = clean(inputs.audience);
  const tiers = gridOk(inputs.tiers) ? inputs.tiers : null;
  // A grid states how many passes exist.
  const cap = tiers ? tiers.reduce((sum, t) => sum + t.size, 0) : Math.floor(clean(inputs.cap));
  const price = clean(inputs.price);
  const first = firstSales(audience, inputs.buyerSharePct, price, cap, tiers);

  const resalesPerYear = Math.floor((first.sold * clean(inputs.resoldPerYearPct)) / 100);
  const royaltyPerYear = round2((resalesPerYear * clean(inputs.resalePrice) * royaltyPct) / 100);
  const shareOfAudience = (passes: number) => (audience > 0 && passes > 0 ? (passes / audience) * 100 : null);

  return {
    ...first,
    shareNeededToSellOutPct: shareOfAudience(cap),
    resalesPerYear,
    royaltyPerYear,
    firstYearTotal: round2(first.creatorEarns + royaltyPerYear),
    levels: SALES_LEVELS_PCT.map((pct) => {
      const sold = Math.floor((cap * pct) / 100);
      return { pct, sold, creatorEarns: round2((paidFor(sold, price, tiers) * CREATOR_PRIMARY_PCT) / 100), sharePct: shareOfAudience(sold) };
    }),
  };
}
