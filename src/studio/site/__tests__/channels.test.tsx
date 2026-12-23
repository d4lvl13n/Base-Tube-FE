import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { getChannelOverview, getChannels, getChannelVideos, getSubscribedChannels } from '../../../api/channel';
import { site } from '../../copy/site';
import ChannelPage from '../channels/ChannelPage';
import ChannelsPage from '../channels/ChannelsPage';
import SubscriptionsPage from '../subscriptions/SubscriptionsPage';

jest.mock('../../../api/channel', () => ({ getChannels: jest.fn(), getChannelVideos: jest.fn(), getChannelOverview: jest.fn(), getSubscribedChannels: jest.fn() }));
jest.mock('../../../api/pass', () => ({ passApi: {} }));
jest.mock('../../hub/entry', () => ({ ...jest.requireActual('../../hub/entry'), PASSES_OPEN: false }));
jest.mock('../../../hooks/useMyId', () => ({ useMyId: () => null }));
jest.mock('../SubscribeButton', () => ({ SubscribeButton: () => <button type="button">Subscribe</button> }));

const list = getChannels as jest.Mock;
const mine = getSubscribedChannels as jest.Mock;
const overview = getChannelOverview as jest.Mock;
const channel = (id: number, more = {}) => ({ id, name: `Channel ${id}`, handle: `c${id}`, description: '', channel_image_url: null, subscribers_count: 0, videos_count: 0, createdAt: '2020-01-01T00:00:00Z', ...more });
const video = (id: number) => ({ id, title: `Video ${id}`, thumbnail_url: '', duration: 60, views_count: 5, createdAt: '2020-01-01T00:00:00Z' });

beforeEach(() => {
  [list, mine, overview].forEach((mock) => mock.mockReset());
  window.scrollTo = jest.fn();
});

const Address = () => { const { pathname, search } = useLocation(); return <output>{pathname + search}</output>; };
const visit = (address: string) => render(
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })}>
    <MemoryRouter initialEntries={[address]}>
      <Routes>
        <Route path="/channel" element={<ChannelsPage />} />
        <Route path="/channel/:identifier" element={<ChannelPage />} />
        <Route path="/subscribed" element={<SubscriptionsPage />} />
      </Routes>
      <Address />
    </MemoryRouter>
  </QueryClientProvider>,
);
const choose = (name: string) => fireEvent.mouseDown(screen.getByRole('tab', { name }), { button: 0 });

describe('every channel', () => {
  const answer = (channels: unknown[]) => ({ channels, pagination: { currentPage: 1, totalPages: 1, totalItems: channels.length, itemsPerPage: 24, hasMore: false }, hasMore: false });

  it('starts with the most followed, and says nothing of a count that is zero', async () => {
    list.mockResolvedValue(answer([channel(1, { subscribers_count: 1200 }), channel(2)]));
    visit('/channel');
    expect(await screen.findByRole('link', { name: 'Channel 1' })).toHaveAttribute('href', '/channel/c1');
    expect(list).toHaveBeenCalledWith(expect.objectContaining({ sort: 'subscribers_count', page: 1 }));
    expect(screen.getByText(site.subscribers(1200))).toBeInTheDocument();
    expect(screen.queryByText(site.subscribers(0))).not.toBeInTheDocument();
  });

  it('puts the new ones first and keeps that in the address', async () => {
    list.mockImplementation(({ sort }) => Promise.resolve(answer([channel(sort === 'createdAt' ? 9 : 1)])));
    visit('/channel');
    await screen.findByRole('link', { name: 'Channel 1' });
    choose(site.channels.sorts.createdAt);
    expect(await screen.findByRole('link', { name: 'Channel 9' })).toBeInTheDocument();
    expect(screen.getByText('/channel?sort=createdAt')).toBeInTheDocument();
    expect(screen.getByText(/^Joined /)).toBeInTheDocument();
  });

  it('opens an old address ordered by last video on the usual order: the server never updates that date', async () => {
    list.mockResolvedValue(answer([channel(1)]));
    visit('/channel?sort=last_video_at');
    await screen.findByRole('link', { name: 'Channel 1' });
    expect(list).toHaveBeenCalledWith(expect.objectContaining({ sort: 'subscribers_count' }));
  });

  it('can be asked again after a failure', async () => {
    list.mockRejectedValueOnce(new Error('down')).mockResolvedValue(answer([channel(1)]));
    visit('/channel');
    await screen.findByText(site.channels.failed);
    fireEvent.click(screen.getByRole('button'));
    expect(await screen.findByRole('link', { name: 'Channel 1' })).toBeInTheDocument();
  });
});

