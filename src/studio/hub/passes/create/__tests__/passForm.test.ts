import type { Pass } from '../../../../../types/pass';
import { EMPTY_PASS, changed, detailProblems, draftChanges, formOfDraft, withLimitInBounds, withTier } from '../passForm';
import type { PassForm } from '../types';

const complete: PassForm = {
  ...EMPTY_PASS,
  title: 'My pass',
  description: '<p>Twenty characters at the very least.</p>',
  price_cents: 900,
  src_urls: [{ value: 'https://www.youtube.com/watch?v=abcdefghijk' }],
};
const tiered = changed(complete, { pricing_mode: 'tiered', price_cents: 500, final_price_cents: 1500, tier_count: 2, supply_cap: 100 });
const draft = (over: object = {}) => ({ id: 'p1', title: 'Saved', description: '<p>x</p>', price_cents: 900, currency: 'EUR', supply_cap: 50, max_per_buyer: 5, ...over }) as Pass;

describe('what stops the details from being saved', () => {
  it('nothing when all is filled in', () => expect(detailProblems(complete)).toEqual({}));

  it('names every empty field at once', () => {
    expect(Object.keys(detailProblems({ ...EMPTY_PASS, supply_cap: undefined })).sort()).toEqual(['description', 'price_cents', 'supply_cap', 'title']);
  });

  it('counts the words of the description, not its formatting', () => {
    expect(detailProblems({ ...complete, description: '<p><strong><em>Short</em></strong></p><p></p><p></p>' })).toHaveProperty('description');
  });

  it('holds the price, the numbers and the title to their limits', () => {
    expect(detailProblems({ ...complete, price_cents: 99 })).toHaveProperty('price_cents');
    expect(detailProblems({ ...complete, price_cents: 100 })).toEqual({});
    expect(detailProblems({ ...complete, supply_cap: 100_001 })).toHaveProperty('supply_cap');
    expect(detailProblems({ ...complete, supply_cap: 5, max_per_buyer: 6 })).toHaveProperty('max_per_buyer');
    expect(detailProblems({ ...complete, title: 'x'.repeat(121) })).toHaveProperty('title');
  });

  it('asks for a final price above the start price, then for a grid that adds up', () => {
    expect(detailProblems(tiered)).toEqual({});
    expect(detailProblems(changed(tiered, { final_price_cents: 500 }))).toEqual({ final_price_cents: expect.any(String) });
    expect(detailProblems(withTier(tiered, 0, { size: 40 })).price_tiers).toMatch(/90 passes/);
    expect(detailProblems(changed(tiered, { tier_count: 10, supply_cap: 50, max_per_buyer: 5 })).price_tiers).toMatch(/at least 100 passes/);
  });
});

describe('the price grid', () => {
  it('is built again when what makes it changes, and only then', () => {
    expect(tiered.price_tiers).toEqual([{ size: 50, priceCents: 500 }, { size: 50, priceCents: 1500 }]);
    const edited = withTier(withTier(tiered, 0, { size: 30 }), 1, { size: 70 });
    expect(changed(edited, { title: 'Other', max_per_buyer: 2 }).price_tiers).toEqual(edited.price_tiers);
    expect(changed(edited, { supply_cap: 200 }).price_tiers!.map((tier) => tier.size)).toEqual([100, 100]);
  });

  it('is dropped when it can no longer be built, so an old one is never saved', () => {
    expect(changed(tiered, { final_price_cents: undefined }).price_tiers).toEqual([]);
  });

  it('keeps the start and final prices equal to its two ends', () => {
    expect(withTier(tiered, 0, { priceCents: 600 })).toMatchObject({ price_cents: 600, final_price_cents: 1500 });
    expect(withTier(tiered, 1, { priceCents: 1800 })).toMatchObject({ price_cents: 500, final_price_cents: 1800 });
  });
});

it('the limit per person follows the number of passes when it is empty or above it', () => {
  expect(withLimitInBounds({ ...complete, supply_cap: 4 }).max_per_buyer).toBe(4);
  expect(withLimitInBounds({ ...complete, supply_cap: 500, max_per_buyer: undefined }).max_per_buyer).toBe(10);
  expect(withLimitInBounds({ ...complete, supply_cap: 500, max_per_buyer: 3 }).max_per_buyer).toBe(3);
});

describe('a saved draft', () => {
  it('comes back as it was, with a grid edited by hand', () => {
    const grid = [{ size: 20, priceCents: 300 }, { size: 80, priceCents: 1000 }];
    expect(formOfDraft(draft({ supply_cap: 100, price_tiers: grid }))).toMatchObject({ pricing_mode: 'tiered', price_tiers: grid, price_cents: 300, final_price_cents: 1000, tier_count: 2 });
  });

  it('without a number of passes stays without one: it is never made up', () => {
    const form = formOfDraft(draft({ supply_cap: null, max_per_buyer: null }));
    expect(form.supply_cap).toBeUndefined();
    expect(detailProblems(form)).toHaveProperty('supply_cap');
  });

  it('sends only what changed', () => {
    const saved = formOfDraft(draft());
    expect(draftChanges(saved, saved)).toBeNull();
    expect(draftChanges(saved, { ...saved, title: 'New title' })).toEqual({ title: 'New title' });
    expect(draftChanges(saved, { ...saved, price_cents: 1200, supply_cap: 60 })).toEqual({ price_cents: 1200, supply_cap: 60 });
  });

  it('sends the whole grid with a new number of passes, and null to go back to one price', () => {
    const more = changed(tiered, { supply_cap: 200 });
    expect(draftChanges(tiered, more)).toEqual({ supply_cap: 200, price_tiers: more.price_tiers });
    expect(draftChanges(tiered, changed(tiered, { pricing_mode: 'single' }))).toEqual({ price_tiers: null });
  });
});
