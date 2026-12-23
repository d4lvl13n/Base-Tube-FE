import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import * as mockedApi from '../../../../api/analytics';
import AnalyticsPage from '../AnalyticsPage';

const mockSelection = jest.fn();
jest.mock('../../../../contexts/ChannelSelectionContext', () => ({ useChannelSelection: () => mockSelection() }));
jest.mock('../../../../contexts/ConfigContext', () => ({ useConfig: () => ({ viewConfig: { countingRules: { summary: 'A view counts after 30 seconds.' } } }) }));
jest.mock('../../../../api/analytics', () => ({
  ...jest.requireActual('../../../../api/analytics'),
  getGrowthMetrics: jest.fn(),
  getChannelWatchHours: jest.fn(),
  getChannelViewMetrics: jest.fn(),
  getChannelWatchPatterns: jest.fn(),
  getChannelDemographics: jest.fn(),
  getChannelVideosPerformance: jest.fn(),
  getEngagementTrends: jest.fn(),
  getSocialMetrics: jest.fn(),
  getTopSharedContent: jest.fn(),
  getTopComments: jest.fn(),
  getChannelInsights: jest.fn(),
}));
const api = mockedApi as unknown as Record<string, jest.Mock>;

const CHANNEL = { id: 1, name: 'Base Tube', handle: 'basetube', subscribers_count: 312 };
const selection = (over: object = {}) => ({ channels: [CHANNEL], selectedChannel: CHANNEL, isLoading: false, isError: false, retry: jest.fn(), ...over });

const today = () => new Date().toISOString().slice(0, 10);
const series = (total: number | undefined, previousTotal: number | null, data: object[] = []) => ({ data, total, previousTotal, trend: null, windowDays: 30 });
const growth = (period: string, over: object = {}) => ({
  period,
  metrics: {
    granularity: period === 'all' ? 'month' : 'day',
    subscribers: series(4, period === 'all' ? null : 1, [{ date: today(), value: 4 }]),
    views: series(1204, period === 'all' ? null : 980, [{ date: today(), value: 1204 }]),
    engagement: series(42, period === 'all' ? null : 0),
    ...over,
  },
});
const patterns = (over: object = {}) => ({
  hourlyPatterns: [{ hour: 12, viewCount: 40 }],
  weekdayPatterns: [{ dayOfWeek: 1, viewCount: 47 }],
  durationStats: { averageWatchDuration: 95, totalViews: 47, uniqueViewers: 21 },
  retentionByDuration: [{ durationCategory: 'short', retentionRate: 40, viewCount: 30 }, { durationCategory: 'long', retentionRate: 10, viewCount: 10 }],
  topRetainedVideos: [],
  uniqueViewersRule: 'Signed-in viewers are counted once per account.',
  watchTimeAccurateFrom: '2026-08-30',
  ...over,
});
const video = (id: number, over: object = {}) => ({
  id, title: `Video ${id}`, thumbnail_url: '', createdAt: '2026-11-02T10:00:00Z', duration: 600, views: 250, likes: 10, comments: 5,
  average_watch_duration_seconds: 90, average_percentage_viewed: 42.4, watch_seconds_total: 22500, percent_watched_sum: 0, completed_views: 61, ...over,
});
const videoPage = (videos: object[], page = 1, totalPages = 1) => ({ videos, pagination: { total: 0, page, limit: 50, totalPages }, watchTimeAccurateFrom: '2026-08-30', period: '30d' });

let client: QueryClient;
const Here = () => <p data-testid="here">{useLocation().search}</p>;
const show = (address = '') => render(
  <QueryClientProvider client={client}>
    <MemoryRouter initialEntries={[`/creator-hub/analytics${address}`]}><AnalyticsPage /><Here /></MemoryRouter>
  </QueryClientProvider>,
);
const here = () => new URLSearchParams(screen.getByTestId('here').textContent!);
/** A figure is its name, then its value, then its scale. */
const figure = async (name: string, inside: HTMLElement = document.body) => {
  const term = (await within(inside).findAllByRole('term')).find((item) => item.textContent === name);
  return within(term!.parentElement!).getAllByRole('definition').map((item) => item.textContent!.replace('\u200b', ''));
};
const boom = () => Promise.reject(new Error('Request failed with status code 500'));

