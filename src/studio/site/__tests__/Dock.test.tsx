import React from 'react';
import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { site } from '../../copy/site';
import { Dock } from '../Dock';
import { isStagePath, isWatchPath, SITE_NAV } from '../nav';

jest.mock('../../shell/AccountMenu', () => ({ AccountMenu: () => null }));

const dock = (address: string) => {
  render(<MemoryRouter initialEntries={[address]}><Dock /></MemoryRouter>);
  return within(screen.getByRole('navigation', { name: site.navigation }));
};

it('reaches every public page, and names the one that is open', () => {
  const bar = dock('/discover');
  expect(bar.getAllByRole('link').map((link) => link.getAttribute('href'))).toEqual(SITE_NAV.map(({ path }) => path));
  expect(bar.getByRole('link', { current: 'page' })).toHaveTextContent(site.nav.discover);
});

it('claims no page on a video', () => {
  expect(dock('/video/12').queryByRole('link', { current: 'page' })).not.toBeInTheDocument();
});

it('knows the pages that open on pictures', () => {
  expect([isStagePath('/'), isStagePath('/video/12'), isStagePath('/discover'), isStagePath('/channel'), isStagePath('/channel/retro'), isStagePath('/subscribed'), isStagePath('/leaderboard')]).toEqual([true, true, true, true, true, true, false]);
  expect([isWatchPath('/video/12'), isWatchPath('/video/12/'), isWatchPath('/'), isWatchPath('/watch/a-pass'), isWatchPath('/p/a-pass')]).toEqual([true, true, false, true, false]);
  expect([isStagePath('/p/a-pass'), isStagePath('/watch/a-pass'), isStagePath('/pay/success'), isStagePath('/profile/passes')]).toEqual([true, true, true, false]);
});