describe('one channel', () => {
  const answer = (videos: unknown[], more = {}) => ({ channel: channel(1, more), videos, pagination: { page: 1, limit: 12, total: videos.length, hasMore: false } });

  it('shows its videos, without its own face and name again on each', async () => {
    overview.mockResolvedValue(answer([video(5), video(6)]));
    visit('/channel/c1');
    expect(await screen.findByRole('link', { name: 'Video 5' })).toHaveAttribute('href', '/video/5');
    expect(screen.getByRole('heading', { level: 1, name: 'Channel 1' })).toBeInTheDocument();
    expect(screen.getAllByText('Channel 1')).toHaveLength(1);
  });

  it('keeps the channel on screen while another order comes', async () => {
    let late: (value: unknown) => void = () => undefined;
    overview.mockResolvedValue(answer([video(5), video(6)]));
    (getChannelVideos as jest.Mock).mockReturnValue(new Promise((done) => { late = done; }));
    visit('/channel/c1');
    await screen.findByRole('link', { name: 'Video 5' });
    fireEvent.click(screen.getByRole('combobox', { name: site.channel.sort }));
    fireEvent.click(screen.getByRole('option', { name: site.channel.sorts.most_viewed }));
    expect(screen.getByText('/channel/c1?sort=most_viewed')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Channel 1' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Video 5' })).not.toBeInTheDocument();
    await waitFor(() => expect(getChannelVideos).toHaveBeenCalled());
    late({ data: [video(6)], pagination: { page: 1, limit: 24, total: 1, totalPages: 1 } });
    expect(await screen.findByRole('link', { name: 'Video 6' })).toBeInTheDocument();
  });

  it('has no way to the passes while they are closed, and says what the channel is about', async () => {
    overview.mockResolvedValue(answer([video(5)], { description: 'Old games, played again.' }));
    visit('/channel/c1');
    await screen.findByRole('link', { name: 'Video 5' });
    expect(screen.getAllByRole('tab').map((tab) => tab.textContent)).toEqual([site.channel.videos, site.channel.about]);
    choose(site.channel.about);
    expect(await screen.findByRole('tabpanel', { name: site.channel.about })).toHaveTextContent('Old games, played again.');
  });

  it('leads to the other channels when this one does not exist', async () => {
    overview.mockRejectedValue(Object.assign(new Error('missing'), { response: { status: 404 } }));
    visit('/channel/nobody');
    expect(await screen.findByRole('heading', { name: site.channel.missing })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: site.channel.toChannels })).toHaveAttribute('href', '/channel');
  });
});

describe('the subscriptions', () => {
  const answer = (data: unknown[]) => ({ data, pagination: { currentPage: 1, hasMore: false } });

  it('hangs the channels the person follows', async () => {
    mine.mockResolvedValue(answer([channel(3), channel(4)]));
    visit('/subscribed');
    expect((await screen.findAllByRole('heading', { level: 2 })).map((title) => title.textContent)).toEqual(['Channel 3', 'Channel 4']);
  });

  it('leads to the channels when there are none yet', async () => {
    mine.mockResolvedValue(answer([]));
    visit('/subscribed');
    expect(await screen.findByRole('link', { name: site.subscriptions.find })).toHaveAttribute('href', '/channel');
  });
});
