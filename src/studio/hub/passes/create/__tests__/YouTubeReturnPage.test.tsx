import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { youtubeAuthApi } from '../../../../../api/youtubeAuth';
import YouTubeReturnPage from '../YouTubeReturnPage';

let mockStatus = 'loading';
jest.mock('../../../../../hooks/useYouTubeAuth', () => ({ useYouTubeAuth: () => ({ status: mockStatus }) }));
jest.mock('../../../../../api/youtubeAuth', () => ({ youtubeAuthApi: { startOAuth: jest.fn(), getStatus: jest.fn() } }));
jest.mock('../../../../../hooks/useStudioAccount', () => ({ useStudioAccount: () => 'clerk:me' }));
jest.mock('../../../../../contexts/ChannelSelectionContext', () => {
  const channel = { id: 1, name: 'Main', handle: 'main.base' };
  return { useChannelSelection: () => ({ channels: [channel], selectedChannel: channel, isLoading: false }) };
});

const show = (search = '') => render(
  <QueryClientProvider client={new QueryClient()}><MemoryRouter initialEntries={[`/dashboard/creator${search}`]}>
    <Routes>
      <Route path="/dashboard/creator" element={<YouTubeReturnPage />} />
      <Route path="/creator-hub/create-content-pass" element={<p>Create pass page</p>} />
    </Routes>
  </MemoryRouter></QueryClientProvider>,
);

beforeEach(() => { mockStatus = 'loading'; (youtubeAuthApi.startOAuth as jest.Mock).mockReset(); (youtubeAuthApi.getStatus as jest.Mock).mockResolvedValue({ linked: false, verified: false, handle: 'main.base' }); });

it('says what it waits for until the channel’s state is known', () => {
  show('?ytLinked=1');
  expect(screen.getByRole('status')).toHaveTextContent('Finishing the connection to YouTube');
});

it.each(['linked', 'unlinked'])('goes on to the pass once the channel is %s', (status) => {
  mockStatus = status;
  show('?ytLinked=1');
  expect(screen.getByText('Create pass page')).toBeInTheDocument();
});

it('says why YouTube was not connected, and what trying again replaces', async () => {
  mockStatus = 'unlinked';
  show('?ytError=channel_owned');
  expect(screen.getByRole('heading', { name: 'YouTube wasn’t connected' })).toBeInTheDocument();
  expect(screen.getByRole('alert')).toHaveTextContent('is connected to another Base.Tube account');
  expect(await screen.findByText('Connect YouTube to “Main”?')).toBeInTheDocument();
});

it('leads to the pass or to the channels: an expired connection comes back here from both', () => {
  show('?ytError=state');
  expect(screen.getByRole('alert')).toHaveTextContent('The connection link expired.');
  expect(screen.getByRole('link', { name: 'Go to Create pass' })).toHaveAttribute('href', '/creator-hub/create-content-pass');
  expect(screen.getByRole('link', { name: 'Go to Channels' })).toHaveAttribute('href', '/creator-hub/channels');
});

it('has words for a reason it does not know', () => {
  show('?ytError=somethingNew');
  expect(screen.getByRole('alert')).toHaveTextContent('YouTube couldn’t complete the connection.');
});

it('connects again, and says so when YouTube cannot be opened', async () => {
  (youtubeAuthApi.startOAuth as jest.Mock).mockRejectedValueOnce(new Error('down')).mockResolvedValueOnce('https://accounts.example/consent');
  show('?ytError=state');
  fireEvent.click(screen.getByRole('button', { name: 'Connect YouTube again' }));
  expect(await screen.findByText(/YouTube didn’t open/)).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Connect YouTube again' }));
  await waitFor(() => expect(window.location.href).toBe('https://accounts.example/consent'));
});
