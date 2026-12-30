import React from 'react';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, useLocation, useNavigate } from 'react-router-dom';
import { passApi, PassApiError } from '../../../../../api/pass';
import { getMyWallet } from '../../../../../api/profile';
import { youtubeApi } from '../../../../../api/youtube';
import { youtubeAuthApi } from '../../../../../api/youtubeAuth';
import { fetchYouTubeVideos } from '../../../../../api/youtubeVideos';
import { TooltipProvider } from '../../../../ui';
import CreatePassPage from '../CreatePassPage';

const mockSelection = jest.fn();
jest.mock('../../../../../contexts/ChannelSelectionContext', () => ({ useChannelSelection: () => mockSelection() }));
jest.mock('../../../../../hooks/useStudioAccount', () => ({ useStudioAccount: () => 'clerk:me' }));
jest.mock('../../../../../api/youtubeAuth', () => ({ youtubeAuthApi: { startOAuth: jest.fn(), getStatus: jest.fn() } }));
jest.mock('../../../../../api/youtubeVideos', () => ({ fetchYouTubeVideos: jest.fn() }));
jest.mock('../../../../../api/youtube', () => ({ youtubeApi: { getVideoMetadata: jest.fn() } }));
jest.mock('../../../../../api/profile', () => ({ getMyWallet: jest.fn() }));
jest.mock('../../../../../api/pass', () => ({
  PassApiError: jest.requireActual('../../../../../api/pass').PassApiError,
  passApi: { createPass: jest.fn(), updateDraftPass: jest.fn(), publishPass: jest.fn(), getPassDetails: jest.fn() },
}));
// The real editor has its own tests, and jsdom cannot type in it.
jest.mock('../../../../ui/RichTextField', () => ({
  RichTextField: ({ label, value, onChange, error, action }: { label: string; value: string; onChange: (html: string) => void; error?: string; action?: React.ReactNode }) => (
    <div>
      {action}
      <textarea aria-label={label} aria-invalid={Boolean(error)} value={value} onChange={(event) => onChange(event.target.value)} />
      {error && <p role="alert">{error}</p>}
    </div>
  ),
}));
jest.mock('../../../assist/WriteDescription', () => ({
  WriteDescription: ({ onUse, onBack }: { onUse: (text: { description: string }) => void; onBack: () => void }) => (
    <div><h2 tabIndex={-1}>Write a description</h2><button type="button" onClick={() => { onUse({ description: '<p>Written for this pass, by request.</p>' }); onBack(); }}>Use it</button></div>
  ),
}));

const api = passApi as unknown as Record<'createPass' | 'updateDraftPass' | 'publishPass' | 'getPassDetails', jest.Mock>;
const video = (id: string, title: string) => ({ videoId: id.repeat(11), title, description: '', url: `https://www.youtube.com/watch?v=${id.repeat(11)}`, privacyStatus: 'unlisted', publishedAt: '', thumbnailUrl: `https://img/${id}.jpg`, durationSeconds: 125, channelId: 'c', channelTitle: 'My channel' });
const library = { channel: { id: 'c', title: 'My channel' }, videos: [video('a', 'First cut'), video('b', 'Second cut')] };
const DRAFT = {
  id: 'p1', slug: 'my-pass', title: 'My pass', description: '<p>Everything behind the scenes.</p>', price_cents: 900, currency: 'EUR',
  supply_cap: 100, max_per_buyer: 10, publish_status: 'draft', videos: [{ id: 'v1', title: 'First cut', duration: 125, thumbnail_url: 'https://img/a.jpg' }],
};
const refusal = (code: string, over: object = {}) => new PassApiError({ code, message: `server: ${code}`, action: null, canRetry: false, ...over } as never);
const CHANNELS = [{ id: 1, name: 'Main', handle: 'main.base' }, { id: 2, name: 'Second', handle: 'second.base' }];
const selection = (index: number) => ({ channels: CHANNELS, selectedChannel: CHANNELS[index], isLoading: false });
const status = (over: object = {}) => (youtubeAuthApi.getStatus as jest.Mock).mockResolvedValue({ linked: true, verified: true, channel_title: 'My channel', handle: 'main.base', ...over });
const WALLET = `0x${'ab'.repeat(20)}`;

