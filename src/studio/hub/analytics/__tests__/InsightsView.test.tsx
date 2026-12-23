import React from 'react';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { getChannelInsights } from '../../../../api/analytics';
import type { ChannelInsightsV3 } from '../../../../types/insights';
import { InsightsView } from '../insights/InsightsView';

jest.mock('../../../../api/analytics', () => ({ getChannelInsights: jest.fn() }));
const ask = getChannelInsights as jest.Mock;

const hoursAgo = (hours: number) => new Date(Date.now() - hours * 3_600_000).toISOString();
const report = (over: Partial<ChannelInsightsV3> = {}): ChannelInsightsV3 => ({
  schemaVersion: 3,
  channelId: 66,
  period: '30d',
  generatedAt: hoursAgo(2),
  dataMode: 'ok',
  coverage: { views: 47, videos: 12, watchSeconds: 7200, days: 30 },
  sample: { size: 12, of: 12 },
  facts: [],
  packaging: {
    positioning: 'A channel about software testing, aimed at working developers.',
    headline: 'Your titles name the tool and your thumbnails name nothing.',
    gaps: [{ text: 'The walkthrough promises a build the image never shows.', videoIds: ['1', '99'] }],
    fixes: [{ title: 'Then the colors', detail: 'Keep two.', order: 2 }, { title: 'Put the promise on the image', detail: 'Carry the same short phrase.', order: 1 }],
    perVideo: [{ videoId: '1', note: 'The title carries the whole promise.', videoTitle: 'A test video', thumbnailUrl: null }],
    nicheComparison: { theyDo: ['They lead with the outcome.'], youDo: ['You lead with the tool name.'], tryNext: ['Try naming the result first.'] },
    reviewed: 1,
  },
  hypotheses: [{ text: 'The shared layout may aid recognition.', basedOn: ['views', 'avg_percent_watched', '123', 'new_metric'] }],
  experiments: [{ title: 'Try one subject per thumbnail', variantBrief: 'Build a thumbnail with a single subject.', method: 'Publish both and compare after a month.', priority: 1 }],
  nicheReference: { query: 'unit testing', peerCount: 20, window: 'this_year', medianViewsPerVideo: 15000, medianUploadsPerWeek: null, medianTitleLength: 52, commonPatterns: [], disclaimer: 'A reference, not a target.' },
  ...over,
});
const ready = (data: ChannelInsightsV3, refreshRemaining = 3) => ({ status: 'ready', data, meta: { cached: false, refreshRemaining } });
const refused = (status: number, data?: object) => Object.assign(new Error(`Request failed with status code ${status}`), { response: { status, data } });

const openVideo = jest.fn();
let client: QueryClient;
const show = () => render(<QueryClientProvider client={client}><MemoryRouter><InsightsView channelId="66" period="30d" onOpenVideo={openVideo} /></MemoryRouter></QueryClientProvider>);
const update = () => screen.getByRole('button', { name: 'Update insights' });
const section = (title: string) => screen.getByRole('heading', { name: new RegExp(`^${title}`), level: 2 }).closest('section')!;

beforeEach(() => {
  jest.clearAllMocks();
  ask.mockReset();
  ask.mockResolvedValue(ready(report()));
  client = new QueryClient();
});
afterEach(() => client.clear());

describe('what to do next', () => {
  it('leads with the main point, then the changes in their order', async () => {
    show();
    expect(await screen.findByRole('heading', { name: 'Your titles name the tool and your thumbnails name nothing.' })).toBeInTheDocument();
    expect(screen.getByText(/aimed at working developers/)).toBeInTheDocument();
    expect(within(section('Fix first')).getAllByRole('heading', { level: 3 }).map((title) => title.textContent)).toEqual(['Put the promise on the image', 'Then the colors']);
    expect(section('Tests to run')).toHaveTextContent('How to measurePublish both and compare after a month.');
    expect(ask).toHaveBeenCalledTimes(1);
    expect(ask).toHaveBeenCalledWith('66', '30d');
  });

  it('says what it is based on and how old it is', async () => {
    show();
    expect(await screen.findByText('Based on 12 videos and 47 views')).toBeInTheDocument();
    expect(screen.getByText('Updated 2 hours ago')).toBeInTheDocument();
  });

  it('opens the statistics of a video it names', async () => {
    show();
    await screen.findByText('Weak points');
    fireEvent.click(within(section('Weak points')).getByRole('button', { name: 'A test video' }));
    fireEvent.click(within(section('Video by video')).getByRole('button', { name: /The title carries the whole promise/ }));
    expect(openVideo.mock.calls).toEqual([['1'], ['1']]);
  });

  it('compares habits with similar channels, never their figures', async () => {
    show();
    await screen.findByText('They lead with the outcome.');
    const similar = section('YouTube ?Similar channels');
    expect(similar).toHaveTextContent('Try nextTry naming the result first.');
    expect(similar).toHaveTextContent('You doYou lead with the tool name.');
    expect(similar).not.toHaveTextContent('15,000');
    fireEvent.click(within(similar).getByRole('button', { name: 'About similar channels' }));
    expect(await screen.findByText('Found by searching for “unit testing”.')).toBeInTheDocument();
    expect(screen.getByText('A reference, not a target.')).toBeInTheDocument();
  });

  it('says a guess is a guess, and what it comes from in words', async () => {
    show();
    await screen.findByText('The shared layout may aid recognition.');
    expect(section('Guesses to test')).toHaveTextContent('From views, part watched, new metric');
    expect(screen.queryByText('Based on few views')).not.toBeInTheDocument();
  });
});

