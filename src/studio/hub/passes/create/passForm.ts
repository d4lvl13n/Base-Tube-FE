import type { Pass, UpdateDraftPassRequest } from '../../../../types/pass';
import { editorHtmlToPlainText } from '../../../../utils/descriptionText';
import {
  DEFAULT_TIER_COUNT,
  MIN_UNIT_PRICE_CENTS,
  buildTiers,
  priceText,
  validateTiers,
  type PriceTierDto,
} from '../../../../utils/passPricing';
import {
  MAX_PER_BUYER_DEFAULT,
  SUPPLY_CAP_DEFAULT,
  defaultMaxPerBuyer,
  maxPerBuyerOf,
  supplyCapOf,
  validateMaxPerBuyer,
  validateSupplyCap,
} from '../../../../utils/passTerms';
import { hubCreatePass } from '../../../copy/hubCreatePass';
import { isTieredForm, transformFormToApiFormat, type PassForm } from './types';

export const TITLE_MAX = 120;
const DESCRIPTION_MIN = 20;
export const DEFAULT_CURRENCY = 'USD';

export const EMPTY_PASS: PassForm = {
  title: '',
  description: '',
  currency: DEFAULT_CURRENCY,
  supply_cap: SUPPLY_CAP_DEFAULT,
  max_per_buyer: MAX_PER_BUYER_DEFAULT,
  pricing_mode: 'single',
  tier_count: DEFAULT_TIER_COUNT,
  price_tiers: [],
  src_urls: [],
};

/** A saved draft, back in the form. Its videos stay on the server: their links are never sent back. */
export function formOfDraft(pass: Pass): PassForm {
  const grid = Array.isArray(pass.price_tiers) && pass.price_tiers.length >= 2 ? pass.price_tiers : null;
  // A draft from before every pass had a number of passes has none: it is asked for, never filled in with the default.
  const cap = supplyCapOf(pass) ?? undefined;
  return {
    ...EMPTY_PASS,
    title: pass.title || '',
    description: pass.description || '',
    price_cents: grid ? grid[0].priceCents : pass.price_cents,
    currency: pass.currency || DEFAULT_CURRENCY,
    supply_cap: cap,
    max_per_buyer: maxPerBuyerOf(pass) ?? (cap ? defaultMaxPerBuyer(cap) : undefined),
    ...(grid && {
      pricing_mode: 'tiered',
      price_tiers: grid,
      final_price_cents: grid[grid.length - 1].priceCents,
      tier_count: grid.length,
    }),
  };
}

/** What makes the grid: a change to one of these builds it again. */
const GRID_ENTRIES = ['pricing_mode', 'price_cents', 'final_price_cents', 'tier_count', 'supply_cap'] as const;

const build = (form: PassForm) =>
  buildTiers({
    supplyCap: form.supply_cap,
    startPriceCents: form.price_cents,
    finalPriceCents: form.final_price_cents,
    count: form.tier_count ?? DEFAULT_TIER_COUNT,
  });

/** The form after a change. A grid that no longer fits its entries is dropped, so it can never be saved by mistake. */
export function changed(form: PassForm, patch: Partial<PassForm>): PassForm {
  const next = { ...form, ...patch };
  if (next.pricing_mode !== 'tiered' || !GRID_ENTRIES.some((entry) => entry in patch)) return next;
  const built = build(next);
  return { ...next, price_tiers: 'tiers' in built ? built.tiers : [] };
}

/** One tier edited by hand. The start and final prices above the grid say the same as its two ends. */
export function withTier(form: PassForm, index: number, patch: Partial<PriceTierDto>): PassForm {
  const tiers = (form.price_tiers ?? []).map((tier, at) => (at === index ? { ...tier, ...patch } : tier));
  const price = Number.isFinite(patch.priceCents) ? patch.priceCents : undefined;
  return {
    ...form,
    price_tiers: tiers,
    ...(price !== undefined && index === 0 && { price_cents: price }),
    ...(price !== undefined && index === tiers.length - 1 && { final_price_cents: price }),
  };
}

/** Once the number of passes is typed: the limit per person follows when it is empty or above it. */
export function withLimitInBounds(form: PassForm): PassForm {
  const { supply_cap: cap, max_per_buyer: limit } = form;
  if (cap === undefined || validateSupplyCap(cap) !== true) return form;
  if (limit === undefined) return { ...form, max_per_buyer: defaultMaxPerBuyer(cap) };
  return limit > cap ? { ...form, max_per_buyer: cap } : form;
}

export type Problems = Partial<Record<'title' | 'description' | 'supply_cap' | 'max_per_buyer' | 'price_cents' | 'final_price_cents' | 'price_tiers', string>>;

const words = hubCreatePass.problems;

/** Everything that stops the details from being saved, by field. */
export function detailProblems(form: PassForm): Problems {
  const problems: Problems = {};
  const note = (field: keyof Problems, answer: true | string) => { if (answer !== true) problems[field] = answer; };

  const title = form.title.trim();
  if (!title) problems.title = words.title;
  else if (title.length > TITLE_MAX) problems.title = words.titleLong(TITLE_MAX);

  // The words are counted, not the formatting around them.
  const written = editorHtmlToPlainText(form.description).trim().length;
  if (written < DESCRIPTION_MIN) problems.description = words.description(DESCRIPTION_MIN);

  note('supply_cap', validateSupplyCap(form.supply_cap));
  note('max_per_buyer', validateMaxPerBuyer(form.max_per_buyer, form.supply_cap));

  const start = form.price_cents;
  if (start === undefined || Number.isNaN(start)) problems.price_cents = words.price;
  else if (start < MIN_UNIT_PRICE_CENTS) problems.price_cents = words.priceLow(priceText(MIN_UNIT_PRICE_CENTS, form.currency || DEFAULT_CURRENCY));

  if (form.pricing_mode === 'tiered') {
    const final = form.final_price_cents;
    if (!problems.price_cents && (final === undefined || final <= start!)) problems.final_price_cents = words.finalPrice;
    // The grid is made from the entries above: their problems come first.
    if (!problems.supply_cap && !problems.price_cents && !problems.final_price_cents) note('price_tiers', gridProblem(form));
  }
  return problems;
}

function gridProblem(form: PassForm): true | string {
  if (form.price_tiers?.length) return validateTiers(form.price_tiers, form.supply_cap);
  const built = build(form);
  return 'error' in built ? built.error : true;
}

/** What differs from the draft as it was saved, in the shape the server takes. `null`: nothing. */
export function draftChanges(saved: PassForm, form: PassForm): UpdateDraftPassRequest | null {
  const before = transformFormToApiFormat(saved);
  const after = transformFormToApiFormat(form);
  const changes: UpdateDraftPassRequest = {
    ...(after.title !== before.title && { title: after.title }),
    ...(after.description !== before.description && { description: after.description }),
    ...(after.price_cents !== before.price_cents && { price_cents: after.price_cents }),
    ...(after.currency !== before.currency && { currency: after.currency }),
    ...(after.supply_cap !== before.supply_cap && { supply_cap: after.supply_cap }),
    ...(after.max_per_buyer !== before.max_per_buyer && { max_per_buyer: after.max_per_buyer }),
  };
  // A grid must always add up to the number of passes, so the server gets both. `null` goes back to one price.
  const grid = isTieredForm(form) ? form.price_tiers! : null;
  const gridBefore = isTieredForm(saved) ? saved.price_tiers! : null;
  if (JSON.stringify(grid) !== JSON.stringify(gridBefore)) changes.price_tiers = grid;
  return Object.keys(changes).length > 0 ? changes : null;
}
