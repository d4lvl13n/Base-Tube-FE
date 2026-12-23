import React from 'react';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { getDiscoveryFeed } from '../../../api/discovery';
import { site } from '../../copy/site';
import DiscoverPage from '../discover/DiscoverPage';

jest.mock('../../../api/discovery', () => ({ getDiscoveryFeed: jest.fn() }));
jest.mock('../../hub/entry', () => ({ PASSES_OPEN: false }));

const words = site.discover;
const feed = getDiscoveryFeed as jest.Mock;
const video = (id: number) => ({ id, title: `Video ${id}`, thumbnail_url: '', duration: 60, views_count: id, createdAt: '2020-01-01T00:00:00Z', channel: { id: 1, name: 'A channel', handle: 'a' } });
const answer = (ids: number[], hasMore = false, page = 1) => ({ data: ids.map(video), pagination: { page, hasMore, total: ids.length, limit: 28 } });

/** What the browser would say when the end of the wall comes near. */
let near: () => void = () => undefined;
const Observer = window.IntersectionObserver;
beforeEach(() => {
  feed.mockReset();
  window.scrollTo = jest.fn();
  window.IntersectionObserver = class { constructor(notify: (entries: unknown[]) => void) { near = () => notify([{ isIntersecting: true }]); } observe() {} disconnect() {} } as never;
});
afterEach(() => { window.IntersectionObserver = Observer; });

const Address = () => { const { pathname, search } = useLocation(); return <output>{pathname + search}</output>; };
const page = (address = '/discover') => render(
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })}><MemoryRouter initialEntries={[address]}><DiscoverPage /><Address /></MemoryRouter></QueryClientProvider>,
);
const titles = () => screen.getAllByRole('heading', { level: 2 }).map((title) => title.textContent);
const choose = (name: string) => fireEvent.mouseDown(screen.getByRole('tab', { name }), { button: 0 });

it('hangs the videos, each one opening its page, and never says that nobody watched', async () => {
  feed.mockResolvedValue(answer([0, 7]));
  page();
  expect(await screen.findByRole('link', { name: 'Video 7' })).toHaveAttribute('href', '/video/7');
  expect(screen.getByText(site.views(7))).toBeInTheDocument();
  expect(screen.queryByText(site.views(0))).not.toBeInTheDocument();
});

it('changes what hangs there, from the top, and keeps it in the address', async () => {
  feed.mockImplementation(({ sort }) => Promise.resolve(answer(sort === 'latest' ? [2] : [1])));
  page();
  await screen.findByRole('link', { name: 'Video 1' });
  choose(words.tabs.latest);
  expect(await screen.findByRole('link', { name: 'Video 2' })).toBeInTheDocument();
  expect(screen.getByText('/discover?tab=latest')).toBeInTheDocument();
  expect(window.scrollTo).toHaveBeenCalledWith(expect.objectContaining({ top: 0 }));
});

it('opens the popular ones on all time, so that a quiet week is not an empty page', async () => {
  feed.mockResolvedValue(answer([1]));
  page('/discover?tab=popular');
  await screen.findByRole('link', { name: 'Video 1' });
  expect(feed).toHaveBeenCalledWith(expect.objectContaining({ sort: 'popular', timeFrame: 'all' }));
  expect(screen.getByRole('combobox', { name: words.period })).toHaveTextContent(words.periods.all);
});

it('offers all time when a period has nothing', async () => {
  feed.mockImplementation(({ timeFrame }) => Promise.resolve(answer(timeFrame === 'all' ? [1] : [])));
  page('/discover?tab=popular&period=week');
  fireEvent.click(await screen.findByRole('button', { name: words.showAllTime }));
  expect(await screen.findByRole('link', { name: 'Video 1' })).toBeInTheDocument();
});

it('goes on by itself near the end, and shows a video once', async () => {
  feed.mockImplementation(({ page: at }) => Promise.resolve(at === 1 ? answer([1, 2], true) : answer([2, 3], false, 2)));
  page();
  await screen.findByRole('link', { name: 'Video 2' });
  act(() => near());
  await screen.findByRole('link', { name: 'Video 3' });
  expect(titles()).toEqual(['Video 1', 'Video 2', 'Video 3']);
});

it('keeps the wall when the next ones do not come, and waits for the person', async () => {
  feed.mockImplementation(({ page: at }) => (at === 1 ? Promise.resolve(answer([1], true)) : Promise.reject(new Error('down'))));
  page();
  await screen.findByRole('link', { name: 'Video 1' });
  act(() => near());
  const failure = await screen.findByText(words.moreFailed, undefined, { timeout: 8000 });
  expect(failure).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Video 1' })).toBeInTheDocument();
  const asked = feed.mock.calls.length;
  await act(async () => { await new Promise((done) => { setTimeout(done, 100); }); });
  expect(feed).toHaveBeenCalledTimes(asked);
}, 12_000);

it('has no way to the passes while they are closed', async () => {
  feed.mockResolvedValue(answer([1]));
  page('/discover?tab=passes');
  await screen.findByRole('link', { name: 'Video 1' });
  const bar = within(screen.getByRole('tablist', { name: words.title }));
  await waitFor(() => expect(bar.getAllByRole('tab').map((tab) => tab.textContent)).toEqual([words.tabs.trending, words.tabs.latest, words.tabs.popular]));
});