let client: QueryClient;
let address = '';
let navigate: ReturnType<typeof useNavigate>;
const Address = () => { const { pathname, search } = useLocation(); address = pathname + search; navigate = useNavigate(); return null; };
const show = (search = '') => render(
  <QueryClientProvider client={client}>
    <MemoryRouter initialEntries={[`/creator-hub/create-content-pass${search}`]}>
      <TooltipProvider><Address /><CreatePassPage /></TooltipProvider>
    </MemoryRouter>
  </QueryClientProvider>,
);

const button = (name: string | RegExp) => screen.getByRole('button', { name });
const field = (name: string) => screen.getByRole('textbox', { name });
const type = (name: string, value: string) => fireEvent.change(field(name), { target: { value } });
const choose = (title: string) => fireEvent.click(button(title));
const toDetails = async () => { await screen.findByRole('button', { name: 'First cut' }); choose('First cut'); fireEvent.click(button('Go to details')); };
const fillDetails = () => { type('Title', 'My pass'); type('Description', '<p>Everything behind the scenes.</p>'); type('Price', '9'); };

beforeEach(() => {
  jest.clearAllMocks();
  sessionStorage.clear();
  mockSelection.mockReturnValue(selection(0));
  status();
  (fetchYouTubeVideos as jest.Mock).mockResolvedValue(library);
  (getMyWallet as jest.Mock).mockResolvedValue({ walletAddress: WALLET });
  api.getPassDetails.mockResolvedValue(DRAFT);
  api.createPass.mockResolvedValue(DRAFT);
  client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  client.getQueryCache().subscribe(({ query }) => { query.options.retry = false; });
});
afterEach(() => client.clear());

describe('before the first pass', () => {
  it('says what connecting YouTube replaces, and on which channel, before leaving for Google', async () => {
    status({ linked: false });
    (youtubeAuthApi.startOAuth as jest.Mock).mockRejectedValue(new Error('down'));
    show();
    expect(await screen.findByRole('heading', { name: 'Connect YouTube to “Main”?' })).toBeInTheDocument();
    expect(screen.getByText(/name, description and banner of this channel are replaced.*handle stays/)).toBeInTheDocument();
    expect(screen.queryByText(/can be connected/)).not.toBeInTheDocument();
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
    fireEvent.click(button('Connect YouTube'));
    expect(await screen.findByRole('alert')).toHaveTextContent('YouTube didn’t open.');
  });

  it('names the channel that would be connected when it is not the chosen one', async () => {
    mockSelection.mockReturnValue(selection(1));
    status({ linked: false });
    show();
    expect(await screen.findByRole('heading', { name: 'Connect YouTube to “Main”?' })).toBeInTheDocument();
    expect(screen.getByText('Only “Main” can be connected')).toBeInTheDocument();
  });

  it('without a channel, says that one is created, not replaced', async () => {
    mockSelection.mockReturnValue({ channels: [], selectedChannel: undefined, isLoading: false });
    status({ linked: false, handle: null });
    show();
    expect(await screen.findByText(/channel is created with the name/)).toBeInTheDocument();
    expect(screen.queryByText(/replaced/)).not.toBeInTheDocument();
  });

  it('a check that failed is not a missing connection', async () => {
    // What the request answers when it fails.
    (youtubeAuthApi.getStatus as jest.Mock).mockResolvedValue({ verified: false });
    show();
    expect(await screen.findByRole('alert')).toHaveTextContent('Couldn’t check the YouTube connection.');
    expect(screen.queryByRole('button', { name: 'Connect YouTube' })).not.toBeInTheDocument();
    status();
    fireEvent.click(button('Retry'));
    expect(await screen.findByRole('button', { name: 'First cut' })).toBeInTheDocument();
  });

  it('shows the shape of the page, not the question, while the connection is being checked', () => {
    (youtubeAuthApi.getStatus as jest.Mock).mockReturnValue(new Promise(() => undefined));
    show();
    expect(screen.getByRole('status')).toHaveTextContent('Loading');
    expect(screen.queryByRole('button', { name: 'Connect YouTube' })).not.toBeInTheDocument();
  });
});

