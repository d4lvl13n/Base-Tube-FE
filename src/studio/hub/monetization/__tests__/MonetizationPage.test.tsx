import React from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import MonetizationPage from '../MonetizationPage';

let mockOpen = true;
jest.mock('../../nav', () => ({ get PASSES_OPEN() { return mockOpen; } }));

function show(open: boolean) {
  mockOpen = open;
  return render(<MemoryRouter><MonetizationPage /></MemoryRouter>);
}
const valueOf = (name: string) => within(screen.getAllByRole('term').find((item) => item.textContent === name)!.parentElement!).getAllByRole('definition').map((item) => item.textContent!.replace('\u200b', ''));

it('states what a creator earns, from the terms the product applies', () => {
  show(true);
  expect(valueOf('Your share of each first sale')).toEqual(['90%', 'Base.Tube keeps 10%']);
  expect(valueOf('Your share of each resale')).toEqual(['5%', 'The seller gets 93%, Base.Tube 2%']);
  expect(valueOf('Sales by card')).toEqual(['Paid out by Stripe, on its usual schedule']);
  expect(valueOf('Sales in USDC')).toEqual(['Sent to your wallet once a day']);
});

it('leads to a new pass and to the simulator', () => {
  show(true);
  expect(screen.getByRole('link', { name: 'Create pass' })).toHaveAttribute('href', '/creator-hub/create-content-pass');
  expect(screen.getByRole('link', { name: 'Estimate your earnings' })).toHaveAttribute('href', '/creator-hub/revenue-simulator');
  expect(screen.queryByText('Passes are not open yet')).not.toBeInTheDocument();
});

it('offers no pass while they are closed, and says so', () => {
  show(false);
  expect(screen.getByText('Passes are not open yet')).toBeInTheDocument();
  expect(screen.queryByRole('link', { name: 'Create pass' })).not.toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Estimate your earnings' })).toBeInTheDocument();
});

it('answers a question where it is asked', () => {
  show(true);
  const answer = screen.getByText(/They stay on YouTube/);
  expect(answer).not.toBeVisible();
  fireEvent.click(screen.getByText('Do I have to move my videos?'));
  expect(answer).toBeVisible();
});
