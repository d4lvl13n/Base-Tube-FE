import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { Link, MemoryRouter, useNavigate } from 'react-router-dom';
import { AppFrame } from '../AppFrame';

jest.mock('../../useViewport', () => ({ useViewport: () => 'wide' }));

function Page() {
  const navigate = useNavigate();
  return (
    <AppFrame menu={() => null} topBar={null} tabBar={null}>
      <Link to="/other">Other</Link>
      <Link to="?tab=new" replace>Filter</Link>
      <button type="button" onClick={() => navigate(-1)}>Back</button>
    </AppFrame>
  );
}

const scroll = (top: number) => { const main = screen.getByRole('main'); main.scrollTop = top; fireEvent.scroll(main); };
const place = () => screen.getByRole('main').scrollTop;

beforeEach(() => { window.scrollTo = jest.fn(); render(<MemoryRouter initialEntries={['/']}><Page /></MemoryRouter>); });

it('starts a new page at its top, and goes back to where the last one was left', () => {
  scroll(900);
  fireEvent.click(screen.getByText('Other'));
  expect(place()).toBe(0);
  // The browser only says now that the page moved: that is the new page's place, not the old one's.
  fireEvent.scroll(screen.getByRole('main'));
  fireEvent.click(screen.getByText('Back'));
  expect(place()).toBe(900);
});

it('stays in place when a filter writes the address again, and remembers it from there', () => {
  scroll(400);
  fireEvent.click(screen.getByText('Filter'));
  expect(place()).toBe(400);
  fireEvent.click(screen.getByText('Other'));
  fireEvent.click(screen.getByText('Back'));
  expect(place()).toBe(400);
});
