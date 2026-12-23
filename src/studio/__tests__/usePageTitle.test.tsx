import { renderHook } from '@testing-library/react';
import { shell } from '../copy/shell';
import { usePageTitle } from '../usePageTitle';

const open = (page?: string) => renderHook(({ name }) => usePageTitle(name, 'Site'), { initialProps: { name: page } });

it('names the tab, and gives the title of the site back', () => {
  document.title = 'The site';
  const page = open('Discover');
  expect(document.title).toBe(shell.documentTitle('Discover', 'Site'));
  page.rerender({ name: undefined });
  expect(document.title).toBe('The site');
  page.unmount();
  expect(document.title).toBe('The site');
});

it('never comes back to a page that was left, even when the next one opens first', () => {
  document.title = 'The site';
  const channel = open('A channel');
  const leaderboard = open('Leaderboard');
  channel.unmount();
  expect(document.title).toBe(shell.documentTitle('Leaderboard', 'Site'));
  leaderboard.unmount();
  expect(document.title).toBe('The site');
});