describe('the videos', () => {
  it('are numbered in the order they are chosen, and that order can change', async () => {
    show();
    await screen.findByRole('button', { name: 'First cut' });
    choose('Second cut');
    choose('First cut');
    const chosen = () => within(screen.getByRole('region', { name: 'In this pass' })).getAllByRole('listitem').map((item) => item.textContent);
    expect(chosen()[0]).toContain('Second cut');
    expect(button('Second cut')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText('2 videos')).toBeInTheDocument();

    fireEvent.keyDown(button('Actions for First cut'), { key: 'Enter' });
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Move up' }));
    expect(chosen()[0]).toContain('First cut');

    choose('First cut');
    expect(chosen()).toHaveLength(1);
  });

  it('get another title for customers, and Escape gives the old one back', async () => {
    show();
    await screen.findByRole('button', { name: 'First cut' });
    choose('First cut');
    fireEvent.click(button('Change title: First cut'));
    expect(field('Title of video 1')).toHaveFocus();
    type('Title of video 1', 'Nope');
    fireEvent.keyDown(field('Title of video 1'), { key: 'Escape' });
    fireEvent.click(button('Change title: First cut'));
    type('Title of video 1', '  Director’s cut ');
    fireEvent.blur(field('Title of video 1'));
    expect(button('Change title: Director’s cut')).toBeInTheDocument();
  });

  it('are needed: the next step says so instead of opening', async () => {
    show();
    await screen.findByRole('button', { name: 'First cut' });
    fireEvent.click(button('Go to details'));
    expect(screen.getByRole('alert')).toHaveTextContent('Choose at least one video.');
    expect(screen.getByRole('alert')).toHaveFocus();
    expect(button('Details')).toBeDisabled();
  });

  it('a failed list is never shown as an empty one, and a link still works', async () => {
    (fetchYouTubeVideos as jest.Mock).mockRejectedValue(new Error('down'));
    (youtubeApi.getVideoMetadata as jest.Mock).mockResolvedValue({ title: '' });
    show();
    expect(await screen.findByRole('alert')).toHaveTextContent('Your YouTube videos couldn’t be loaded.');
    expect(screen.queryByText('No unlisted videos on this channel')).not.toBeInTheDocument();

    type('YouTube link', 'https://vimeo.com/1');
    fireEvent.click(button('Add video'));
    expect(screen.getByText('This is not a YouTube video link.')).toBeInTheDocument();
    type('YouTube link', 'https://youtu.be/ccccccccccc');
    fireEvent.click(button('Add video'));
    // YouTube gave no title: it is asked for.
    const title = await screen.findByRole('textbox', { name: 'Title of video 1' });
    fireEvent.change(title, { target: { value: 'Bonus' } });
    fireEvent.keyDown(title, { key: 'Enter' });
    expect(button('Change title: Bonus')).toBeInTheDocument();
  });

  it('a channel without unlisted videos says how to get one', async () => {
    (fetchYouTubeVideos as jest.Mock).mockResolvedValue({ ...library, videos: [] });
    show();
    expect(await screen.findByRole('heading', { name: 'No unlisted videos on this channel' })).toBeInTheDocument();
    expect(field('YouTube link')).toBeInTheDocument();
  });

  it('asks to connect again when the channel was disconnected', async () => {
    (fetchYouTubeVideos as jest.Mock).mockRejectedValue({ response: { data: { error: { code: 'YOUTUBE_NOT_LINKED' } } } });
    show();
    expect(await screen.findByRole('alert')).toHaveTextContent('no longer connected');
    expect(screen.getByRole('alert')).toHaveTextContent('Connect YouTube to “Main”?The name, description and banner of this channel are replaced');
    expect(button('Connect YouTube')).toBeInTheDocument();
  });
});

