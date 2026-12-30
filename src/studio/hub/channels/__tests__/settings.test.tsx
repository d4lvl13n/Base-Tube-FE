import React from 'react';
import { act, configure, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { Link, MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ChannelSelectionProvider, useChannelSelection } from '../../../../contexts/ChannelSelectionContext';
import { ChannelApiError, checkHandleAvailability, deleteChannel, getChannelByHandle, getChannelById, getChannelDescription, getHandleSuggestions, getMyChannels, updateChannel } from '../../../../api/channel';
import { youtubeAuthApi } from '../../../../api/youtubeAuth';
import { toast, Toaster } from '../../../ui';
import ChannelSettingsPage from '../ChannelSettingsPage';
import ChannelsPage from '../ChannelsPage';
import { keep } from '../keptEdits';

jest.mock('../../../../hooks/useStudioAccount', () => ({ useStudioAccountState: () => ({ account: 'clerk:1', resolved: true }), useStudioAccount: () => 'clerk:1' }));
jest.mock('../../../../api/youtubeAuth', () => ({ youtubeAuthApi: { getStatus: jest.fn(), startOAuth: jest.fn(), unlink: jest.fn() } }));
jest.mock('../../../../api/channel', () => ({
  ...jest.requireActual('../../../../api/channel'),
  ...Object.fromEntries(['getMyChannels', 'getChannelById', 'getChannelByHandle', 'updateChannel', 'deleteChannel', 'checkHandleAvailability', 'getHandleSuggestions', 'getChannelDescription'].map((name) => [name, jest.fn()])),
}));
const mocks = { getMyChannels, getChannelById, getChannelByHandle, updateChannel, deleteChannel, checkHandleAvailability, getHandleSuggestions, getChannelDescription } as unknown as Record<string, jest.Mock>;
const youtube = youtubeAuthApi as unknown as Record<'getStatus' | 'startOAuth' | 'unlink', jest.Mock>;

const NINA = { id: 1, name: 'Nina Bold', handle: 'nina.base', description: '<p>Hello</p>', facebook_link: 'https://facebook.com/nina', channel_image_url: 'https://img/nina.webp', subscribers_count: 1204, videos_count: 32, isOwner: true };
const COOK = { ...NINA, id: 2, name: 'Nina cooks', handle: 'cooks.base', subscribers_count: 8, videos_count: 0 };
const refused = (code: string, field: 'handle' | 'submit') => new ChannelApiError({ code, message: 'x', field });

// A handle is checked half a second after the last letter.
configure({ asyncUtilTimeout: 4000 });

let client: QueryClient;
/** The rest of the hub: the menu's switcher, a menu link, and the address. */
function Frame({ children }: { children: React.ReactNode }) {
  const { selectedChannel, setSelectedChannelId } = useChannelSelection();
  const { pathname, search } = useLocation();
  return (
    <>
      <output data-testid="address">{pathname + search}</output>
      <output data-testid="chosen">{selectedChannel?.name}</output>
      <button onClick={() => setSelectedChannelId('1')}>switch to Nina Bold</button>
      <Link to="/elsewhere">menu</Link>
      {children}
      <Toaster />
    </>
  );
}
function show(address: string) {
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[address]}>
        <ChannelSelectionProvider>
          <Frame>
            <Routes>
              <Route path="/creator-hub/channels" element={<ChannelsPage />} />
              <Route path="/creator-hub/channels/:channelId" element={<ChannelSettingsPage />} />
              <Route path="*" element={<p>another page</p>} />
            </Routes>
          </Frame>
        </ChannelSelectionProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}
const address = () => screen.getByTestId('address').textContent;
const save = () => screen.getByRole('button', { name: 'Save channel' });
const type = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const sent = () => Object.fromEntries((mocks.updateChannel.mock.calls[0][1] as unknown as { entries: () => Iterable<[string, unknown]> }).entries());

