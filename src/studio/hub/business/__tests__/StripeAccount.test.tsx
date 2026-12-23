import React from 'react';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { passApi } from '../../../../api/pass';
import { address, showPage } from '../testing/setup';
import { StripeAccount } from '../StripeAccount';

jest.mock('../../../../api/pass', () => ({ passApi: { getStripeConnectStatus: jest.fn(), startStripeConnectOnboarding: jest.fn() } }));
const status = passApi.getStripeConnectStatus as jest.Mock;
const start = passApi.startStripeConnectOnboarding as jest.Mock;
const account = (over: object = {}) => ({ accountId: null, chargesEnabled: false, detailsSubmitted: false, ready: false, country: null, ...over });
const PATH = '/creator-hub/business/payouts';
const show = (at = PATH) => showPage(PATH, <StripeAccount channelId={4} returnTo="payouts" />, at);
const language = jest.spyOn(window.navigator, 'language', 'get');

beforeEach(() => {
  jest.clearAllMocks();
  language.mockReturnValue('en');
  status.mockResolvedValue(account());
  start.mockResolvedValue(account({ accountId: 'acct' }));
});

it('asks for the country before Stripe opens', async () => {
  show();
  const connect = await screen.findByRole('button', { name: 'Connect Stripe' });
  expect(connect).toBeDisabled();
  fireEvent.click(screen.getByRole('combobox', { name: 'Country of your Stripe account' }));
  fireEvent.click(screen.getByRole('option', { name: 'Spain' }));
  fireEvent.click(connect);
  await waitFor(() => expect(start).toHaveBeenCalledWith({ country: 'ES', restart: false, channelId: 4, returnTo: 'payouts' }));
});

it('starts from the country of the browser when Stripe supports it', async () => {
  language.mockReturnValue('fr-FR');
  show();
  expect(await screen.findByRole('combobox')).toHaveTextContent('France');
  expect(screen.getByRole('button', { name: 'Connect Stripe' })).toBeEnabled();
});

it('goes on with an account that is not finished, without asking for the country again', async () => {
  status.mockResolvedValue(account({ accountId: 'acct', country: 'FR' }));
  show();
  expect(await screen.findByText(/Stripe test account \(France\) still needs details/)).toBeInTheDocument();
  expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Finish on Stripe' }));
  await waitFor(() => expect(start).toHaveBeenCalledWith({ channelId: 4, returnTo: 'payouts' }));
});

it('starts over with another country only once the creator asks', async () => {
  language.mockReturnValue('de-DE');
  status.mockResolvedValue(account({ accountId: 'acct', country: 'FR' }));
  show();
  fireEvent.click(await screen.findByRole('button', { name: 'Change country' }));
  fireEvent.click(screen.getByRole('button', { name: 'Start over with this country' }));
  await waitFor(() => expect(start).toHaveBeenCalledWith({ country: 'DE', restart: true, channelId: 4, returnTo: 'payouts' }));
});

it('never shows what Stripe answers when it cannot be opened', async () => {
  language.mockReturnValue('fr-FR');
  start.mockRejectedValue({ response: { status: 500, data: { error: 'Invalid API Key provided: sk_test_****' } } });
  show();
  fireEvent.click(await screen.findByRole('button', { name: 'Connect Stripe' }));
  expect(await screen.findByRole('alert')).toHaveTextContent(/^Couldn’t open Stripe\. Try again in a moment\.$/);
});

it('takes the return from Stripe out of the address, so that a reload does not start over', async () => {
  show(`${PATH}?stripe=return&channel=4`);
  await waitFor(() => expect(address()).toBe(`${PATH}?channel=4`));
  expect(await screen.findByRole('button', { name: 'Connect Stripe' })).toBeInTheDocument();
});

it.each([
  ['is ready', () => status.mockResolvedValue(account({ accountId: 'acct', ready: true }))],
  ['cannot be read', () => status.mockRejectedValue(new Error('boom'))],
])('draws nothing when the account %s', async (_name, prepare) => {
  prepare();
  show();
  await waitFor(() => expect(status).toHaveBeenCalled());
  expect(screen.queryByRole('button')).not.toBeInTheDocument();
});
