import React from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { getPopularChannels } from '../../../api/channel';
import { getFeaturedVideos, getRecommendedVideos, getTrendingVideos, getVideoById } from '../../../api/video';
import { site } from '../../copy/site';
import HomePage from '../home/HomePage';

jest.mock('../../../api/video', () => ({ getFeaturedVideos: jest.fn(), getRecommendedVideos: jest.fn(), getTrendingVideos: jest.fn(), getVideoById: jest.fn() }));
jest.mock('../../../api/channel', () => ({ getPopularChannels: jest.fn() }));
jest.mock('../../hub/entry', () => ({ PASSES_OPEN: false }));

const video = (id: number, thumbnail_url = '') => ({ id, title: `Video ${id}`, thumbnail_url, duration: 60, views_count: 3, channel: { id: 1, name: 'A channel', handle: 'a' } });
const answer = (mock: unknown, value: unknown) => (mock as jest.Mock).mockResolvedValue(value);
const page = () => render(
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })}><MemoryRouter><HomePage /></MemoryRouter></QueryClientProvider>,
);

beforeEach(() => {
  answer(getFeaturedVideos, [video(1), video(2, 'https://images.test/2.webp')]);
  answer(getTrendingVideos, { data: [1, 2, 3, 4, 5, 6, 7, 8].map((id) => video(id)) });
  answer(getRecommendedVideos, { videos: [3, 8, 9].map((id) => video(id)) });
  answer(getPopularChannels, [{ id: 1, name: 'A channel', handle: 'a', subscribers_count: 2 }]);
});

it('opens on a featured video that has a picture, and shows another on demand', async () => {
  page();
  const others = await screen.findByRole('group', { name: site.home.featured });
  expect(screen.getByRole('link', { name: site.home.watch })).toHaveAttribute('href', '/video/2');
  fireEvent.click(within(others).getByRole('button', { name: site.home.show('Video 1') }));
  expect(screen.getByRole('link', { name: site.home.watch })).toHaveAttribute('href', '/video/1');
});

it('shows each video once', async () => {
  page();
  const trending = await screen.findByRole('region', { name: site.home.trending });
  await within(trending).findByRole('link', { name: 'Video 3' });
  const recommended = screen.getByRole('region', { name: site.home.recommended });
  await within(recommended).findByRole('link', { name: 'Video 9' });
  const titles = (part: HTMLElement) => within(part).getAllByRole('heading', { level: 3 }).map((title) => title.textContent);
  expect(titles(trending)).toEqual(['Video 3', 'Video 4', 'Video 5', 'Video 6', 'Video 7']);
  expect(titles(recommended)).toEqual(['Video 8', 'Video 9']);
});

it('keeps the rest of the page when the featured videos do not come', async () => {
  (getFeaturedVideos as jest.Mock).mockRejectedValue(new Error('down'));
  page();
  expect(await screen.findByText(site.home.featuredFailed)).toBeInTheDocument();
  expect(await screen.findByRole('link', { name: 'Video 3' })).toBeInTheDocument();
});

it('asks for no video file before the picture was looked at', async () => {
  page();
  await screen.findByRole('link', { name: site.home.watch });
  expect(getVideoById).not.toHaveBeenCalled();
});
