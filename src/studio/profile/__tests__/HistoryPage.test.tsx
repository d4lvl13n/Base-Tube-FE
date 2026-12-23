import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { getWatchHistory } from '../../../api/profile';
import type { WatchHistoryEntry } from '../../../types/history';
import HistoryPage, { lastViews } from '../HistoryPage';

jest.mock('../../../api/profile', () => ({ getWatchHistory: jest.fn() }));
const load = getWatchHistory as jest.Mock;
const view = (id: number, video: number | null, title = `Video ${video}`): WatchHistoryEntry => ({
  id, video_id: video ?? 0, durationWatched: 1, completed: false, createdAt: new Date().toISOString(),
  video: video === null ? null : { id: video, title, duration: 60, channel: { id: 1, name: 'Base Tube' } },
});
const show = (path = '/profile/history') => render(
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><MemoryRouter initialEntries={[path]}><HistoryPage /></MemoryRouter></QueryClientProvider>,
);
const rows = () => screen.getAllByRole('link').map((link) => link.getAttribute('href'));

it('keeps each video once, at its last view, and leaves deleted ones out', () => {
  expect(lastViews([view(4, 7), view(3, null), view(2, 8), view(1, 7)]).map(({ id }) => id)).toEqual([4, 2]);
});

it('shows a screenful, then more', async () => {
  load.mockResolvedValue(Array.from({ length: 25 }, (_, at) => view(at + 1, at + 1)));
  show();
  expect(await screen.findByText('Video 1')).toBeInTheDocument();
  expect(rows()).toHaveLength(20);
  fireEvent.click(screen.getByRole('button', { name: 'Show more' }));
  expect(rows()).toHaveLength(25);
});

it('finds a video by the search in the address', async () => {
  load.mockResolvedValue([view(1, 1, 'Pixel art'), view(2, 2, 'Token news')]);
  show('/profile/history?q=pixel');
  expect(await screen.findByText('Pixel art')).toBeInTheDocument();
  expect(rows()).toEqual(['/video/1']);
});

it('does not take a failure for an empty history', async () => {
  load.mockRejectedValue(new Error('down'));
  show();
  expect(await screen.findByText('Couldn’t load your watch history.')).toBeInTheDocument();
  expect(screen.queryByText('No videos watched yet')).not.toBeInTheDocument();
});