beforeEach(() => {
  jest.clearAllMocks();
  mockSelection.mockReturnValue(selection());
  api.getGrowthMetrics.mockImplementation((period) => Promise.resolve(growth(period)));
  api.getChannelWatchHours.mockImplementation((_id, period) => Promise.resolve({ totalWatchSeconds: period ? 43200 : 288000, totalWatchHours: 0, watchTimeAccurateFrom: '2026-08-30' }));
  api.getChannelViewMetrics.mockResolvedValue({ totalViews: 52310, uniqueViewers: 9001, signedInViewers: 8000, signedOutNetworks: 1001, completedViews: 1300 });
  api.getChannelWatchPatterns.mockResolvedValue(patterns());
  api.getChannelDemographics.mockResolvedValue({ geoDistribution: [], deviceUsage: [], measuredSince: null, totalViews: 0 });
  api.getChannelVideosPerformance.mockResolvedValue(videoPage([video(7), video(8, { title: 'Second', views: 0, likes: 0, comments: 0 })]));
  api.getEngagementTrends.mockImplementation((_id, period) => Promise.resolve({
    period, granularity: period === 'all' ? 'week' : 'day', likeGrowth: [{ date: today(), count: 30 }], commentGrowth: [{ date: today(), count: 12 }], shareGrowth: [{ date: today(), count: 3 }],
  }));
  api.getSocialMetrics.mockResolvedValue({ interactions: { commentsFromOthers: 5, commentsAnswered: 3, averageResponseTime: 2.5, windowDays: 30 } });
  api.getTopSharedContent.mockResolvedValue({ appliedPeriod: '30d', items: [{ id: '7', title: 'Video 7', thumbnail: '', shares: 3 }, { id: '8', title: 'Second', thumbnail: '', shares: 0 }] });
  api.getTopComments.mockResolvedValue([
    { id: 1, username: 'sam', avatar: '', comment: 'This helped', likes: 4, videoTitle: 'Video 7', videoId: '7', date: new Date().toISOString() },
    { id: 2, username: 'troll', avatar: '', comment: 'Removed words', likes: 0, videoTitle: 'Video 7', videoId: '7', date: new Date().toISOString(), status: 'removed' },
  ]);
  api.getChannelInsights.mockResolvedValue({ status: 'generating' });
  client = new QueryClient();
  // Failures are shown at once: the requests' own retries would take seconds.
  client.getQueryCache().subscribe(({ query }) => { query.options.retry = false; });
});
afterEach(() => client.clear());

