import React from 'react';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { getBusinessPayouts } from '../../../../api/creatorBusiness';
import { passApi } from '../../../../api/pass';
import PayoutsPage from '../PayoutsPage';
import { address, cardChannel, figure, payout, payouts, plain, refused, showPage } from '../testing/setup';

jest.mock('../../nav', () => ({ PASSES_OPEN: true }));
jest.mock('../../../../contexts/ChannelSelectionContext', () => ({ useChannelSelection: () => ({ channels: [] }) }));
jest.mock('../../../../api/pass', () => ({ passApi: { getStripeConnectStatus: jest.fn(), startStripeConnectOnboarding: jest.fn(), getStripeBalance: jest.fn(), createStripeDashboardLink: jest.fn() } }));
jest.mock('../../../../api/creatorBusiness', () => ({ ...jest.requireActual('../../../../api/creatorBusiness'), getBusinessPayouts: jest.fn() }));
const read = getBusinessPayouts as jest.Mock;
const account = passApi.getStripeConnectStatus as jest.Mock;
const stripe = passApi.getStripeBalance as jest.Mock;
const link = passApi.createStripeDashboardLink as jest.Mock;

const PATH = '/creator-hub/business/payouts';
const show = (at = PATH) => showPage(PATH, <PayoutsPage />, at);
const text = () => plain(document.body.textContent);
const gbp = (amount: number) => ({ currency: 'GBP', decimals: 2, amount });
const balance = (over: object = {}) => ({
  channelId: 1, available: [gbp(3847)], pending: [gbp(1000)], schedule: { interval: 'daily', delayDays: 7 },
  payouts: [{ id: 'po_1', ...gbp(2000), status: 'paid', arrivesAt: '2026-12-30T00:00:00.000Z' }], ...over,
});
const NOT_READY = { connected: true, detailsSubmitted: false, canReceiveCardMoney: false, summary: 'Stripe account started, details not finished' };
const notReady = () => payouts({ card: { channels: [cardChannel({ stripeAccount: NOT_READY, lines: [] })] } });

beforeEach(() => {
  jest.clearAllMocks();
  read.mockResolvedValue(payouts());
  account.mockResolvedValue({ accountId: 'acct', ready: false, country: 'FR' });
  stripe.mockResolvedValue(balance());
});

it('says what is on its way to the bank and what was paid, of all time whatever the address says', async () => {
  show(`${PATH}?period=7d`);
  await screen.findByText('Dec 30, 2026');
  // What Stripe still holds back is on its way too.
  expect(await figure('On the way')).toEqual(['GBP 48.47', 'Sent to your bank 7 days after each sale']);
  expect(text()).toContain('Dec 30, 2026GBP 20.00');
  expect(read).toHaveBeenCalledWith(expect.objectContaining({ range: 'all' }));
  expect(screen.queryByText('Wallet')).not.toBeInTheDocument();
});

it('explains a balance below zero, and a payout the bank refused', async () => {
  stripe.mockResolvedValue(balance({ available: [gbp(-3068)], pending: [], payouts: [{ id: 'po_2', ...gbp(500), status: 'failed', arrivesAt: '2026-12-30T00:00:00.000Z' }] }));
  show();
  expect(await screen.findByText(/took more than your balance/)).toBeInTheDocument();
  expect(screen.getByText(/Your bank refused a payout/)).toBeInTheDocument();
  expect((await figure('On the way'))[0]).toBe('-GBP 30.68');
});

it('never shows 0 when Stripe cannot be read', async () => {
  stripe.mockRejectedValue(new Error('boom'));
  show();
  expect(await screen.findByText('Couldn’t load your Stripe balance.')).toBeInTheDocument();
  expect(text()).not.toContain('0.00');
});

