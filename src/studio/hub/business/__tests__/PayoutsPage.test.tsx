import React from 'react';
import { screen, waitFor } from '@testing-library/react';
import { getBusinessPayouts } from '../../../../api/creatorBusiness';
import { passApi } from '../../../../api/pass';
import PayoutsPage from '../PayoutsPage';
import { address, cardChannel, figure, payout, payouts, plain, refused, showPage } from '../testing/setup';

jest.mock('../../nav', () => ({ PASSES_OPEN: true }));
jest.mock('../../../../contexts/ChannelSelectionContext', () => ({ useChannelSelection: () => ({ channels: [] }) }));
jest.mock('../../../../api/pass', () => ({ passApi: { getStripeConnectStatus: jest.fn(), startStripeConnectOnboarding: jest.fn(), getStripeBalance: jest.fn() } }));
jest.mock('../../../../api/creatorBusiness', () => ({ ...jest.requireActual('../../../../api/creatorBusiness'), getBusinessPayouts: jest.fn() }));
const read = getBusinessPayouts as jest.Mock;
const account = passApi.getStripeConnectStatus as jest.Mock;

const PATH = '/creator-hub/business/payouts';
const show = (at = PATH) => showPage(PATH, <PayoutsPage />, at);
const card = (...lines: ReturnType<typeof payout>[]) => payouts({ card: { channels: [cardChannel({ lines })] } });
const text = () => plain(document.body.textContent);
const NOT_READY = { connected: true, detailsSubmitted: false, canReceiveCardMoney: false, summary: 'Stripe account started, details not finished' };

beforeEach(() => {
  jest.clearAllMocks();
  read.mockResolvedValue(payouts());
  (passApi.getStripeBalance as jest.Mock).mockResolvedValue({ channelId: 1, available: [], pending: [], schedule: { interval: 'daily', delayDays: 7 }, payouts: [] });
  account.mockResolvedValue({ accountId: 'acct', ready: false, country: 'FR' });
});

it('reads all time unless a period is chosen', async () => {
  show();
  expect(await figure('Paid to you')).toEqual(['EUR 27.00', '3 purchasesLast on Nov 3, 2026']);
  expect(read).toHaveBeenCalledWith(expect.objectContaining({ range: 'all' }));
});

it('tells apart what arrived, what is on its way and what failed', async () => {
  read.mockResolvedValue(card(payout({ pending: 900, pendingCount: 1, pendingSince: '2026-11-05T10:00:00Z', failed: 450, failedCount: 1 })));
  show();
  expect((await figure('Paid to you'))[0]).toBe('EUR 27.00');
  expect(await figure('On the way')).toEqual(['EUR 9.00', '1 purchaseOldest from Nov 5, 2026']);
  expect(await figure('Failed')).toEqual(['EUR 4.50', '1 purchase did not go through']);
});

it('does not draw what does not exist: nothing on its way, nothing failed', async () => {
  show();
  await figure('Paid to you');
  expect(screen.queryByText('On the way')).not.toBeInTheDocument();
  expect(screen.queryByText('Failed')).not.toBeInTheDocument();
});

it('never adds two currencies together', async () => {
  read.mockResolvedValue(card(payout(), payout({ currency: 'USD', settled: 1000, settledCount: 1 })));
  show();
  expect((await figure('Paid to you in EUR'))[0]).toBe('EUR 27.00');
  expect((await figure('Paid to you in USD'))[0]).toBe('USD 10.00');
});

it('says what refunds and disputes took back, and never shows 0 for an amount nobody recorded', async () => {
  read.mockResolvedValue(card(payout({ settled: 0, settledCount: 2, withoutAmount: 2, refundedCount: 1, refundedGross: 1500, disputedCount: 1, disputedGross: 700 })));
  show();
  expect((await figure('Paid to you'))[0]).toBe('Amount not recorded');
  expect(text()).toContain('1 refund, EUR 15.00, not owed to you');
  expect(text()).toContain('1 purchase disputed by the bank, EUR 7.00, not owed to you');
  expect(text()).toContain('2 older purchases have no recorded amount');
});

it('says what a Stripe account still needs, and how to give it', async () => {
  read.mockResolvedValue(payouts({ card: { channels: [cardChannel({ stripeAccount: NOT_READY, lines: [] })] } }));
  show(`${PATH}?channel=1`);
  expect(await screen.findByRole('button', { name: 'Finish on Stripe' })).toBeInTheDocument();
  expect(screen.getByText(/Stripe account \(France\) still needs details/)).toBeInTheDocument();
  // The same fact is not said twice.
  expect(screen.queryByText('Stripe account started, details not finished')).not.toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'See every step before you can sell' })).toHaveAttribute('href', '/creator-hub/business?channel=1#selling-readiness');
  expect(screen.getByText('No card purchase yet.')).toBeInTheDocument();
});

it('still says what the account lacks when Stripe cannot be asked', async () => {
  read.mockResolvedValue(payouts({ card: { channels: [cardChannel({ stripeAccount: NOT_READY })] } }));
  account.mockRejectedValue(new Error('boom'));
  show();
  expect(await screen.findByText('Stripe account started, details not finished')).toBeInTheDocument();
});

it('reads the payouts again after Stripe, so that a finished account is not shown as unfinished', async () => {
  read.mockResolvedValueOnce(payouts({ card: { channels: [cardChannel({ stripeAccount: NOT_READY })] } }));
  account.mockResolvedValue({ accountId: 'acct', ready: true });
  show(`${PATH}?stripe=return`);
  await waitFor(() => expect(read).toHaveBeenCalledTimes(2));
  await waitFor(() => expect(screen.queryByRole('link', { name: 'See every step before you can sell' })).not.toBeInTheDocument());
  expect(address()).toBe(PATH);
});

it('says where crypto sales go, and that a wallet is missing', async () => {
  const destinations = [
    { walletMasked: '0x1234…abcd', routing: 'creator', routingLabel: 'The on-chain split pays your wallet directly', passes: 2 },
    { walletMasked: null, routing: null, routingLabel: 'No on-chain split yet', passes: 1 },
  ];
  read.mockResolvedValue(payouts({ crypto: { lines: [payout({ currency: 'USDC', decimals: 6, settled: 12_500_000, lastSettledAt: '2026-11-09T10:00:00Z', lastDistributionAt: '2026-11-08T10:00:00Z' })], destinations, lastDistributionAt: '2026-11-08T10:00:00Z' } }));
  show();
  expect(await screen.findByText('0x1234…abcd')).toBeInTheDocument();
  expect(screen.getByText('No wallet saved')).toBeInTheDocument();
  // The day of the split, not the day the sale was written as settled.
  expect(text()).toContain('USDC 12.50');
  expect(text()).toContain('Last on Nov 8, 2026');
});

it('offers to create a pass when there is none', async () => {
  read.mockResolvedValue(payouts({ scope: { ...payouts().scope, passCount: 0 } }));
  show();
  expect(await screen.findByRole('link', { name: 'Create pass' })).toBeInTheDocument();
  expect(screen.queryByText('Card sales')).not.toBeInTheDocument();
});

it('never shows a failed request as nothing paid', async () => {
  read.mockRejectedValue(refused(500, 'SERVER_ERROR'));
  show();
  expect(await screen.findByRole('alert')).toHaveTextContent('Couldn’t load your payouts.');
  expect(text()).not.toMatch(/No card purchase|0\.00/);
});
