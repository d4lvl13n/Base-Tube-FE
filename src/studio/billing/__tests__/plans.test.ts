import { bestValuePackId, packTooSmall } from '../packs';
import { featuredChoice, planExtras, planPriceText, planStep, thumbnailsFrom, trialFor, yearlySavingText } from '../plans';

const plan = (id: string, name: string, rank: number, savings = 31): any => ({
  id, name, rank, videosPerMonth: 6 * rank, creditsPerMonth: 540 * rank, channelProfiles: rank, highlights: [],
  prices: { month: { amountCents: 2400 * rank, currency: 'usd' }, year: { amountCents: 19900 * rank, currency: 'usd', monthlyEquivalentCents: 1658 * rank, savingsPercent: savings } },
});
const plans = [plan('creator', 'Creator', 1), plan('pro', 'Pro', 2), plan('agency', 'Agency', 3)];
const catalog: any = { plans, trial: { days: 7, videos: 2, credits: 180 }, free: { channelProfiles: 1 } };
const welcome: any = { ...catalog, welcome: { credits: 180, days: 30 } };
const free: any = { subscription: null, canSubscribe: true, upgradeTo: null };
const on = (planId: string, interval: string, upgradeTo: string | null): any => ({ subscription: { planId, interval, status: 'active' }, canSubscribe: false, upgradeTo });
const steps = (me: any, interval: 'month' | 'year', signedIn = true) => plans.map((item) => planStep(item, { catalog, me, signedIn, interval }));

describe('what each plan button does', () => {
  it('leads a visitor to an account first, and an account without a plan to checkout', () => {
    expect(steps(null, 'month', false)).toEqual(['sign-up', 'sign-up', 'sign-up']);
    expect(steps(free, 'year')).toEqual(['checkout', 'checkout', 'checkout']);
  });

  it('upgrades in place only to a bigger plan paid at the same rhythm: the charge is computed for that rhythm', () => {
    expect(steps(on('pro', 'month', 'agency'), 'month')).toEqual(['switch', 'current', 'upgrade']);
    expect(steps(on('pro', 'month', 'agency'), 'year')).toEqual(['switch', 'switch', 'switch']);
    expect(steps(on('creator', 'year', 'pro'), 'year')).toEqual(['current', 'upgrade', 'upgrade']);
  });

  it('never opens a second checkout for a plan the catalog no longer has', () => {
    expect(steps(on('retired', 'month', null), 'month')).toEqual(['switch', 'switch', 'switch']);
  });
});

it('fills one button: the free start, the next plan up, else the smallest plan', () => {
  expect(featuredChoice(welcome, { me: null, signedIn: false })).toBe('free');
  expect(featuredChoice(catalog, { me: null, signedIn: false })).toBe('creator');
  expect(featuredChoice(welcome, { me: free, signedIn: true })).toBe('creator');
  expect(featuredChoice(welcome, { me: on('creator', 'month', 'pro'), signedIn: true })).toBe('pro');
  expect(featuredChoice(welcome, { me: on('agency', 'month', null), signedIn: true })).toBeNull();
});

it('promises a free trial only to those the server gives one', () => {
  expect(trialFor(catalog, null, false)).toMatchObject({ days: 7 });
  expect(trialFor(catalog, { ...free, trialEligible: true }, true)).toMatchObject({ days: 7 });
  expect(trialFor(catalog, { ...free, trialEligible: false }, true)).toBeNull();
  expect(trialFor(catalog, { ...on('creator', 'month', 'pro'), trialEligible: true }, true)).toBeNull();
  // Welcome credits replace the trial.
  expect(trialFor(welcome, null, false)).toBeNull();
});

it('counts thumbnails, never more than the credits make, and none while the price is unknown', () => {
  expect(thumbnailsFrom(200, 15)).toBe(13);
  expect(thumbnailsFrom(14, 15)).toBe(0);
  expect(thumbnailsFrom(200, null)).toBeNull();
  expect(thumbnailsFrom(200, 0)).toBeNull();
});

it('says the yearly saving the server computed, "up to" only when plans differ', () => {
  expect(yearlySavingText(plans)).toBe('Save 31%');
  expect(yearlySavingText([plan('creator', 'Creator', 1, 31), plan('pro', 'Pro', 2, 33)])).toBe('Save up to 33%');
  expect(yearlySavingText([plan('creator', 'Creator', 1, 0)])).toBeNull();
});

it('writes a price with its rhythm, and the extras without the channel styles counted elsewhere', () => {
  expect(planPriceText(plans[0], 'month')).toBe('$24/month');
  expect(planPriceText(plans[0], 'year')).toBe('$199/year');
  expect(planExtras({ ...plans[0], highlights: ['3 channel profiles', 'Attention audit on every thumbnail', 'Priority support'] })).toEqual(['An audit for every thumbnail', 'Priority support']);
});

describe('credit packs', () => {
  const pack = (id: string, credits: number, priceCents: number): any => ({ id, label: id, credits, priceCents, currency: 'usd' });
  it('finds the one with the most credits for the money', () => {
    expect(bestValuePackId([pack('small', 100, 999), pack('big', 200, 1499), pack('dear', 300, 4999)])).toBe('big');
    expect(bestValuePackId([])).toBeNull();
  });
  it('knows when the action stays out of reach, counting the credits already there', () => {
    expect(packTooSmall(pack('small', 100, 999), 42, 150)).toBe(true);
    expect(packTooSmall(pack('small', 100, 999), 50, 150)).toBe(false);
    // Unknown balance, or no action waiting: nothing is said.
    expect(packTooSmall(pack('small', 100, 999), null, 150)).toBe(false);
    expect(packTooSmall(pack('small', 100, 999), 0, null)).toBe(false);
  });
});
