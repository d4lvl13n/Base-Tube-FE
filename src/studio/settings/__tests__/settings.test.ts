import type { AccountSubscription, MySubscription, SubscriptionCatalog } from '../../../types/subscription';
import { defaultStudioSettings } from '../../../types/thumbnailStudio';
import { creditEntries, creditEntryLabel, creditEntryPrice } from '../creditEntries';
import { styleLimitMessage, styleLimitProblem, styleLimitReached } from '../planLimit';
import { creditSources, nextPayment, planNotice, planStatus } from '../planText';
import { resolveSection } from '../sections';
import { rulesSummary } from '../StyleOptions';
import { withSuggestions } from '../useStyleForm';
import { withSavedBrand } from '../useStyleImages';

const NOW = Date.parse('2026-12-22T12:00:00Z');
const subscription = (change: Partial<AccountSubscription> = {}): AccountSubscription => ({
  planId: 'creator', planName: 'Creator', interval: 'month', status: 'active', cancelAtPeriodEnd: false, amountCents: 2400, currency: 'usd',
  currentPeriodStart: '2098-12-08T12:00:00Z', currentPeriodEnd: '2099-01-08T12:00:00Z', nextInvoiceAt: '2099-01-08T12:00:00Z', ...change,
});
const me = (change: Partial<MySubscription> = {}): MySubscription => ({
  subscription: subscription(), canSubscribe: false, upgradeTo: null, videoCredits: 1, videosRemaining: 1, trialEndsAt: null,
  credits: { available: 0, subscription: { available: 0, expiresAt: null, lots: [] }, other: { available: 0 } },
  channelProfiles: { used: 1, limit: 1 }, ...change,
});

describe('the addresses', () => {
  it('opens the first section without one, follows the moved ones, and knows no other', () => {
    expect(resolveSection(undefined)).toEqual({ section: 'style', moved: false });
    expect(resolveSection('account')).toEqual({ section: 'account', moved: false });
    expect(resolveSection('logos')).toEqual({ section: 'style', moved: true });
    expect(resolveSection('preferences')).toEqual({ section: 'style', moved: true });
    expect(resolveSection('subscription')).toEqual({ section: 'credits', moved: true });
    expect(resolveSection('billing')).toBeNull();
    expect(resolveSection('constructor')).toBeNull();
  });
});

describe('the plan', () => {
  it('says nothing about a plan that is simply active', () => {
    expect(planStatus(subscription(), NOW)).toBeNull();
    expect(planNotice(me())).toBeNull();
    expect(nextPayment(subscription())).toMatch(/^\$24 on .*2099$/);
  });

  it('says when a canceled one ends, and that nothing more is charged', () => {
    const canceled = subscription({ cancelAtPeriodEnd: true });
    expect(planStatus(canceled, NOW)).toMatch(/^Canceled, ends .*2099$/);
    expect(nextPayment(canceled)).toBeNull();
    expect(planStatus(subscription({ status: 'canceled' }), NOW)).toMatch(/^Canceled, ends/);
    expect(planStatus(subscription({ status: 'canceled', currentPeriodEnd: '2026-12-01T12:00:00Z' }), NOW)).toMatch(/^Ended/);
  });

  it.each([
    ['incomplete', 'Waiting for the first payment'],
    ['incomplete_expired', 'The first payment did not go through'],
    ['paused', 'Paused'],
  ] as const)('names the state %s', (status, words) => expect(planStatus(subscription({ status }), NOW)).toBe(words));

  it('announces the price a free trial turns into, or that nothing will be charged', () => {
    const trial = me({ subscription: subscription({ status: 'trialing' }), trialEndsAt: '2099-01-03T12:00:00Z' });
    expect(planNotice(trial)).toEqual({ tone: 'info', message: expect.stringMatching(/^Your free trial ends .*3.*\. Then Creator costs \$24 a month\. Cancel before .* and you pay nothing\.$/) });
    const canceled = me({ subscription: subscription({ status: 'trialing', cancelAtPeriodEnd: true }) });
    expect(planNotice(canceled)?.message).toMatch(/You canceled: nothing will be charged\.$/);
  });

  it.each(['past_due', 'unpaid'] as const)('asks for another card when the payment is %s', (status) => {
    expect(planNotice(me({ subscription: subscription({ status }) }))).toEqual({ tone: 'danger', message: expect.stringMatching(/^Your last payment failed\./) });
  });

  it('lists where the credits come from, by expiry, without the empty ones', () => {
    const sources = creditSources(me({
      credits: {
        available: 370,
        subscription: { available: 300, expiresAt: '2099-01-08T12:00:00Z', lots: [{ available: 100, expiresAt: '2099-01-08T12:00:00Z' }, { available: 200, expiresAt: '2099-02-08T12:00:00Z' }] },
        welcome: { available: 0, expiresAt: null },
        other: { available: 70 },
      },
    }));
    expect(sources.map(({ label, amount }) => [label, amount])).toEqual([['Creator plan', 100], ['Creator plan', 200], ['Packs and gifts', 70]]);
    expect(sources[0].until).toMatch(/2099/);
    expect(sources[2].until).toBe('');
    expect(creditSources(me())).toEqual([]);
  });
});