beforeEach(() => {
  localStorage.clear();
  mocks.getMyChannels.mockResolvedValue([NINA]);
  mocks.updateChannel.mockImplementation(async (id: string, form: FormData) => {
    const changes = Object.fromEntries((form as unknown as { entries: () => Iterable<[string, unknown]> }).entries());
    const saved = { ...NINA, ...changes };
    mocks.getMyChannels.mockResolvedValue([saved]);
    return { success: true, data: saved };
  });
  mocks.checkHandleAvailability.mockImplementation(async (handle: string) => ({ isAvailable: true, formattedHandle: `${handle}.base`, validation: { isValid: true, errors: [] } }));
  youtube.getStatus.mockResolvedValue({ verified: false, linked: false, channel_title: null, handle: 'nina.base' });
  URL.createObjectURL = jest.fn(() => 'blob:banner');
  URL.revokeObjectURL = jest.fn();
  client = new QueryClient();
  // Failures are shown at once: the requests' own retries would take seconds.
  client.getQueryCache().subscribe(({ query }) => { query.options.retry = false; });
  jest.spyOn(console, 'error').mockImplementation(() => undefined);
});
// The news and the kept changes outlive a page: the next test starts without them.
afterEach(() => { client.clear(); keep(1, null); keep(2, null); toast.dismiss(); });

describe('the list', () => {
  it('opens the settings from the whole row, with the figures of each channel', async () => {
    mocks.getMyChannels.mockResolvedValue([NINA, COOK]);
    show('/creator-hub/channels');
    const row = (await screen.findByRole('link', { name: /Nina Bold/ })).closest('tr')!;
    expect(row).toHaveTextContent('@nina.base');
    expect(row).toHaveTextContent('1,204');
    expect(within(row).getByRole('link')).toHaveAttribute('href', '/creator-hub/channels/1');
    expect(screen.getByRole('link', { name: 'Create channel' })).toHaveAttribute('href', '/create-channel');
  });
  it('is the settings themselves when there is one channel', async () => {
    show('/creator-hub/channels');
    expect(await screen.findByRole('heading', { level: 1, name: 'Nina Bold' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'View channel' })).toHaveAttribute('href', '/channel/nina.base');
    expect(screen.queryByRole('link', { name: 'All channels' })).not.toBeInTheDocument();
  });
  it('offers to create the first channel', async () => {
    mocks.getMyChannels.mockResolvedValue([]);
    show('/creator-hub/channels');
    expect(await screen.findByText('No channel yet')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Create channel' })).toHaveAttribute('href', '/create-channel');
  });
  it('never takes a failed request for an account without a channel', async () => {
    mocks.getMyChannels.mockRejectedValue(new Error('boom'));
    show('/creator-hub/channels');
    expect(await screen.findByRole('alert')).toHaveTextContent('Couldn’t load your channels.');
    expect(screen.queryByText('No channel yet')).not.toBeInTheDocument();
    mocks.getMyChannels.mockResolvedValue([NINA]);
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByRole('heading', { name: 'Nina Bold' })).toBeInTheDocument();
  });
});

