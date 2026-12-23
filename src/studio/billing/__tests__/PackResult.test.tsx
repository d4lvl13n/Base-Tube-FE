import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { creditsApi } from '../../../api/credits';
import { PackResult } from '../PackResult';
import { PACK_MAX_POLLS, PACK_POLL_INTERVAL_MS } from '../usePackConfirmation';

const mockAccount = { account: 'clerk:alice', resolved: true, email: null };
jest.mock('../../../hooks/useStudioAccount', () => ({ useStudioAccount: () => mockAccount.account, useStudioAccountState: () => mockAccount }));
jest.mock('../../../api/credits', () => ({ creditsApi: { getCreditBalance: jest.fn(), getCreditLedger: jest.fn() } }));
const balance = creditsApi.getCreditBalance as jest.Mock;
const ledger = creditsApi.getCreditLedger as jest.Mock;
const entry = (sessionId: string) => ({ type: 'purchase', balanceDelta: 50, metadata: { sessionId } });
const show = (search = '?session_id=cs_test_qa&return=%2Fai-thumbnails%2Fgenerate') =>
  render(<QueryClientProvider client={new QueryClient()}><MemoryRouter initialEntries={[`/credits/success${search}`]}><PackResult /></MemoryRouter></QueryClientProvider>);
const settle = () => act(async () => { for (let i = 0; i < 6; i++) await Promise.resolve(); });
const later = async () => { await act(async () => { jest.advanceTimersByTime(PACK_POLL_INTERVAL_MS); }); await settle(); };
const title = () => screen.getByRole('heading', { level: 1 }).textContent;

beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  mockAccount.account = 'clerk:alice';
  sessionStorage.clear();
  balance.mockResolvedValue({ creditInfo: { balance: 1051, available: 1051, reserved: 0 } });
  ledger.mockResolvedValue([entry('cs_test_qa')]);
});
afterEach(() => jest.useRealTimers());

it('confirms an already-credited checkout on the first read, including after refresh', async () => {
  const view = show();
  await settle();
  expect(title()).toBe('50 credits added');
  expect(screen.getByText('You have 1,051 credits.')).toBeInTheDocument();
  expect(screen.getByRole('link')).toHaveAttribute('href', '/ai-thumbnails/generate');
  view.unmount();
  show();
  await settle();
  expect(title()).toBe('50 credits added');
});

it('does not infer success from unrelated purchases or a balance increase', async () => {
  ledger.mockResolvedValue([entry('cs_other')]);
  balance.mockResolvedValueOnce({ creditInfo: { balance: 1001, available: 1001 } });
  show();
  await settle();
  await later();
  expect(title()).toBe('Adding your credits…');
  ledger.mockResolvedValue([entry('cs_test_qa')]);
  await later();
  expect(title()).toBe('50 credits added');
});

it('does not confirm a refund, and stops waiting after a while with a way to check again', async () => {
  ledger.mockResolvedValue([{ ...entry('cs_test_qa'), type: 'refund', balanceDelta: -50 }]);
  show();
  await settle();
  for (let read = 1; read < PACK_MAX_POLLS; read += 1) await later();
  expect(title()).toBe('Still waiting for your credits');
  expect(ledger).toHaveBeenCalledTimes(PACK_MAX_POLLS);
  expect(screen.getByText(/Do not start another checkout/)).toBeInTheDocument();
  ledger.mockResolvedValue([entry('cs_test_qa')]);
  fireEvent.click(screen.getByRole('button', { name: 'Check again' }));
  await settle();
  expect(title()).toBe('50 credits added');
});

it('says the payment is safe when the credits cannot be read', async () => {
  ledger.mockRejectedValue(new Error('unavailable'));
  show();
  await settle();
  expect(title()).toBe("Couldn't read your credits");
  expect(screen.getByText(/Your payment is safe/)).toBeInTheDocument();
});

it('asks a signed-out person to sign in, and says when there is nothing to confirm', async () => {
  mockAccount.account = 'anonymous';
  const view = show();
  await settle();
  expect(title()).toBe('Sign in to see your credits');
  expect(balance).not.toHaveBeenCalled();
  view.unmount();
  show('');
  expect(title()).toBe('No payment to confirm');
});