describe('the address', () => {
  it.each([
    ['', 'Overview'], ['?tab=overview', 'Overview'], ['?tab=growth', 'Overview'], ['?tab=Growth', 'Overview'],
    ['?tab=content', 'Audience'], ['?tab=audience', 'Audience'], ['?tab=engagement', 'Reactions'],
    ['?tab=video-performance', 'Videos'], ['?tab=Video%20Performance', 'Videos'], ['?tab=ai_insights', 'Insights'], ['?tab=nothing', 'Overview'],
  ])('%s opens %s', (address, tab) => {
    show(address);
    expect(screen.getByRole('tab', { selected: true })).toHaveTextContent(tab);
  });

  it('keeps the tab, the period and the chart', async () => {
    show();
    fireEvent.click(await screen.findByRole('radio', { name: 'Subscribers' }));
    fireEvent.click(screen.getByRole('radio', { name: '7 days' }));
    fireEvent.mouseDown(screen.getByRole('tab', { name: 'Audience' }), { button: 0 });
    expect(Object.fromEntries(here())).toEqual({ chart: 'subscribers', period: '7d', tab: 'audience' });
    await waitFor(() => expect(api.getChannelWatchPatterns).toHaveBeenLastCalledWith('1', '7d'));
  });

  it('offers 90 days only where the server counts them', () => {
    const { unmount } = show('?tab=videos&period=90d');
    expect(screen.getByRole('radio', { name: '90 days' })).toBeChecked();
    unmount();
    show('?tab=reactions&period=90d');
    expect(screen.queryByRole('radio', { name: '90 days' })).not.toBeInTheDocument();
    expect(screen.getByRole('radio', { name: '30 days' })).toBeChecked();
  });

  it('asks for insights only when their tab is open', async () => {
    show();
    await screen.findByText('1,204');
    expect(api.getChannelInsights).not.toHaveBeenCalled();
    fireEvent.mouseDown(screen.getByRole('tab', { name: 'Insights' }), { button: 0 });
    await waitFor(() => expect(api.getChannelInsights).toHaveBeenCalledTimes(1));
    expect(api.getChannelInsights).toHaveBeenCalledWith('1', '30d');
  });
});