describe('which channel', () => {
  beforeEach(() => mocks.getMyChannels.mockResolvedValue([COOK, NINA]));

  it('is found by its handle, and chosen in the hub', async () => {
    show('/creator-hub/channels/nina.base?ytLinked=1');
    expect(await screen.findByRole('heading', { level: 1, name: 'Nina Bold' })).toBeInTheDocument();
    expect(address()).toBe('/creator-hub/channels/1?ytLinked=1');
    await waitFor(() => expect(screen.getByTestId('chosen')).toHaveTextContent('Nina Bold'));
  });
  it('follows the switcher of the menu', async () => {
    show('/creator-hub/channels/2');
    await waitFor(() => expect(screen.getByTestId('chosen')).toHaveTextContent('Nina cooks'));
    fireEvent.click(screen.getByRole('button', { name: 'switch to Nina Bold' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Nina Bold' })).toBeInTheDocument();
    expect(address()).toBe('/creator-hub/channels/1');
  });
  it('is read on its own when the list does not hold it', async () => {
    mocks.getChannelById.mockResolvedValue({ success: true, channel: { ...NINA, id: 44, name: 'Eleventh' } });
    show('/creator-hub/channels/44');
    expect(await screen.findByRole('heading', { level: 1, name: 'Eleventh' })).toBeInTheDocument();
  });
  it('is never somebody else’s', async () => {
    mocks.getChannelById.mockResolvedValue({ success: true, channel: { ...NINA, id: 99, isOwner: false } });
    show('/creator-hub/channels/99');
    expect(await screen.findByText('This channel isn’t in your account')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Save channel' })).not.toBeInTheDocument();
  });
  it('tells a channel that does not exist from one that could not be read', async () => {
    mocks.getChannelByHandle.mockRejectedValue({ response: { status: 404 } });
    const gone = show('/creator-hub/channels/nobody');
    expect(await screen.findByText('This channel isn’t in your account')).toBeInTheDocument();
    gone.unmount();
    client.removeQueries({ queryKey: ['channel'] });
    mocks.getChannelByHandle.mockRejectedValue({ response: { status: 500 } });
    show('/creator-hub/channels/nobody');
    expect(await screen.findByRole('alert')).toHaveTextContent('Couldn’t load this channel.');
  });
});

describe('editing', () => {
  it('sends only what changed, and shows it as saved', async () => {
    show('/creator-hub/channels/1');
    await screen.findByLabelText('Name');
    expect(save()).toBeDisabled();
    type('Name', 'Nina Bolder');
    type('Instagram', 'instagram.com/nina');
    fireEvent.click(save());
    expect(await screen.findByRole('heading', { level: 1, name: 'Nina Bolder' })).toBeInTheDocument();
    expect(mocks.updateChannel).toHaveBeenCalledWith('1', expect.any(FormData));
    expect(sent()).toEqual({ name: 'Nina Bolder', instagram_link: 'https://instagram.com/nina' });
    await waitFor(() => expect(save()).toBeDisabled());
    await waitFor(() => expect(screen.getByLabelText('Instagram')).toHaveValue('https://instagram.com/nina'));
  });
  it('clears a link', async () => {
    show('/creator-hub/channels/1');
    await screen.findByLabelText('Facebook');
    type('Facebook', '');
    fireEvent.click(save());
    await waitFor(() => expect(mocks.updateChannel).toHaveBeenCalled());
    expect(sent()).toEqual({ facebook_link: '' });
  });
  it('replaces the banner, and refuses a file the server would refuse', async () => {
    show('/creator-hub/channels/1');
    const banner = await screen.findByLabelText('Banner');
    fireEvent.change(banner, { target: { files: [new File(['x'], 'a.gif', { type: 'image/gif' })] } });
    expect(await screen.findByRole('alert')).toHaveTextContent('Use a JPEG, PNG or WebP image.');
    expect(save()).toBeDisabled();
    const image = new File(['x'], 'a.png', { type: 'image/png' });
    fireEvent.change(banner, { target: { files: [image] } });
    fireEvent.click(save());
    await waitFor(() => expect(mocks.updateChannel).toHaveBeenCalled());
    expect(sent()).toEqual({ channel_image: image });
  });
  it('stops at the first field to correct', async () => {
    show('/creator-hub/channels/1');
    await screen.findByLabelText('Name');
    type('Name', 'Ni');
    type('X', 'not a link');
    fireEvent.click(save());
    expect(await screen.findByText('Use at least 3 characters.')).toBeInTheDocument();
    expect(screen.getByLabelText('Name')).toHaveFocus();
    expect(screen.getByLabelText('X')).toHaveAccessibleDescription(/Enter a full link/);
    expect(mocks.updateChannel).not.toHaveBeenCalled();
  });
  it('checks a new handle, and says what changing it breaks', async () => {
    show('/creator-hub/channels/1');
    await screen.findByLabelText('Handle');
    expect(mocks.checkHandleAvailability).not.toHaveBeenCalled();
    type('Handle', 'Nina Bold');
    expect(screen.getByLabelText('Handle')).toHaveValue('nina_bold');
    expect(screen.getByText('Links to @nina.base stop working when you save.')).toBeInTheDocument();
    expect(await screen.findByText('This handle is available')).toBeInTheDocument();
    fireEvent.click(save());
    await waitFor(() => expect(mocks.updateChannel).toHaveBeenCalled());
    expect(sent()).toEqual({ handle: 'nina_bold' });
  });
  it('offers free handles when the one typed is taken', async () => {
    mocks.checkHandleAvailability.mockImplementation(async (handle: string) => ({ isAvailable: handle !== 'cook', formattedHandle: `${handle}.base`, validation: { isValid: true, errors: [] } }));
    mocks.getHandleSuggestions.mockResolvedValue({ success: true, suggestions: ['cook_nina.base', 'cook_nina'] });
    show('/creator-hub/channels/1');
    await screen.findByLabelText('Handle');
    type('Handle', 'cook');
    fireEvent.click(await screen.findByRole('button', { name: 'cook_nina' }));
    expect(screen.getByLabelText('Handle')).toHaveValue('cook_nina');
    expect(await screen.findByText('This handle is available')).toBeInTheDocument();
  });
  it('lets the server decide when the handle could not be checked, and shows its answer on the field', async () => {
    mocks.checkHandleAvailability.mockRejectedValue(new Error('offline'));
    mocks.updateChannel.mockRejectedValue(refused('HANDLE_UNAVAILABLE', 'handle'));
    show('/creator-hub/channels/1');
    await screen.findByLabelText('Handle');
    type('Handle', 'cook');
    expect(await screen.findByText(/Couldn’t check if this handle is available/)).toBeInTheDocument();
    fireEvent.click(save());
    await waitFor(() => expect(screen.getByLabelText('Handle')).toHaveAccessibleDescription('This handle is taken or reserved.'));
    await waitFor(() => expect(screen.getByLabelText('Handle')).toHaveFocus());
  });
  it('keeps what was typed when saving fails', async () => {
    mocks.updateChannel.mockRejectedValue(refused('', 'submit'));
    show('/creator-hub/channels/1');
    await screen.findByLabelText('Name');
    type('Name', 'Nina Bolder');
    fireEvent.click(save());
    expect(await screen.findByRole('alert')).toHaveTextContent('The channel wasn’t saved.');
    expect(screen.getByLabelText('Name')).toHaveValue('Nina Bolder');
    expect(save()).toBeEnabled();
  });
  it('puts the description AI wrote in the field, and saves it only on a click', async () => {
    mocks.getChannelDescription.mockResolvedValue({ success: true, description: 'New text', originalName: 'x' });
    show('/creator-hub/channels/1');
    await screen.findByRole('textbox', { name: 'Description' });
    fireEvent.click(screen.getByRole('button', { name: 'Write with AI' }));
    fireEvent.click(screen.getByRole('button', { name: 'Write description' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Replace my description' }));
    expect(await screen.findByRole('textbox', { name: 'Description' })).toHaveTextContent('New text');
    expect(screen.getByRole('button', { name: 'Write with AI' })).toHaveFocus();
    expect(mocks.updateChannel).not.toHaveBeenCalled();
    fireEvent.click(save());
    await waitFor(() => expect(mocks.updateChannel).toHaveBeenCalled());
    expect(sent()).toEqual({ description: '<p>New text</p>' });
  });
});

describe('changes that are not saved', () => {
  const closing = () => { const event = new Event('beforeunload', { cancelable: true }); window.dispatchEvent(event); return event.defaultPrevented; };

  it('wait for the creator, who is told on the way out and asked before closing the tab', async () => {
    show('/creator-hub/channels/1');
    await screen.findByLabelText('Name');
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Go back' })).not.toBeInTheDocument());
    expect(closing()).toBe(false);
    type('Name', 'Nina Bolder');
    expect(closing()).toBe(true);
    fireEvent.click(screen.getByRole('link', { name: 'menu' }));
    expect(await screen.findByText('Your changes to “Nina Bold” aren’t saved')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Go back' }));
    expect(await screen.findByLabelText('Name')).toHaveValue('Nina Bolder');
    fireEvent.click(screen.getByRole('button', { name: 'Discard changes' }));
    expect(screen.getByLabelText('Name')).toHaveValue('Nina Bold');
    expect(closing()).toBe(false);
  });
});

describe('YouTube', () => {
  it('says what connecting replaces before leaving, and comes back to this channel', async () => {
    youtube.startOAuth.mockResolvedValue('https://accounts.example/consent');
    show('/creator-hub/channels/1');
    fireEvent.click(await screen.findByRole('button', { name: 'Connect YouTube' }));
    const dialog = await screen.findByRole('dialog');
    expect(dialog).toHaveTextContent('The name, description and banner of this channel are replaced');
    await act(async () => { fireEvent.click(within(dialog).getByRole('button', { name: 'Connect YouTube' })); });
    expect(youtube.startOAuth).toHaveBeenCalledWith('create');
    expect(window.location.href).toBe('https://accounts.example/consent');
    expect(sessionStorage.getItem('bt.channels.youtubeFrom')).toBe('1');
  });
  it('says so when YouTube does not open', async () => {
    youtube.startOAuth.mockRejectedValue(new Error('offline'));
    show('/creator-hub/channels/1');
    fireEvent.click(await screen.findByRole('button', { name: 'Connect YouTube' }));
    fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Connect YouTube' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('YouTube didn’t open.');
  });
  it('disconnects after a question, and says when the data is still being deleted', async () => {
    youtube.getStatus.mockResolvedValue({ verified: true, linked: true, channel_title: 'Nina on YouTube', handle: 'nina.base' });
    youtube.unlink.mockResolvedValue({ success: true, cleanupStatus: 'pending' });
    show('/creator-hub/channels/1');
    expect(await screen.findByText('Nina on YouTube')).toBeInTheDocument();
    youtube.getStatus.mockResolvedValue({ verified: false, linked: false, channel_title: null, handle: 'nina.base' });
    fireEvent.click(screen.getByRole('button', { name: 'Disconnect' }));
    fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Disconnect' }));
    expect(await screen.findByText('YouTube disconnected. The private figures are still being deleted.')).toBeInTheDocument();
    expect(await screen.findByText('Not connected')).toBeInTheDocument();
  });
  it('never shows a failed check as "not connected"', async () => {
    // What the request answers when it fails.
    youtube.getStatus.mockResolvedValue({ verified: false });
    show('/creator-hub/channels/1');
    expect(await screen.findByText('Couldn’t check the YouTube connection.')).toBeInTheDocument();
    expect(screen.queryByText('Not connected')).not.toBeInTheDocument();
  });
  it('names the channel that has the connection when it is another one', async () => {
    mocks.getMyChannels.mockResolvedValue([COOK, NINA]);
    youtube.getStatus.mockResolvedValue({ verified: true, linked: true, channel_title: 'x', handle: 'nina.base' });
    show('/creator-hub/channels/2');
    expect(await screen.findByText('Connected to “Nina Bold”')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Open its settings' })).toHaveAttribute('href', '/creator-hub/channels/1');
    expect(screen.queryByRole('button', { name: /^(connect|disconnect)/i })).not.toBeInTheDocument();
  });
  it('shows what YouTube answered until it is closed', async () => {
    show('/creator-hub/channels/1?ytError=channel_owned');
    expect(await screen.findByRole('alert')).toHaveTextContent('This YouTube channel is connected to another Base.Tube account.');
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(address()).toBe('/creator-hub/channels/1');
  });
});

describe('deleting', () => {
  const ask = async () => {
    fireEvent.click(await screen.findByRole('button', { name: 'Delete channel' }));
    return within(await screen.findByRole('dialog'));
  };
  it('needs the name, then leaves nothing of the channel on screen', async () => {
    mocks.getMyChannels.mockResolvedValue([COOK, NINA]);
    mocks.deleteChannel.mockResolvedValue({ success: true });
    show('/creator-hub/channels/1');
    const dialog = await ask();
    const confirm = dialog.getByRole('button', { name: 'Delete channel' });
    expect(confirm).toBeDisabled();
    fireEvent.change(dialog.getByRole('textbox'), { target: { value: 'Nina Bold' } });
    mocks.getMyChannels.mockResolvedValue([COOK]);
    fireEvent.click(confirm);
    await waitFor(() => expect(address()).toBe('/creator-hub/channels'));
    expect(mocks.deleteChannel).toHaveBeenCalledWith('1');
    expect(await screen.findByRole('heading', { level: 1, name: 'Nina cooks' })).toBeInTheDocument();
    expect(await screen.findByText('“Nina Bold” deleted')).toBeInTheDocument();
  });
  it('says why a channel whose passes customers hold stays', async () => {
    mocks.deleteChannel.mockRejectedValue({ response: { status: 409, data: { success: false, error: { code: 'CHANNEL_HAS_PASS_HOLDERS', message: 'server text' } } } });
    show('/creator-hub/channels/1');
    const dialog = await ask();
    fireEvent.change(dialog.getByRole('textbox'), { target: { value: 'Nina Bold' } });
    fireEvent.click(dialog.getByRole('button', { name: 'Delete channel' }));
    expect(await dialog.findByRole('alert')).toHaveTextContent('Customers hold passes of this channel');
  });
  it('stays on the question when it fails', async () => {
    mocks.deleteChannel.mockRejectedValue({ response: { status: 500 } });
    show('/creator-hub/channels/1');
    const dialog = await ask();
    fireEvent.change(dialog.getByRole('textbox'), { target: { value: 'Nina Bold' } });
    fireEvent.click(dialog.getByRole('button', { name: 'Delete channel' }));
    expect(await dialog.findByRole('alert')).toHaveTextContent('The channel wasn’t deleted.');
    expect(address()).toBe('/creator-hub/channels/1');
  });
});
