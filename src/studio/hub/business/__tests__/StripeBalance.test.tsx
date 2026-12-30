import React from 'react';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { passApi } from '../../../../api/pass';
import { figure, plain, showPage } from '../testing/setup';
import { StripeBalance } from '../StripeBalance';

jest.mock('../../../../api/pass', () => ({ passApi: { getStripeBalance: jest.fn(), createStripeDashboardLink: jest.fn() } }));
const read = passApi.getStripeBalance as jest.Mock;
const link = passApi.createStripeDashboardLink as jest.Mock;
const gbp = (amount: number) => ({ currency: 'GBP', decimals: 2, amount });
const balance = (over: object = {}) => ({
  channelId: 4, available: [gbp(3847)], pending: [gbp(0)], schedule: { interval: 'daily', delayDays: 7 },
  payouts: [{ id: 'po_1', ...gbp(2000), status: 'paid', arrivesAt: '2026-12-30T00:00:00.000Z' }], ...over,
});
const show = () => showPage('/payouts', <StripeBalance channelId={4} />);
const text = () => plain(document.body.textContent);

beforeEach(() => { jest.clearAllMocks(); read.mockResolvedValue(balance()); });

it('says what is available, what is on hold, what was sent and when the money leaves', async () => {
  show();
  expect(await screen.findByText('Stripe sends your money to your bank every day, about 7 days after a sale. You have nothing to do.')).toBeInTheDocument();
  expect((await figure('Available'))[0]).toBe('GBP 38.47');
  expect((await figure('On hold'))[0]).toBe('GBP 0.00');
  expect(text()).toContain('Dec 30, 2026PaidGBP 20.00');
});

it('explains a balance below zero after a refund', async () => {
  read.mockResolvedValue(balance({ available: [gbp(-3068)] }));
  show();
  expect(await screen.findByText(/Refunds took more than your balance/)).toBeInTheDocument();
  expect((await figure('Available'))[0]).toBe('-GBP 30.68');
});

it('says that a payout failed, and never that nothing is there when Stripe cannot be read', async () => {
  read.mockResolvedValueOnce(balance({ payouts: [{ id: 'po_2', ...gbp(500), status: 'failed', arrivesAt: '2026-12-30T00:00:00.000Z' }] }));
  const { unmount } = show();
  expect(await screen.findByText(/Your bank refused a payout/)).toBeInTheDocument();
  unmount();
  read.mockRejectedValue(new Error('boom'));
  show();
  expect(await screen.findByText('Couldn’t load your Stripe balance.')).toBeInTheDocument();
  expect(text()).not.toContain('0.00');
});

it('opens Stripe in a tab, and closes that tab when there is no link', async () => {
  const tab = { opener: window, location: { replace: jest.fn() }, close: jest.fn() };
  jest.spyOn(window, 'open').mockReturnValue(tab as unknown as Window);
  link.mockResolvedValueOnce('https://connect.stripe.com/express/x');
  show();
  fireEvent.click(await screen.findByRole('button', { name: 'Open Stripe' }));
  await waitFor(() => expect(tab.location.replace).toHaveBeenCalledWith('https://connect.stripe.com/express/x'));
  expect(tab.opener).toBeNull();
  link.mockRejectedValueOnce(new Error('boom'));
  await waitFor(() => expect(screen.getByRole('button', { name: 'Open Stripe' })).toBeEnabled());
  fireEvent.click(screen.getByRole('button', { name: 'Open Stripe' }));
  await waitFor(() => expect(tab.close).toHaveBeenCalled());
  expect(await screen.findByText('Couldn’t open Stripe. Try again in a moment.')).toBeInTheDocument();
});