describe('the details', () => {
  it('say what is missing next to each field, with the focus on the first', async () => {
    show();
    await toDetails();
    fireEvent.click(button('Save draft and review'));
    expect(field('Title')).toHaveAttribute('aria-invalid', 'true');
    await waitFor(() => expect(field('Title')).toHaveFocus());
    expect(screen.getByText('Set a price.')).toBeInTheDocument();
    expect(api.createPass).not.toHaveBeenCalled();
    type('Title', 'My pass');
    expect(field('Title')).not.toHaveAttribute('aria-invalid', 'true');
  });

  it('survive a trip back to the videos, and a reload', async () => {
    const { unmount } = show();
    await toDetails();
    fillDetails();
    fireEvent.click(button('Back'));
    expect(await screen.findByRole('region', { name: 'In this pass' })).toBeInTheDocument();
    fireEvent.click(button('Details'));
    expect(field('Title')).toHaveValue('My pass');
    unmount();
    show('?step=details');
    expect(field('Price')).toHaveValue('9');
  });

  it('are saved as a draft, which is then in the address', async () => {
    show();
    await toDetails();
    fillDetails();
    fireEvent.click(button('Save draft and review'));
    expect(await screen.findByRole('button', { name: 'Publish pass' })).toBeInTheDocument();
    expect(api.createPass).toHaveBeenCalledTimes(1);
    expect(api.createPass.mock.calls[0][0]).toEqual({
      title: 'My pass', description: '<p>Everything behind the scenes.</p>', price_cents: 900, currency: 'USD', supply_cap: 100, max_per_buyer: 10,
      src_url: library.videos[0].url, videos: [{ src_url: library.videos[0].url, title: 'First cut', duration: 125 }],
    });
    expect(address).toBe('/creator-hub/create-content-pass?step=publish&draft=p1');
    expect(sessionStorage.getItem('creator-hub:new-pass:v1:clerk:me')).toBeNull();
    act(() => navigate(-1));
    expect(await screen.findByRole('textbox', { name: 'Title' })).toHaveValue('My pass');
  });

  it('keep what was typed when the draft is refused, and lead to what fixes it', async () => {
    api.createPass.mockRejectedValue(refusal('PASS_URL_ALREADY_USED'));
    show();
    await toDetails();
    fillDetails();
    fireEvent.click(button('Save draft and review'));
    expect(await screen.findByRole('alert')).toHaveTextContent('already in another of your passes');
    expect(field('Title')).toHaveValue('My pass');
    fireEvent.click(button('Change videos'));
    expect(screen.getByRole('alert')).toHaveTextContent('already in another of your passes');
  });

  it('offers to connect YouTube when the server asks for it', async () => {
    api.createPass.mockRejectedValue(refusal('CHANNEL_NOT_LINKED', { action: 'link-youtube' }));
    show();
    await toDetails();
    fillDetails();
    fireEvent.click(button('Save draft and review'));
    expect(await screen.findByRole('button', { name: 'Connect YouTube' })).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('banner of this channel are replaced');
  });

  it('build a price grid, and offer the limit that stops one person from buying a tier', async () => {
    show();
    await toDetails();
    fillDetails();
    fireEvent.click(screen.getByRole('radio', { name: 'Price rises by tiers' }));
    type('Final price', '19,50');
    type('Most one person can buy', '40');
    expect(screen.getByRole('textbox', { name: 'Price of tier 3' })).toHaveValue('19.5');
    expect(screen.getByText('One person can buy a whole tier')).toBeInTheDocument();
    fireEvent.click(button('Limit to 10 per person'));
    expect(field('Most one person can buy')).toHaveValue('10');
    type('Number of passes in tier 1', '20');
    expect(screen.getByRole('alert')).toHaveTextContent('they must add up to 100 passes');
  });

  it('a grid that cannot be made says why on the number of tiers, and is not saved', async () => {
    show();
    await toDetails();
    fillDetails();
    fireEvent.click(screen.getByRole('radio', { name: 'Price rises by tiers' }));
    type('Final price', '20');
    type('Number of passes', '50');
    const count = screen.getByRole('combobox', { name: 'Number of tiers' });
    fireEvent.click(count);
    fireEvent.click(await screen.findByRole('option', { name: '10' }));
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('10 tiers need at least 100 passes');
    fireEvent.click(button('Save draft and review'));
    await waitFor(() => expect(count).toHaveFocus());
    expect(api.createPass).not.toHaveBeenCalled();
  });

  it('no tiers under twenty passes', async () => {
    show();
    await toDetails();
    type('Number of passes', '19');
    expect(screen.getByRole('radio', { name: 'Price rises by tiers' })).toBeDisabled();
  });

  it('take a description written with AI', async () => {
    show();
    await toDetails();
    fireEvent.click(button('Write with AI'));
    fireEvent.click(button('Use it'));
    expect(field('Description')).toHaveValue('<p>Written for this pass, by request.</p>');
    await waitFor(() => expect(button('Write with AI')).toHaveFocus());
  });
});

