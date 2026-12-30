import React from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import ProfileFrame from '../ProfileFrame';
import SecurityPage from '../SecurityPage';

let mockByEmail = true;
jest.mock('../useAccount', () => ({ useSignedInByEmail: () => mockByEmail }));
jest.mock('../../shell/AccountMenu', () => ({ AccountMenu: () => null }));
jest.mock('@clerk/clerk-react', () => ({ UserProfile: () => <p>the sign-in settings</p> }));
jest.mock('../account/DeleteAccount', () => ({ DeleteAccount: () => null }));
jest.mock('../../auth/clerkLook', () => ({ clerkAccountLook: () => ({}) }));

const width = (value: number) => Object.defineProperty(window, 'innerWidth', { writable: true, configurable: true, value });
const show = (path: string) => render(
  <MemoryRouter initialEntries={[path]}>
    <Routes>
      <Route path="/profile" element={<ProfileFrame />}>
        <Route path="settings" element={<SecurityPage />} />
        <Route index element={<p>the profile</p>} />
        <Route path="*" element={<p>a page</p>} />
      </Route>
    </Routes>
  </MemoryRouter>,
);
const menu = () => screen.getByRole('navigation', { name: 'Your account' });
const current = () => within(menu()).getAllByRole('link').filter((link) => link.getAttribute('aria-current') === 'page').map((link) => link.textContent);

beforeEach(() => { localStorage.clear(); mockByEmail = true; width(1440); });

it.each([
  ['/profile', 'Profile'],
  ['/profile/passes', 'My passes'],
  ['/profile/history', 'Watch history'],
  ['/profile/points', 'Points'],
  ['/profile/invite', 'Invites'],
  ['/profile/settings', 'Email and security'],
])('%s has its place in the menu and names the browser tab', (path, name) => {
  show(path);
  expect(current()).toEqual([name]);
  expect(document.title).toBe(`${name} – Base.Tube`);
});

it('an account opened with a wallet has no sign-in settings', () => {
  mockByEmail = false;
  show('/profile/settings');
  expect(screen.getByText('the profile')).toBeInTheDocument();
  expect(within(menu()).queryByRole('link', { name: 'Email and security' })).not.toBeInTheDocument();
});

it('on a phone, three pages are in the bar and the others behind Menu', async () => {
  width(375);
  show('/profile/points');
  expect(within(menu()).getAllByRole('link').map((link) => link.textContent)).toEqual(['Profile', 'Passes', 'History']);
  fireEvent.click(screen.getByRole('button', { name: 'Menu' }));
  const sheet = await screen.findByRole('dialog');
  expect(within(sheet).getByRole('link', { name: 'Points' })).toHaveAttribute('aria-current', 'page');
  expect(within(sheet).getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/');
});