it('opens Stripe in a tab, and closes that tab when there is no link', async () => {
  const tab = { opener: window, location: { replace: jest.fn() }, close: jest.fn() };
  jest.spyOn(window, 'open').mockReturnValue(tab as unknown as Window);
  link.mockResolvedValueOnce('https://connect.stripe.com/express/x').mockRejectedValueOnce(new Error('boom'));
  show();
  fireEvent.click(await screen.findByRole('button', { name: 'Open Stripe' }));
  await waitFor(() => expect(tab.location.replace).toHaveBeenCalledWith('https://connect.stripe.com/express/x'));
  expect(tab.opener).toBeNull();
  await waitFor(() => expect(screen.getByRole('button', { name: 'Open Stripe' })).toBeEnabled());
  fireEvent.click(screen.getByRole('button', { name: 'Open Stripe' }));
  await waitFor(() => expect(tab.close).toHaveBeenCalled());
  expect(await screen.findByText('Couldn’t open Stripe. Try again in a moment.')).toBeInTheDocument();
});

it('says what Base.Tube still owes and what failed, one amount per currency', async () => {
  read.mockResolvedValue(payouts({ card: { channels: [cardChannel({ lines: [payout({ pending: 900, pendingCount: 1 }), payout({ currency: 'USD', pending: 450, pendingCount: 1, failed: 300, failedCount: 1 })] })] } }));
  show();
  expect((await figure('Due from Base.Tube'))[0]).toBe('EUR 9.00USD 4.50');
  expect((await figure('Failed'))[0]).toBe('USD 3.00');
});

it('shows the wallet: what is on its way, what arrived and where', async () => {
  const usdc = { currency: 'USDC', decimals: 6 };
  read.mockResolvedValue(payouts({
    card: { channels: [] },
    crypto: {
      lines: [payout({ ...usdc, settled: 12_500_000, pending: 2250, pendingCount: 1, lastDistributionAt: '2026-11-08T10:00:00Z' })],
      destinations: [{ walletMasked: '0x1234…abcd', routing: 'creator', routingLabel: '', passes: 2 }, { walletMasked: null, routing: null, routingLabel: '', passes: 1 }], lastDistributionAt: null,
    },
  }));
  show();
  expect((await figure('On the way'))[0]).toBe('USDC 0.00225');
  expect(text()).toContain('Last on Nov 8, 2026USDC 12.50');
  expect(screen.getByText('0x1234…abcd')).toBeInTheDocument();
});

it('says that Base.Tube owes a sale in crypto to who chose the bank, never that it goes to a wallet', async () => {
  read.mockResolvedValue(payouts({
    card: { channels: [] },
    crypto: { lines: [payout({ currency: 'USDC', decimals: 6, pending: 4_500_000, pendingCount: 1, pendingRoutes: [{ route: 'crypto_cross_rail', label: '' }] })], destinations: [], lastDistributionAt: null },
  }));
  show();
  expect((await figure('Due from Base.Tube'))[0]).toBe('USDC 4.50');
  expect(screen.queryByText('Wallet')).not.toBeInTheDocument();
});

it('says what a Stripe account still needs, and what is known when Stripe cannot be asked', async () => {
  read.mockResolvedValue(notReady());
  const { unmount } = show();
  expect(await screen.findByRole('button', { name: 'Finish on Stripe' })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Open Stripe' })).not.toBeInTheDocument();
  expect(stripe).not.toHaveBeenCalled();
  unmount();
  account.mockRejectedValue(new Error('boom'));
  show();
  expect(await screen.findByText('Stripe account started, details not finished')).toBeInTheDocument();
});

it('reads the payouts again after Stripe, so that a finished account is not shown as unfinished', async () => {
  read.mockResolvedValueOnce(notReady());
  account.mockResolvedValue({ accountId: 'acct', ready: true });
  show(`${PATH}?stripe=return`);
  await waitFor(() => expect(read).toHaveBeenCalledTimes(2));
  expect(await screen.findByRole('button', { name: 'Open Stripe' })).toBeInTheDocument();
  expect(address()).toBe(PATH);
});

it('offers to create a pass when there is none', async () => {
  read.mockResolvedValue(payouts({ scope: { ...payouts().scope, passCount: 0 } }));
  show();
  expect(await screen.findByRole('link', { name: 'Create pass' })).toBeInTheDocument();
  expect(screen.queryByText('Bank')).not.toBeInTheDocument();
});

it('never shows a failed request as nothing paid', async () => {
  read.mockRejectedValue(refused(500, 'SERVER_ERROR'));
  show();
  expect(await screen.findByRole('alert')).toHaveTextContent('Couldn’t load your payouts.');
  expect(text()).not.toMatch(/0\.00/);
});
