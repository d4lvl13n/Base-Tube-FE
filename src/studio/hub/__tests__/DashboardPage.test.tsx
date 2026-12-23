import React from 'react';
import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import DashboardPage from '../dashboard/DashboardPage';
import { getChannelViewMetrics, getChannelWatchHours, getGrowthMetrics } from '../../../api/analytics';
import { getChannelVideos } from '../../../api/channel';

const mockSelection = jest.fn();
jest.mock('../../../contexts/ChannelSelectionContext', () => ({ useChannelSelection: () => mockSelection() }));
jest.mock('../../../contexts/ConfigContext', () => ({ useConfig: () => ({ viewConfig: { countingRules: null } }) }));
jest.mock('../../../api/channel', () => ({ getChannelVideos: jest.fn() }));
jest.mock('../../../api/analytics', () => ({ ...jest.requireActual('../../../api/analytics'), getGrowthMetrics: jest.fn(), getChannelWatchHours: jest.fn(), getChannelViewMetrics: jest.fn() }));
// Pass sales have their own requests; these tests are about the channel.
jest.mock('../dashboard/PassSales', () => ({ PassSales: () => null }));

const CHANNEL = { id: 1, name: 'Base Tube', handle: 'basetube', subscribers_count: 312, videos_count: 2 };
const selection = (over: object = {}) => ({ channels: [CHANNEL], selectedChannel: CHANNEL, selectedChannelId: '1', isLoading: false, isError: false, retry: jest.fn(), ...over });
const series = (total: number | undefined, previousTotal: number | null) => ({ data: [], total, trend: null, previousTotal, windowDays: 7 });
const growth = (over: object = {}) => ({ metrics: { subscribers: series(4, 1), views: series(1204, 980), engagement: series(42, 0), ...over } });
const video = (id: number, over: object = {}) => ({ id, title: `Video ${id}`, views_count: 10, is_public: true, status: 'completed', createdAt: new Date().toISOString(), ...over });
const page = (data: object[]) => ({ data, pagination: { total: data.length, page: 1, limit: 5, totalPages: 1 } });

let client: QueryClient;
const show = () => render(<QueryClientProvider client={client}><MemoryRouter><DashboardPage /></MemoryRouter></QueryClientProvider>);
/** A figure is its name, then its value, then its scale. */
const figure = async (name: string) => {
  const term = (await screen.findAllByRole('term')).find((item) => item.textContent === name);
  return within(term!.parentElement!).getAllByRole('definition').map((item) => item.textContent!.replace('\u200b', ''));
};

beforeEach(() => {
  jest.clearAllMocks();
  mockSelection.mockReturnValue(selection());
  (getGrowthMetrics as jest.Mock).mockResolvedValue(growth());
  (getChannelWatchHours as jest.Mock).mockImplementation((_id, period) => Promise.resolve(period ? { totalWatchHours: 12, totalWatchSeconds: 43200 } : { totalWatchHours: 80, totalWatchSeconds: 288000 }));
  (getChannelViewMetrics as jest.Mock).mockResolvedValue({ totalViews: 52310 });
  (getChannelVideos as jest.Mock).mockResolvedValue(page([video(7), video(8, { is_public: false }), video(9, { status: 'failed' })]));
  client = new QueryClient();
  // Failures are shown at once: the requests' own retries would take seconds.
  client.getQueryCache().subscribe(({ query }) => { query.options.retry = false; });
});
afterEach(() => client.clear());

it('gives every figure its scale in counts, never a percentage', async () => {
  const { container } = show();
  await screen.findByText('1,204');
  expect(await figure('Views')).toEqual(['1,204', '980 the week before52,310 in total']);
  expect(await figure('New subscribers')).toEqual(['4', '312 in total']);
  expect(await figure('Watch time')).toEqual(['12.0 hours', '80.0 hours in total']);
  expect(await figure('Likes and comments')).toEqual(['42', '0 the week before']);
  expect(container.textContent).not.toMatch(/%|Infinity|NaN/);
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();
});

it('says a figure could not be loaded, never 0, and leaves the others alone', async () => {
  (getGrowthMetrics as jest.Mock).mockRejectedValue(new Error('boom'));
  show();
  expect(await screen.findByRole('alert')).toHaveTextContent('Some figures couldn’t be loaded.');
  expect((await figure('Views'))[0]).toBe('Not loaded');
  expect((await figure('New subscribers'))[0]).toBe('Not loaded');
  expect((await figure('Likes and comments'))[0]).toBe('Not loaded');
  expect((await figure('Watch time'))[0]).toBe('12.0 hours');
});

it('does not turn a count the server left out into 0', async () => {
  (getGrowthMetrics as jest.Mock).mockResolvedValue(growth({ views: series(undefined, null) }));
  show();
  await screen.findByText('42');
  expect((await figure('Views'))[0]).toBe('Not loaded');
});

it('opens a video from its row, and marks only what is out of the ordinary', async () => {
  show();
  const row = await screen.findByRole('link', { name: /Video 7/ });
  expect(row).toHaveAttribute('href', '/creator-hub/videos?highlight=7');
  expect(row).not.toHaveTextContent(/Public|Private|Failed|Processing/);
  expect(screen.getByRole('link', { name: /Video 8/ })).toHaveTextContent('Private');
  expect(screen.getByRole('link', { name: /Video 9/ })).toHaveTextContent('Failed');
});

it('before the first video, only offers to add one', async () => {
  (getChannelVideos as jest.Mock).mockResolvedValue(page([]));
  mockSelection.mockReturnValue(selection({ selectedChannel: { ...CHANNEL, videos_count: 0 } }));
  show();
  expect(await screen.findByRole('link', { name: 'Add videos' })).toHaveAttribute('href', '/creator-hub/uploads');
  expect(screen.queryByText('Last 7 days')).not.toBeInTheDocument();
});

it('without a channel, leads to the page that creates one', () => {
  mockSelection.mockReturnValue(selection({ channels: [], selectedChannel: undefined }));
  show();
  expect(screen.getByRole('link', { name: 'Create channel' })).toHaveAttribute('href', '/create-channel');
});

it('never takes a failed request for an account without a channel', () => {
  mockSelection.mockReturnValue(selection({ channels: [], selectedChannel: undefined, isError: true }));
  show();
  expect(screen.getByRole('alert')).toHaveTextContent('Couldn’t load your channels.');
  expect(screen.queryByRole('link', { name: 'Create channel' })).not.toBeInTheDocument();
});