describe('a saved draft', () => {
  it('opens on its summary, with its videos', async () => {
    show('?draft=p1');
    expect(await screen.findByRole('heading', { name: 'Can’t change after publishing' })).toBeInTheDocument();
    expect(screen.getAllByRole('term').map((term) => term.textContent)).toEqual(expect.arrayContaining(['Price', 'Number of passes', 'Most one person can buy']));
    expect(screen.getAllByRole('definition').map((value) => value.textContent)).toEqual(expect.arrayContaining([expect.stringMatching(/^EUR\s9\.00$/), '100', '10', '5%']));
    expect(screen.getByText('1 video')).toBeInTheDocument();
    fireEvent.click(button('Videos'));
    expect(screen.getByRole('link', { name: 'Change videos' })).toHaveAttribute('href', '/creator-hub/passes/p1');
  });

  it('sends the changes before it can be published', async () => {
    api.updateDraftPass.mockResolvedValue({ ...DRAFT, title: 'Better title', videos: [] });
    show('?draft=p1&step=details');
    await waitFor(() => expect(field('Title')).toHaveValue('My pass'));
    type('Title', 'Better title');
    expect(button('Publish')).toBeDisabled();
    // The answer to a change has no videos, and the pass is still being read again: the known ones stay.
    api.getPassDetails.mockReturnValue(new Promise(() => undefined));
    fireEvent.click(button('Save changes and review'));
    expect(await screen.findByRole('button', { name: 'Publish pass' })).toBeInTheDocument();
    expect(api.updateDraftPass).toHaveBeenCalledWith('p1', { title: 'Better title' });
    expect(api.createPass).not.toHaveBeenCalled();
    expect(screen.getByText('1 video')).toBeInTheDocument();
  });

  it('that cannot be loaded offers to try again, never an empty form', async () => {
    api.getPassDetails.mockRejectedValue(new Error('down'));
    show('?draft=p1');
    expect(await screen.findByRole('alert')).toHaveTextContent('This draft couldn’t be loaded.');
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    api.getPassDetails.mockResolvedValue(DRAFT);
    fireEvent.click(button('Retry'));
    expect(await screen.findByRole('button', { name: 'Publish pass' })).toBeInTheDocument();
  });

  it('that no longer exists leads to a new pass', async () => {
    api.getPassDetails.mockRejectedValue({ response: { status: 404 } });
    show('?draft=gone');
    fireEvent.click(await screen.findByRole('link', { name: 'Create a new pass' }));
    expect(await screen.findByRole('button', { name: 'First cut' })).toBeInTheDocument();
  });

  it('without a number of passes cannot be published until one is set', async () => {
    api.getPassDetails.mockResolvedValue({ ...DRAFT, supply_cap: null, max_per_buyer: null });
    show('?draft=p1');
    expect(await screen.findByRole('button', { name: 'Publish pass' })).toBeDisabled();
    fireEvent.click(button('Set it'));
    expect(field('Number of passes')).toHaveValue('');
  });
});

