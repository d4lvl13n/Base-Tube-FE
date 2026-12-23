import React from 'react';
import { act, configure, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Link, MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ChannelSelectionProvider, useChannelSelection } from '../../../../contexts/ChannelSelectionContext';
import { ChannelApiError, checkHandleAvailability, createChannel, getHandleSuggestions, getMyChannels } from '../../../../api/channel';
import { youtubeAuthApi } from '../../../../api/youtubeAuth';
import CreateChannelPage from '../CreateChannelPage';

jest.mock('../../../../hooks/useStudioAccount', () => ({ useStudioAccountState: () => ({ account: 'clerk:1', resolved: true }) }));
jest.mock('../../../../api/youtubeAuth', () => ({ youtubeAuthApi: { startOAuth: jest.fn() } }));
jest.mock('../../../../api/channel', () => ({
  ...jest.requireActual('../../../../api/channel'),
  ...Object.fromEntries(['getMyChannels', 'createChannel', 'checkHandleAvailability', 'getHandleSuggestions'].map((name) => [name, jest.fn()])),
}));
const mocks = { getMyChannels, createChannel, checkHandleAvailability, getHandleSuggestions } as unknown as Record<string, jest.Mock>;
const startOAuth = youtubeAuthApi.startOAuth as jest.Mock;

const OLD = { id: 1, name: 'Nina Bold', handle: 'nina.base' };
const MADE = { id: 7, name: 'Nina cooks', handle: 'nina_cooks.base' };

// A handle is checked half a second after the last letter.
configure({ asyncUtilTimeout: 4000 });

let client: QueryClient;
function Frame({ children }: { children: React.ReactNode }) {
  const { pathname, search } = useLocation();
  return (
    <>
      <output data-testid="address">{pathname + search}</output>
      <output data-testid="chosen">{useChannelSelection().selectedChannel?.name}</output>
      <Link to="/create-channel">menu</Link>
      {children}
    </>
  );
}
const show = (address = '/create-channel') => render(
  <QueryClientProvider client={client}>
    <MemoryRouter initialEntries={[address]}>
      <ChannelSelectionProvider>
        <Frame>
          <Routes>
            <Route path="/create-channel" element={<CreateChannelPage />} />
            <Route path="*" element={<p>another page</p>} />
          </Routes>
        </Frame>
      </ChannelSelectionProvider>
    </MemoryRouter>
  </QueryClientProvider>,
);
const type = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const create = () => fireEvent.click(screen.getByRole('button', { name: 'Create channel' }));
const sent = () => Object.fromEntries((mocks.createChannel.mock.calls[0][0] as unknown as { entries: () => Iterable<[string, unknown]> }).entries());

beforeEach(() => {
  localStorage.clear();
  mocks.getMyChannels.mockResolvedValue([]);
  mocks.createChannel.mockImplementation(async () => { mocks.getMyChannels.mockResolvedValue([MADE, OLD]); return { success: true, data: MADE }; });
  mocks.checkHandleAvailability.mockImplementation(async (handle: string) => ({ isAvailable: true, formattedHandle: `${handle}.base`, validation: { isValid: true, errors: [] } }));
  client = new QueryClient();
  client.getQueryCache().subscribe(({ query }) => { query.options.retry = false; });
  jest.spyOn(console, 'error').mockImplementation(() => undefined);
});
afterEach(() => client.clear());

it('needs a name and a handle only, and the hub is then about the new channel', async () => {
  mocks.getMyChannels.mockResolvedValue([OLD]);
  show();
  await screen.findByLabelText('Name');
  type('Name', 'Nina Cooks!');
  expect(screen.getByLabelText('Handle')).toHaveValue('nina_cooks');
  expect(await screen.findByText('This handle is available')).toBeInTheDocument();
  create();
  expect(await screen.findByRole('heading', { level: 1, name: '“Nina cooks” is ready' })).toBeInTheDocument();
  expect(sent()).toEqual({ name: 'Nina Cooks!', handle: 'nina_cooks' });
  expect(screen.getByRole('link', { name: 'Add videos' })).toHaveAttribute('href', '/creator-hub/uploads');
  expect(screen.getByRole('link', { name: 'View channel' })).toHaveAttribute('href', '/channel/nina_cooks.base');
  await waitFor(() => expect(screen.getByTestId('chosen')).toHaveTextContent('Nina cooks'));

  // The menu starts another one, with its own request.
  fireEvent.click(screen.getByRole('link', { name: 'menu' }));
  expect(await screen.findByLabelText('Name')).toHaveValue('');
});

it('stops following the name once the handle is written by hand', async () => {
  show();
  await screen.findByLabelText('Name');
  type('Name', 'Nina');
  type('Handle', 'chef');
  type('Name', 'Nina Cooks');
  expect(screen.getByLabelText('Handle')).toHaveValue('chef');
});

it('says what is missing, and opens the closed part when the error is inside', async () => {
  show();
  const facebook = await screen.findByLabelText('Facebook');
  const more = facebook.closest('details')!;
  expect(more).not.toHaveAttribute('open');
  fireEvent.change(facebook, { target: { value: 'nope' } });
  create();
  expect(await screen.findByText('Use at least 3 characters.')).toBeInTheDocument();
  expect(screen.getByLabelText('Name')).toHaveFocus();
  expect(more).toHaveAttribute('open');
  type('Facebook', 'facebook.com/nina');
  expect(more).toHaveAttribute('open');
  expect(mocks.createChannel).not.toHaveBeenCalled();
});

