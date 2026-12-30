import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { TERMS_VERSION, WITHDRAWAL_TEXT, WITHDRAWAL_VERSION } from '../../../constants/passConsent';
import type { Pass } from '../../../types/pass';
import { Checkout } from '../pass/Checkout';
import { youTubeId } from '../pass/youtube';

const mockPayByCard = jest.fn();
const mockRequireAuth = jest.fn();
jest.mock('../../../hooks/usePass', () => ({ useCheckout: () => ({ mutate: mockPayByCard, isPending: false }) }));
jest.mock('../../../hooks/useRequireAuth', () => ({ useRequireAuth: () => mockRequireAuth }));
jest.mock('../../../hooks/useOnchainPass', () => ({ useCryptoDirectBuy: () => ({ phase: 'idle', isPending: false, markCompletedFromResume: mockNews, markConflictFromResume: mockNews }) }));
const mockNews = jest.fn();
jest.mock('@rainbow-me/rainbowkit', () => ({ useConnectModal: () => ({}) }));
jest.mock('wagmi', () => ({ useAccount: () => ({ isConnected: false }) }));

const pass = { id: 'p1', slug: 'p1', title: 'A pass', price_cents: 4400, currency: 'USD', formatted_price: '$44.00', can_purchase: true, available_count: 5, supply_cap: 10, videos: [] } as unknown as Pass;
const show = (onPriceMoved = jest.fn()) => render(<MemoryRouter><Checkout pass={pass} open onOpen={jest.fn()} onClose={jest.fn()} onPriceMoved={onPriceMoved} /></MemoryRouter>);
const payButton = () => screen.getByRole('button', { name: 'Continue to payment' });
const agree = () => { fireEvent.click(screen.getByRole('checkbox', { name: /I accept the Terms of Sale/ })); fireEvent.click(screen.getByRole('checkbox', { name: /I expressly request/ })); };

beforeEach(() => { jest.clearAllMocks(); mockRequireAuth.mockResolvedValue(true); });

it('sells nothing until both boxes are ticked, and records the choices as they were made', async () => {
  show();
  expect(payButton()).toBeDisabled();
  fireEvent.click(screen.getByRole('checkbox', { name: /I accept the Terms of Sale/ }));
  expect(payButton()).toBeDisabled();
  fireEvent.click(screen.getByRole('checkbox', { name: /I expressly request/ }));
  fireEvent.click(screen.getByRole('button', { name: 'One more' }));
  expect(screen.getByText('$88.00')).toBeInTheDocument();
  fireEvent.click(payButton());
  await waitFor(() => expect(mockPayByCard).toHaveBeenCalledTimes(1));
  expect(mockPayByCard.mock.calls[0][0]).toMatchObject({
    passId: 'p1', quantity: 2, expectedUnitPriceCents: 4400,
    consent: { accepted_terms: true, accepted_withdrawal: true, terms_version: TERMS_VERSION, withdrawal_version: WITHDRAWAL_VERSION, creatorContactConsent: false },
  });
});

it('shows the legal sentence whole, links included', () => {
  show();
  expect(screen.getByRole('checkbox', { name: /I expressly request/ }).closest('label')).toHaveTextContent(WITHDRAWAL_TEXT);
});

it('pays nothing for a person who leaves the sign-in', async () => {
  mockRequireAuth.mockResolvedValue(false);
  show();
  agree();
  fireEvent.click(payButton());
  await waitFor(() => expect(mockRequireAuth).toHaveBeenCalled());
  expect(mockPayByCard).not.toHaveBeenCalled();
});

it('says a new price, and charges it only at the next press', async () => {
  const moved = jest.fn();
  mockPayByCard.mockImplementationOnce((_order, { onError }) => onError({
    isAxiosError: true,
    response: { status: 409, data: { error: { code: 'PRICE_CHANGED', details: { unitPriceCents: 5000, pricing: { mode: 'tiered', state: 'on_sale', currentPriceCents: 5000, leftAtCurrentPrice: 5, nextPriceCents: null, retryAfterSeconds: null, tiers: [] } } } } },
  }));
  show(moved);
  agree();
  fireEvent.click(payButton());
  expect(await screen.findByRole('alert')).toHaveTextContent(/The price is now .*50/);
  expect(moved).toHaveBeenCalled();
  expect(mockPayByCard).toHaveBeenCalledTimes(1);
  fireEvent.click(payButton());
  await waitFor(() => expect(mockPayByCard).toHaveBeenCalledTimes(2));
  expect(mockPayByCard.mock.calls[1][0].expectedUnitPriceCents).toBe(5000);
});

it('reads the number of a YouTube video in each of its addresses', () => {
  expect(['https://www.youtube.com/embed/abc?rel=0', 'https://www.youtube.com/watch?v=abc&t=3', 'https://youtu.be/abc?si=1', 'https://files.test/abc.mp4'].map(youTubeId)).toEqual(['abc', 'abc', 'abc', null]);
});