describe('publishing', () => {
  const open = async () => { show('?draft=p1'); await screen.findByRole('button', { name: 'Publish pass' }); };
  const publish = () => fireEvent.click(button('Publish pass'));
  const pay = (name: string) => fireEvent.click(screen.getByRole('radio', { name }));

  it('asks how the creator is paid: nothing is chosen for them', async () => {
    await open();
    publish();
    expect(screen.getByRole('alert')).toHaveTextContent('Choose how you get paid.');
    await waitFor(() => expect(screen.getByRole('radio', { name: 'Bank, through Stripe' })).toHaveFocus());
    expect(api.publishPass).not.toHaveBeenCalled();
  });

  it('to the bank needs no wallet, and ends on the link to share', async () => {
    (getMyWallet as jest.Mock).mockResolvedValue({ walletAddress: null });
    api.publishPass.mockResolvedValue({ ...DRAFT, publish_status: 'published', videos: [] });
    await open();
    api.getPassDetails.mockResolvedValue({ ...DRAFT, publish_status: 'published' });
    pay('Bank, through Stripe');
    publish();
    expect(await screen.findByRole('heading', { name: 'Your pass is published' })).toBeInTheDocument();
    expect(api.publishPass).toHaveBeenCalledWith('p1', { creator_settlement_preference: 'fiat' });
    expect(field('Link to share')).toHaveValue('http://localhost:3000/p/my-pass');
    expect(screen.getByRole('link', { name: 'View pass' })).toHaveAttribute('href', '/p/my-pass');
    fireEvent.click(screen.getByRole('link', { name: 'Create another pass' }));
    expect(await screen.findByRole('button', { name: 'First cut' })).toHaveAttribute('aria-pressed', 'false');
  });

  it('in USDC pays the connected wallet, or another one', async () => {
    api.publishPass.mockResolvedValue({ ...DRAFT, publish_status: 'published' });
    await open();
    pay('Wallet, in USDC');
    fireEvent.click(await screen.findByRole('button', { name: 'Use another wallet' }));
    type('Wallet that gets paid', '0x123');
    publish();
    expect(screen.getByRole('alert')).toHaveTextContent('A wallet address is 0x followed by 40');
    const other = `0x${'cd'.repeat(20)}`;
    type('Wallet that gets paid', ` ${other} `);
    publish();
    await waitFor(() => expect(api.publishPass).toHaveBeenCalledWith('p1', { creator_settlement_preference: 'crypto', payout_address: other }));
  });

  it('asks for a wallet when none is connected', async () => {
    (getMyWallet as jest.Mock).mockResolvedValue({ walletAddress: null });
    await open();
    pay('Wallet, in USDC');
    publish();
    expect(screen.getByRole('alert')).toHaveTextContent('Enter the address of your wallet.');
    expect(api.publishPass).not.toHaveBeenCalled();
  });

  it('that failed says why and can be tried again', async () => {
    api.publishPass.mockRejectedValueOnce(refusal('PASS_CHAIN_REGISTRATION_FAILED'));
    await open();
    api.getPassDetails.mockResolvedValue({ ...DRAFT, publish_status: 'publish_failed' });
    pay('Bank, through Stripe');
    publish();
    expect(await screen.findByRole('alert')).toHaveTextContent('Your draft is saved: publish it again.');
    api.publishPass.mockResolvedValueOnce({ ...DRAFT, publish_status: 'published' });
    api.getPassDetails.mockResolvedValue({ ...DRAFT, publish_status: 'published' });
    publish();
    expect(await screen.findByRole('heading', { name: 'Your pass is published' })).toBeInTheDocument();
  });

  it('that outlasts its answer is followed until it ends', async () => {
    api.publishPass.mockRejectedValue(refusal('PASS_PUBLISH_TIMEOUT'));
    await open();
    api.getPassDetails.mockResolvedValue({ ...DRAFT, publish_status: 'publishing' });
    pay('Bank, through Stripe');
    jest.useFakeTimers();
    try {
      publish();
      await act(async () => { await jest.advanceTimersByTime(10); });
      await act(async () => { await jest.advanceTimersByTime(10); });
      expect(screen.getByText('This pass is being published')).toBeInTheDocument();
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /Publish (pass|again)/ })).not.toBeInTheDocument();
      expect(button('Details')).toBeDisabled();

      await act(async () => { jest.advanceTimersByTime(5 * 60_000); });
      expect(button('Publish again')).toBeEnabled();
      expect(screen.getByRole('radio', { name: 'Bank, through Stripe' })).toBeEnabled();

      api.getPassDetails.mockResolvedValue({ ...DRAFT, publish_status: 'published' });
      await act(async () => { jest.advanceTimersByTime(5_000); });
      await act(async () => { jest.advanceTimersByTime(10); });
      expect(screen.getByRole('heading', { name: 'Your pass is published' })).toBeInTheDocument();
    } finally {
      jest.useRealTimers();
    }
  });
});