describe('credits bought and received', () => {
  const entry = (type: string, metadata?: Record<string, unknown>) => ({ type, balanceDelta: 1, createdAt: '2026-12-01T00:00:00Z', metadata });
  it('keeps what a person thinks of as credits in or out', () => {
    expect(creditEntries([entry('capture'), entry('purchase'), entry('reserve'), entry('grant')]).map((item) => item.type)).toEqual(['purchase', 'grant']);
    expect(creditEntries(undefined)).toEqual([]);
  });
  it('names each one, and its price when it has one', () => {
    expect(creditEntryLabel(entry('purchase'))).toBe('Credit pack');
    expect(creditEntryLabel(entry('adjustment', { creditPurchaseId: 4 }))).toBe('Refund');
    expect(creditEntryLabel(entry('adjustment'))).toBe('Balance adjustment');
    expect(creditEntryLabel(entry('grant', { source: 'signup_grant' }))).toBe('Welcome credits');
    expect(creditEntryLabel(entry('grant', { source: 'toString' }))).toBe('Credits added');
    expect(creditEntryPrice(entry('purchase', { priceCents: 1499, currency: 'usd' }))).toBe('$14.99');
    expect(creditEntryPrice(entry('purchase'))).toBeNull();
  });
});

describe('the number of channel styles', () => {
  const catalog = { plans: [{ id: 'creator', name: 'Creator', rank: 1, channelProfiles: 1 }, { id: 'pro', name: 'Pro', rank: 2, channelProfiles: 3 }] } as SubscriptionCatalog;
  it('is reached only when every place is used', () => {
    expect(styleLimitReached(undefined, catalog)).toBeNull();
    expect(styleLimitReached(me({ channelProfiles: { used: 0, limit: 1 } }), catalog)).toBeNull();
    expect(styleLimitReached(me(), catalog)).toEqual({ limit: 1, planId: 'creator', upgradePlanId: 'pro' });
  });
  it('says what the plan includes and what the next one does', () => {
    expect(styleLimitMessage({ limit: 1, planId: 'creator', upgradePlanId: 'pro' }, catalog)).toBe('Your plan includes 1 channel style. Pro includes 3.');
    expect(styleLimitMessage({ limit: 1, planId: null, upgradePlanId: null }, catalog)).toBe('Your free account includes 1 channel style.');
    expect(styleLimitMessage({ limit: null, planId: null, upgradePlanId: null }, undefined)).toBe('You have all the channel styles your plan includes.');
  });
  it('reads the refusal of the server', () => {
    const refused = (code: string, details?: unknown) => ({ response: { status: 403, data: { error: { code, details } } } });
    expect(styleLimitProblem(refused('PROFILE_READ_ONLY'))).toEqual({ kind: 'readOnly' });
    expect(styleLimitProblem(refused('PROFILE_LIMIT', { limit: 3, planId: 'pro' }))).toEqual({ kind: 'limit', details: { limit: 3, planId: 'pro', upgradePlanId: null } });
    expect(styleLimitProblem(new Error('Network Error'))).toBeNull();
  });
});

describe('a channel style', () => {
  const settings = defaultStudioSettings();
  it('says on one line what it asks for', () => {
    expect(rulesSummary({ ...settings, textMode: 'none', rules: { ...settings.rules, faces: 'forbid', prices: 'allow' } })).toBe('English, no text, no faces');
    expect(rulesSummary({ ...settings, language: 'xx', rules: { ...settings.rules, prices: 'allow' } })).toBe('xx');
  });
  it('takes accepted suggestions and keeps the rest', () => {
    const next = withSuggestions({ ...settings, logoAssetId: 'logo' }, { language: 'es', styleAssetId: 'look' });
    expect(next).toEqual({ ...settings, language: 'es', styleAssetId: 'look', logoAssetId: 'logo' });
    expect(withSuggestions({ ...settings, styleAssetId: 'look' }, { language: 'es' }).styleAssetId).toBe('look');
  });
  it('takes the saved face, logo and colors, and never empties what is chosen', () => {
    expect(withSavedBrand(settings, null)).toBeNull();
    expect(withSavedBrand(settings, settings)).toBeNull();
    expect(withSavedBrand({ ...settings, logoAssetId: 'mine' }, { ...settings, faceAssetId: 'saved' })).toEqual({ faceAssetId: 'saved', logoAssetId: 'mine' });
    const blue = { ...settings.style, primaryColor: '#0000ff' };
    expect(withSavedBrand(settings, { ...settings, style: blue })).toEqual({ faceAssetId: null, logoAssetId: null, style: blue });
  });
});