describe('overview', () => {
  it('gives every figure its scale in counts, never a percentage', async () => {
    const { container } = show();
    await screen.findByText('1,204');
    expect(await figure('Views')).toEqual(['1,204', '980 in the 30 days before52,310 in total']);
    expect(await figure('New subscribers')).toEqual(['4', '1 in the 30 days before312 in total']);
    expect(await figure('Watch time')).toEqual(['12.0 hours', '80.0 hours in total']);
    expect(await figure('Viewers')).toEqual(['21', '9,001 in total']);
    expect(container.textContent).not.toMatch(/%|Infinity|NaN/);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('draws the views day by day, or the subscribers', async () => {
    show();
    const views = await screen.findByRole('table', { name: 'Views per day' });
    // 30 days touch 31 calendar days.
    expect(within(views).getAllByRole('row')).toHaveLength(32);
    expect(within(views).getAllByRole('row')[31]).toHaveTextContent('1,204 views');
    fireEvent.click(screen.getByRole('radio', { name: 'Subscribers' }));
    expect(within(screen.getByRole('table', { name: 'New subscribers per day' })).getAllByRole('row')[31]).toHaveTextContent('4 new subscribers');
  });

  it('has nothing to compare all time with', async () => {
    show('?period=all');
    expect(await figure('Subscribers')).toEqual(['312', '']);
    await screen.findByText('1,204');
    expect(await figure('Views')).toEqual(['1,204', '']);
    expect(screen.getByRole('table', { name: 'Views per month' })).toBeInTheDocument();
  });

  it('says how a view and a viewer are counted', async () => {
    show();
    await screen.findByText('21');
    fireEvent.click(screen.getByRole('button', { name: 'About views' }));
    expect(await screen.findByText('A view counts after 30 seconds. Your own views count like any viewer’s.')).toBeInTheDocument();
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
    fireEvent.click(screen.getByRole('button', { name: 'About viewers' }));
    expect(await screen.findByText('Signed-in viewers are counted once per account.')).toBeInTheDocument();
    expect(screen.getByText('Since the start: 8,000 signed in, 1,001 signed out.')).toBeInTheDocument();
  });

  it('says a figure could not be loaded, never 0, and leaves the others alone', async () => {
    api.getGrowthMetrics.mockImplementation(boom);
    show();
    expect(await screen.findByRole('alert')).toHaveTextContent('Some figures couldn’t be loaded.');
    expect((await figure('Views'))[0]).toBe('Not loaded');
    expect((await figure('New subscribers'))[0]).toBe('Not loaded');
    expect((await figure('Watch time'))[0]).toBe('12.0 hours');
    expect((await figure('Viewers'))[0]).toBe('21');

    api.getGrowthMetrics.mockImplementation((period) => Promise.resolve(growth(period)));
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('1,204')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('does not turn a count the server left out into 0', async () => {
    api.getGrowthMetrics.mockResolvedValue(growth('30d', { views: series(undefined, null) }));
    show();
    await waitFor(async () => expect((await figure('New subscribers'))[0]).toBe('4'));
    expect((await figure('Views'))[0]).toBe('Not loaded');
  });

  it('keeps the last figures in place, with their own words, while another period loads', async () => {
    show();
    await screen.findByText('1,204');
    api.getGrowthMetrics.mockReturnValue(new Promise(() => undefined));
    fireEvent.click(screen.getByRole('radio', { name: '7 days' }));
    await waitFor(() => expect(api.getGrowthMetrics).toHaveBeenLastCalledWith('7d', '1'));
    expect((await figure('Views'))[0]).toBe('1,204');
    expect((await figure('Views'))[1]).toContain('980 in the 30 days before');
  });
});

describe('videos', () => {
  const rows = () => within(screen.getByRole('table', { name: 'Videos' })).getAllByRole('row').slice(1);

  it('lists every video with its figures, and no average for one nobody watched', async () => {
    show('?tab=videos');
    const [first, second] = await screen.findByRole('button', { name: 'Video 7' }).then(rows);
    expect(within(first).getAllByRole('cell').slice(0, 6).map((cell) => cell.textContent)).toEqual(['250', '10', '5', '1 min 30 s', '42%', 'Nov 2, 2026']);
    expect(within(second).getAllByRole('cell').slice(0, 6).map((cell) => cell.textContent)).toEqual(['0', '0', '0', '–', '–', 'Nov 2, 2026']);
  });

  it('sorts on the server: the same column again turns it over', async () => {
    show('?tab=videos');
    await screen.findByRole('button', { name: 'Video 7' });
    const asked = () => api.getChannelVideosPerformance.mock.calls.slice(-1)[0][1];
    expect(asked()).toEqual({ page: 1, limit: 50, sort_by: 'views', order: 'desc', period: '30d' });
    fireEvent.click(screen.getByRole('button', { name: 'Average part watched' }));
    await waitFor(() => expect(asked()).toMatchObject({ sort_by: 'average_percentage_viewed', order: 'desc' }));
    fireEvent.click(screen.getByRole('button', { name: 'Average part watched' }));
    await waitFor(() => expect(asked()).toMatchObject({ sort_by: 'average_percentage_viewed', order: 'asc' }));
    expect(screen.getByRole('columnheader', { name: 'Average part watched' })).toHaveAttribute('aria-sort', 'ascending');
    expect(Object.fromEntries(here())).toEqual({ tab: 'videos', sort: 'part', order: 'asc' });
  });

  it('searches every video, not only the ones already read', async () => {
    api.getChannelVideosPerformance.mockImplementation((_id, { page }) => Promise.resolve(
      page === 1 ? videoPage([video(1), video(2)], 1, 2) : videoPage([video(3, { title: 'The old interview' })], 2, 2),
    ));
    show('?tab=videos');
    await screen.findByRole('button', { name: 'Video 1' });
    fireEvent.change(screen.getByRole('searchbox', { name: 'Search videos' }), { target: { value: 'interview' } });
    expect(await screen.findByRole('button', { name: 'The old interview' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Video 1' })).not.toBeInTheDocument();
    expect(screen.getByText('1 video found')).toBeInTheDocument();

    fireEvent.change(screen.getByRole('searchbox', { name: 'Search videos' }), { target: { value: 'zzz' } });
    fireEvent.click(await screen.findByRole('button', { name: 'Show all videos' }));
    expect(await screen.findByRole('button', { name: 'Video 1' })).toBeInTheDocument();
  });

  it('shows a screenful, then more on demand', async () => {
    api.getChannelVideosPerformance.mockImplementation((_id, { page }) => Promise.resolve(
      page === 1 ? videoPage(Array.from({ length: 25 }, (_, index) => video(index + 1)), 1, 2) : videoPage([video(99)], 2, 2),
    ));
    show('?tab=videos');
    await screen.findByRole('button', { name: 'Video 1' });
    expect(rows()).toHaveLength(20);
    fireEvent.click(screen.getByRole('button', { name: 'Show more' }));
    expect(await screen.findByRole('button', { name: 'Video 99' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Show more' })).not.toBeInTheDocument();
  });

  it('never takes a failed request for a channel without videos', async () => {
    api.getChannelVideosPerformance.mockImplementation(boom);
    show('?tab=videos');
    expect(await screen.findByRole('alert')).toHaveTextContent('Couldn’t load your videos.');
    expect(screen.queryByText('No videos yet')).not.toBeInTheDocument();
  });

  it('before the first video, only offers to add one', async () => {
    api.getChannelVideosPerformance.mockResolvedValue(videoPage([]));
    show('?tab=videos');
    expect(await screen.findByRole('link', { name: 'Add videos' })).toHaveAttribute('href', '/creator-hub/uploads');
    expect(screen.queryByRole('searchbox')).not.toBeInTheDocument();
  });
});

describe('one video', () => {
  it('opens from its row with all its figures, and closes with the address', async () => {
    show('?tab=videos');
    fireEvent.click(await screen.findByRole('button', { name: 'Video 7' }));
    const sheet = await screen.findByRole('dialog', { name: 'Video 7' });
    expect(here().get('video')).toBe('7');
    expect(sheet).toHaveTextContent('Last 30 days');
    expect((await figure('Views', sheet))[0]).toBe('250');
    expect(await figure('Likes', sheet)).toEqual(['10', '4 per 100 views']);
    expect(await figure('Average watch time', sheet)).toEqual(['1 min 30 s', 'of 10 min']);
    // The channel: 30 views at 40% and 10 at 10%.
    await waitFor(async () => expect(await figure('Average part watched', sheet)).toEqual(['42%', '33% on your whole channel']));
    expect(await figure('Watched to the end', sheet)).toEqual(['61', 'of 250 views']);
    expect(await figure('Watch time', sheet)).toEqual(['6.3 hours', '']);
    expect(within(sheet).getByRole('link', { name: 'View video' })).toHaveAttribute('href', '/video/7');
    expect(within(sheet).getByRole('link', { name: 'Find in your videos' })).toHaveAttribute('href', '/creator-hub/videos?highlight=7');

    fireEvent.click(within(sheet).getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(here().get('video')).toBeNull());
    expect(here().get('tab')).toBe('videos');
  });

  it('says no rate and no average for a few or no views', async () => {
    show('?tab=videos&video=8');
    const sheet = await screen.findByRole('dialog', { name: 'Second' });
    expect(await figure('Likes', sheet)).toEqual(['0', '']);
    expect(within(sheet).queryByText('Average watch time')).not.toBeInTheDocument();
    expect(sheet.textContent).not.toMatch(/%|NaN|per 100/);
  });

  it('is found from its address on any tab, however old it is', async () => {
    api.getChannelVideosPerformance.mockImplementation((_id, { page }) => Promise.resolve(videoPage([video(page * 10)], page, 3)));
    show('?video=30');
    expect(await screen.findByRole('dialog', { name: 'Video 30' })).toBeInTheDocument();
    expect(api.getChannelVideosPerformance).toHaveBeenCalledTimes(3);
  });

  it('says when it is not there, and when it could not be read', async () => {
    const { unmount } = show('?video=404');
    expect(await screen.findByRole('dialog', { name: 'This video isn’t in your statistics' })).toBeInTheDocument();
    unmount();
    client.clear();
    api.getChannelVideosPerformance.mockImplementation(boom);
    show('?video=7');
    expect(await screen.findByRole('alert')).toHaveTextContent('Couldn’t load this video.');
  });
});

describe('audience', () => {
  it('says how long, when and by length of video, with the views behind each share', async () => {
    show('?tab=audience');
    await screen.findByText('1 min 35 s');
    expect(await figure('Average watch time')).toEqual(['1 min 35 s', '47 views']);
    expect((await figure('Average part watched'))[0]).toBe('33%');
    expect(await figure('Watched to the end')).toEqual(['1,300', 'of 52,310 views since the start']);
    expect(within(screen.getByRole('list', { name: 'Part watched by video length' })).getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      '1 to 5 min40% of the video, 30 views', 'Over 20 min10% of the video, 10 views',
    ]);
    const days = within(screen.getByRole('list', { name: 'Views by day of the week' })).getAllByRole('listitem').map((item) => item.textContent);
    expect([days[0], days[6]]).toEqual(['Monday0 views', 'Sunday47 views']);
    const hours = within(screen.getByRole('table', { name: 'Views by hour of the day' })).getAllByRole('row');
    expect(hours).toHaveLength(25);
    expect(hours.filter((row) => row.textContent!.includes('40 views'))).toHaveLength(1);
  });

  it('draws countries and devices only once the server says since when it counts them', async () => {
    const { unmount } = show('?tab=audience');
    await screen.findByText('1 min 35 s');
    expect(screen.queryByText('Countries')).not.toBeInTheDocument();
    unmount();
    client.clear();

    api.getChannelDemographics.mockResolvedValue({
      measuredSince: '2026-11-14T00:00:00.000Z', totalViews: 30,
      geoDistribution: [{ country: 'France', countryCode: 'FR', viewCount: 20 }, { country: 'Unknown', countryCode: 'ZZ', viewCount: 4 }],
      deviceUsage: [{ type: 'Mobile', viewCount: 25 }],
    });
    show('?tab=audience&period=7d');
    const countries = await screen.findByRole('list', { name: 'Countries' });
    expect(within(countries).getAllByRole('listitem').map((item) => item.textContent)).toEqual(['France20 views', 'Unknown4 views', 'Other countries6 views']);
    expect(screen.getByRole('list', { name: 'Devices' })).toHaveTextContent('Mobile25 views');
    expect(api.getChannelDemographics).toHaveBeenLastCalledWith('1', 'last7');
    fireEvent.click(screen.getByRole('button', { name: 'About countries' }));
    expect(await screen.findByText('Counted since Nov 14, 2026. Nothing before that date is included.')).toBeInTheDocument();
  });

  it('without a view in the period, leads to all time instead of drawing zeros', async () => {
    api.getChannelWatchPatterns.mockResolvedValueOnce(patterns({ durationStats: { averageWatchDuration: 0, totalViews: 0, uniqueViewers: 0 } }));
    show('?tab=audience');
    fireEvent.click(await screen.findByRole('button', { name: 'Show all time' }));
    expect(here().get('period')).toBe('all');
    expect(await screen.findByText('1 min 35 s')).toBeInTheDocument();
  });

  it('does not take a count the server left out for a period without views', async () => {
    api.getChannelWatchPatterns.mockResolvedValue(patterns({ durationStats: undefined }));
    show('?tab=audience');
    await screen.findByRole('list', { name: 'Part watched by video length' });
    expect((await figure('Average watch time'))[0]).toBe('Not loaded');
    expect(screen.queryByText('No views in this period')).not.toBeInTheDocument();
  });

  it('before the first view, leads to adding videos', async () => {
    api.getChannelWatchPatterns.mockResolvedValue(patterns({ durationStats: { averageWatchDuration: 0, totalViews: 0, uniqueViewers: 0 } }));
    show('?tab=audience&period=all');
    expect(await screen.findByText('No views yet')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Add videos' })).toHaveAttribute('href', '/creator-hub/uploads');
  });

  it('says what could not be loaded', async () => {
    api.getChannelWatchPatterns.mockImplementation(boom);
    show('?tab=audience');
    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect((await figure('Average watch time'))[0]).toBe('Not loaded');
    expect((await figure('Watched to the end'))[0]).toBe('1,300');
    expect(screen.queryByText('No views in this period')).not.toBeInTheDocument();
  });
});

describe('reactions', () => {
  it('adds the whole period, and compares it in counts', async () => {
    show('?tab=reactions');
    await screen.findByText('42');
    expect(await figure('Likes and comments')).toEqual(['42', '0 in the 30 days before3.5 per 100 views']);
    expect((await figure('Likes'))[0]).toBe('30');
    expect((await figure('Comments'))[0]).toBe('12');
    expect((await figure('Shares'))[0]).toBe('3');
    expect(await figure('Comments you answered')).toEqual(['3 of 5', 'First reply after 2.5 h on average']);
  });

  it('gives no rate below 100 views, and nothing to answer when nobody wrote', async () => {
    api.getGrowthMetrics.mockResolvedValue(growth('30d', { views: series(19, 0), engagement: series(25, 0) }));
    api.getSocialMetrics.mockResolvedValue({ interactions: { commentsFromOthers: 0, commentsAnswered: 0, averageResponseTime: 0, windowDays: 30 } });
    show('?tab=reactions');
    await screen.findByText('25');
    expect(await figure('Likes and comments')).toEqual(['25', '0 in the 30 days before']);
    expect(await figure('Comments you answered')).toEqual(['None to answer', '']);
  });

  it('draws one series at a time, by week for all time', async () => {
    show('?tab=reactions&period=all&chart=comments');
    const chart = await screen.findByRole('table', { name: 'Comments per week' });
    expect(within(chart).getAllByRole('row').slice(-1)[0]).toHaveTextContent('12 comments');
  });

  it('opens a shared video beside the page, and a comment where it can be answered', async () => {
    show('?tab=reactions');
    expect(await screen.findByRole('link', { name: /sam.*This helped/ })).toHaveAttribute('href', '/video/7');
    expect(screen.queryByText('Removed words')).not.toBeInTheDocument();
    const shared = await screen.findByRole('button', { name: /Video 7.*3 shares/ });
    expect(screen.queryByRole('button', { name: /Second/ })).not.toBeInTheDocument();
    fireEvent.click(shared);
    expect(await screen.findByRole('dialog', { name: 'Video 7' })).toBeInTheDocument();
  });

  it('says when the server counted the shared videos over another period', async () => {
    api.getTopSharedContent.mockResolvedValue({ appliedPeriod: 'all', items: [{ id: '7', title: 'Video 7', thumbnail: '', shares: 3 }] });
    show('?tab=reactions&period=7d');
    const title = await screen.findByRole('heading', { name: 'Most shared videos' });
    expect(title.parentElement).toHaveTextContent('All time');
  });

  it('keeps each failure to its own figures', async () => {
    api.getEngagementTrends.mockImplementation(boom);
    api.getTopComments.mockImplementation(boom);
    show('?tab=reactions');
    expect(await screen.findByText('Couldn’t load your top comments.')).toBeInTheDocument();
    expect((await figure('Likes'))[0]).toBe('Not loaded');
    expect((await figure('Likes and comments'))[0]).toBe('42');
    expect((await figure('Comments you answered'))[0]).toBe('3 of 5');
  });
});

it('without a channel, leads to the page that creates one and asks for no statistics', () => {
  mockSelection.mockReturnValue(selection({ channels: [], selectedChannel: undefined }));
  show();
  expect(screen.getByRole('link', { name: 'Create channel' })).toHaveAttribute('href', '/create-channel');
  expect(screen.queryByRole('tab')).not.toBeInTheDocument();
  expect(api.getGrowthMetrics).not.toHaveBeenCalled();
});