it('suggests handles on demand, and says when it cannot', async () => {
  mocks.getHandleSuggestions.mockRejectedValueOnce(new Error('offline')).mockResolvedValue({ success: true, suggestions: ['ninalab'] });
  show();
  await screen.findByLabelText('Name');
  expect(screen.queryByRole('button', { name: 'Suggest handles' })).not.toBeInTheDocument();
  type('Name', 'Nina');
  fireEvent.click(screen.getByRole('button', { name: 'Suggest handles' }));
  expect(await screen.findByText('Couldn’t suggest handles.')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
  fireEvent.click(await screen.findByRole('button', { name: 'ninalab' }));
  expect(screen.getByLabelText('Handle')).toHaveValue('ninalab');
});

it('explains the daily limit, and keeps what was typed', async () => {
  mocks.createChannel.mockRejectedValue(new ChannelApiError({ code: 'CHANNEL_LIMIT_EXCEEDED', message: 'x', field: 'submit' }));
  show();
  await screen.findByLabelText('Name');
  type('Name', 'Nina Cooks');
  create();
  expect(await screen.findByRole('alert')).toHaveTextContent('You’ve reached today’s limit for new channels.');
  expect(screen.getByLabelText('Name')).toHaveValue('Nina Cooks');
});

it('sends the same request again after a failure, so a channel is never made twice', async () => {
  mocks.createChannel.mockRejectedValueOnce(new Error('timeout'));
  show();
  await screen.findByLabelText('Name');
  type('Name', 'Nina Cooks');
  create();
  expect(await screen.findByRole('alert')).toHaveTextContent('The channel wasn’t created.');
  create();
  await screen.findByRole('heading', { name: '“Nina cooks” is ready' });
  const [[, first], [, second]] = mocks.createChannel.mock.calls;
  expect(first.idempotencyKey).toBeTruthy();
  expect(second.idempotencyKey).toBe(first.idempotencyKey);
});

describe('starting from YouTube', () => {
  const button = () => screen.queryByRole('button', { name: 'Connect YouTube' });

  it('opens Google, and says so when it cannot', async () => {
    startOAuth.mockRejectedValueOnce(new Error('offline')).mockResolvedValue('https://accounts.example/consent');
    show();
    await screen.findByLabelText('Name');
    fireEvent.click(button()!);
    expect(await screen.findByRole('alert')).toHaveTextContent('YouTube didn’t open.');
    await act(async () => { fireEvent.click(button()!); });
    expect(startOAuth).toHaveBeenLastCalledWith('create');
    expect(window.location.href).toBe('https://accounts.example/consent');
  });
  it('is not offered to an account with a channel: it would replace that one', async () => {
    mocks.getMyChannels.mockResolvedValue([OLD]);
    show();
    await screen.findByLabelText('Name');
    expect(button()).not.toBeInTheDocument();
  });
  it('nor when it is not known whether there is one', async () => {
    mocks.getMyChannels.mockRejectedValue(new Error('boom'));
    show();
    await screen.findByLabelText('Name');
    expect(button()).not.toBeInTheDocument();
  });
  it('shows the channel YouTube made on the way back', async () => {
    mocks.getMyChannels.mockResolvedValue([OLD, { ...MADE, youtube_verified: true }]);
    show('/create-channel?ytLinked=1');
    expect(await screen.findByRole('heading', { level: 1, name: '“Nina cooks” is ready' })).toBeInTheDocument();
    await waitFor(() => expect(screen.getByTestId('chosen')).toHaveTextContent('Nina cooks'));
  });
  it('does not offer to make a second one when the connected channel could not be read', async () => {
    mocks.getMyChannels.mockRejectedValue(new Error('boom'));
    show('/create-channel?ytLinked=1');
    expect(await screen.findByRole('alert')).toHaveTextContent('Your channel is connected to YouTube, but it couldn’t be loaded.');
    expect(screen.queryByLabelText('Name')).not.toBeInTheDocument();
  });
  it.each([['noChannel', /no YouTube channel/], ['cleanupPending', /still being deleted/], ['somethingNew', /couldn’t complete the connection/]])('explains why it was refused (%s)', async (code, reason) => {
    show(`/create-channel?ytError=${code}`);
    expect(await screen.findByRole('alert')).toHaveTextContent(reason);
    expect(screen.getByLabelText('Name')).toBeInTheDocument();
  });
  it('goes back to the settings the trip started from, with the answer', async () => {
    sessionStorage.setItem('bt.channels.youtubeFrom', '1');
    show('/create-channel?ytError=noChannel');
    expect(await screen.findByText('another page')).toBeInTheDocument();
    expect(screen.getByTestId('address')).toHaveTextContent('/creator-hub/channels/1?ytError=noChannel');
    expect(sessionStorage.getItem('bt.channels.youtubeFrom')).toBeNull();
  });
});