describe('what is missing is said', () => {
  it('marks guesses that rest on few views', async () => {
    ask.mockResolvedValue(ready(report({ dataMode: 'thin' })));
    show();
    expect(await screen.findByText('Based on few views')).toBeInTheDocument();
  });

  it('explains missing guesses by too few views only when that is the reason', async () => {
    const none = { hypotheses: [], experiments: [] };
    ask.mockResolvedValue(ready(report({ ...none, dataMode: 'insufficient' })));
    const { unmount } = show();
    expect(await screen.findByText('Guesses about what works appear after a few dozen views.')).toBeInTheDocument();
    expect(screen.queryByText('Guesses to test')).not.toBeInTheDocument();
    unmount();
    client.clear();

    ask.mockResolvedValue(ready(report({ ...none, fallback: { reason: 'The model failed.' } })));
    show();
    expect(await screen.findByText(/Part of your insights couldn’t be written this time/)).toBeInTheDocument();
    expect(screen.queryByText(/after a few dozen views/)).not.toBeInTheDocument();
    expect(screen.getByText('Put the promise on the image')).toBeInTheDocument();
  });

  it('names a review or a comparison that could not be made', async () => {
    ask.mockResolvedValue(ready(report({ packaging: undefined, nicheReference: undefined, partial: ['packaging', 'nicheReference'] })));
    const { unmount } = show();
    expect(await screen.findByText(/Your titles and thumbnails couldn’t be read this time/)).toBeInTheDocument();
    expect(section('YouTube ?Similar channels')).toHaveTextContent('Couldn’t compare your channel with similar ones this time.');
    unmount();
    client.clear();

    ask.mockResolvedValue(ready(report({ packaging: { ...report().packaging!, nicheComparison: undefined }, nicheUnavailable: { reason: 'Only 2 comparable videos were found.' } })));
    show();
    expect(await screen.findByText('Only 2 comparable videos were found.')).toBeInTheDocument();
  });
});

describe('writing them', () => {
  it('says they are being written instead of showing an error or an empty page', async () => {
    ask.mockResolvedValue({ status: 'generating' });
    show();
    expect(await screen.findByText(/Writing your insights/)).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Update insights' })).not.toBeInTheDocument();
  });

  it('asks for new ones on a click only, and counts what is left', async () => {
    show();
    expect(await screen.findByText('3 updates left today')).toBeInTheDocument();
    ask.mockResolvedValueOnce(ready(report({ generatedAt: hoursAgo(0) }), 2));
    fireEvent.click(update());
    expect(await screen.findByText('2 updates left today')).toBeInTheDocument();
    expect(ask).toHaveBeenLastCalledWith('66', '30d', { refresh: true });
    expect(ask).toHaveBeenCalledTimes(2);
  });

  it('switches the button off when the day’s updates are spent', async () => {
    ask.mockResolvedValue(ready(report(), 0));
    show();
    expect(await screen.findByText('No updates left today')).toBeInTheDocument();
    expect(update()).toBeDisabled();
  });

  it('keeps the last ones on screen, and asks again until the new ones are there', async () => {
    jest.useFakeTimers();
    try {
      const old = report({ generatedAt: hoursAgo(3) });
      ask.mockResolvedValue(ready(old));
      show();
      await screen.findByText('Updated 3 hours ago');
      ask.mockResolvedValueOnce({ status: 'generating', previous: old });
      fireEvent.click(update());
      expect(await screen.findByText(/Writing your insights/)).toBeInTheDocument();
      expect(screen.getByText('Put the promise on the image')).toBeInTheDocument();
      expect(update()).toHaveAttribute('aria-busy', 'true');

      const asked = ask.mock.calls.length;
      await act(async () => { jest.advanceTimersByTime(5000); });
      expect(ask.mock.calls.length).toBeGreaterThan(asked);

      ask.mockResolvedValue(ready(report({ generatedAt: hoursAgo(0) }), 2));
      await act(async () => { jest.advanceTimersByTime(5000); });
      await waitFor(() => expect(screen.queryByText(/Writing your insights/)).not.toBeInTheDocument());
      expect(screen.getByText('2 updates left today')).toBeInTheDocument();
    } finally {
      jest.useRealTimers();
    }
  });
});

describe('failures', () => {
  it.each([
    ['the limit of the day, never in the words of the server', refused(429, { message: 'Regeneration limit reached (3 per day).' }), 'No updates left for today. Try again tomorrow.'],
    ['too many in an hour', refused(429, { error: { code: 'CHANNEL_INSIGHTS_RATE_LIMIT_EXCEEDED' } }), 'Too many updates in a short time. Try again in an hour.'],
    ['our words for anything else', refused(500, { message: 'ECONNRESET' }), 'Couldn’t update your insights. Your last ones are still here.'],
  ])('of an update: %s', async (_name, error, message) => {
    show();
    await screen.findByText('3 updates left today');
    ask.mockRejectedValueOnce(error);
    fireEvent.click(update());
    expect(await screen.findByRole('alert')).toHaveTextContent(message);
    expect(screen.getByText('Put the promise on the image')).toBeInTheDocument();
  });

  it('of the first request: said once, and tried again only on a click', async () => {
    ask.mockRejectedValue(refused(500));
    show();
    expect(await screen.findByRole('alert')).toHaveTextContent('Couldn’t load your insights.');
    expect(ask).toHaveBeenCalledTimes(1);
    ask.mockResolvedValue(ready(report()));
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('Put the promise on the image')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
