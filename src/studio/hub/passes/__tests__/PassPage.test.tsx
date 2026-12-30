import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { checkCreatorPassVideo, getBusinessPass, getCreatorPassVideos, getPassVideoWatch, removeCreatorPassVideo, replaceCreatorPassVideo } from '../../../../api/creatorBusiness';
import { passApi } from '../../../../api/pass';
import * as space from '../../../../api/passSpaceCreator';
import { youtubeApi } from '../../../../api/youtube';
import { youtubeAuthApi } from '../../../../api/youtubeAuth';
import { fetchYouTubeVideos } from '../../../../api/youtubeVideos';
import { toast, TooltipProvider } from '../../../ui';
import PassPage from '../PassPage';

let mockOpen = true;
const mockYouTube = jest.fn();
jest.mock('../../nav', () => ({ get PASSES_OPEN() { return mockOpen; } }));
jest.mock('../../../../contexts/ChannelSelectionContext', () => ({ useChannelSelection: () => ({ channels: [{ id: 1, name: 'Base Tube' }] }) }));
jest.mock('../../../../hooks/useYouTubeAuth', () => ({ useYouTubeAuth: () => mockYouTube() }));
jest.mock('../../../../api/youtubeAuth', () => ({ youtubeAuthApi: { startOAuth: jest.fn() } }));
jest.mock('../../../../api/youtubeVideos', () => ({ fetchYouTubeVideos: jest.fn() }));
jest.mock('../../../../api/youtube', () => ({ ...jest.requireActual('../../../../api/youtube'), youtubeApi: { getVideoMetadata: jest.fn() } }));
jest.mock('../../../../api/pass', () => ({ passApi: { getPassDetails: jest.fn(), addVideoToPass: jest.fn(), updateDraftPass: jest.fn() } }));
jest.mock('../../../../api/passSpaceCreator');
jest.mock('../../../../api/creatorBusiness', () => ({
  ...jest.requireActual('../../../../api/creatorBusiness'),
  getBusinessPass: jest.fn(), getCreatorPassVideos: jest.fn(), getPassVideoWatch: jest.fn(),
  checkCreatorPassVideo: jest.fn(), removeCreatorPassVideo: jest.fn(), replaceCreatorPassVideo: jest.fn(),
}));

const youtubeImage = (id: string) => `https://i.ytimg.com/vi/${id}/hq.jpg`;
const PASS = {
  id: 'gold', slug: 'gold-pass', title: 'Gold pass', description: '<p>Every episode, early.</p>', price_cents: 1500, currency: 'EUR', supply_cap: 200, sold_count: 23,
  publish_status: 'published', can_purchase: true, lock_address: '0x1111111111111111111111111111111111111111',
  videos: [{ id: 'v1', title: 'First episode', thumbnail_url: youtubeImage('aaaaaaaaaaa'), duration: 90 }],
};
const line = (currency: string, proceeds: number, over: object = {}) => ({
  currency, decimals: currency === 'USDC' ? 6 : 2, purchases: 4, units: 4, gross: proceeds, platformFee: 0, proceeds, amountUnknownPurchases: 0,
  processingFee: { amount: 0, knownCount: 0, unknownCount: 0 }, netReceived: { amount: 0, knownCount: 0, unknownCount: 0 },
  refunds: { count: 0, refundedPurchasesGross: 0, amountReturned: 0, amountUnknownCount: 0, partial: { count: 0, amountReturned: 0 } }, disputes: { count: 0, gross: 0 }, ...over,
});
const totals = (over: object = {}) => ({ purchases: 6, units: 6, buyers: 5, newBuyers: 4, returningBuyers: 1, amountUnknownPurchases: 0, refunds: { count: 0 }, disputes: { count: 0 }, money: [line('EUR', 4050), line('USDC', 12_500_000)], ...over });
const summary = (over: object = {}) => ({
  passId: 'gold', title: 'Gold pass', channelId: 1, status: 'on_sale', statusLabel: 'On sale', publicUrl: '/p/gold-pass', price: { amount: 1500, currency: 'EUR', decimals: 2 },
  purchaseBlock: { canPurchase: true, code: null, reason: null }, salePause: null, videoCount: 2, ...over,
});
const day = (value: string, eur: number) => ({ day: value, end: value, purchases: 1, buyers: 1, money: [{ currency: 'EUR', decimals: 2, purchases: 1, proceeds: eur }, { currency: 'USDC', decimals: 6, purchases: 0, proceeds: 0 }] });
const sales = (over: object = {}) => ({
  salesEnabled: true, salesDisabledReason: null, range: { from: '2026-05-01', to: '2026-05-28' }, previousRange: { from: '2026-04-03', to: '2026-04-30' },
  pass: summary(), totals: totals(), previous: totals({ purchases: 2, money: [line('EUR', 1000)] }), granularity: 'day', daily: [day('2026-05-01', 2000), day('2026-05-02', 2050)],
  funnel: { visits: 90, uniqueVisitors: 60, visitCountingSince: '2026-01-01', visitsCoverWholeRange: true, checkoutsStarted: 9, paid: 6, abandoned: 3 },
  holdersNow: { activeHolders: 21, neverOpened: 3 },
  videos: [{ videoId: 'v1', title: 'First episode', openedBy: 12, holders: 21 }, { videoId: 'v2', title: 'Second episode', openedBy: 0, holders: 21 }],
  videosTruncated: false,
  sources: { sources: [{ key: 'youtube', label: 'YouTube', uniqueVisitors: 40, paidPurchases: 4, money: [{ currency: 'EUR', decimals: 2, proceeds: 4050, amountUnknownPurchases: 0 }], campaigns: [] }] },
  ...over,
});
const video = (id: string, title: string, image: string, over: object = {}) => ({
  videoId: id, title, description: null, position: 1, thumbnailUrl: youtubeImage(image), durationSeconds: 90, platform: 'youtube', problem: null, problemReason: null, lastCheckedAt: null,
  canCheck: true, canRemove: false, removeBlockedReason: 'People paid for it.', canReplace: false, addedAt: '2026-01-01', ...over,
});
const BROKEN = { problem: 'private', problemReason: 'This video is private on YouTube.', canRemove: true, removeBlockedReason: null, canReplace: true };
const videos = (over: object = {}) => ({ pass: summary(), videos: [video('v1', 'First episode', 'aaaaaaaaaaa'), video('v2', 'Second episode', 'bbbbbbbbbbb', BROKEN)], buyersWithAccess: 21, reorderable: true, ...over });
const played = (id: string, over: object = {}) => ({ passVideoId: id, passId: 'gold', title: null, durationSeconds: 90, buyersStarted: 8, buyersCompleted: 5, averagePercentWatched: 71, watchSeconds: 900, averagesWithheld: false, ...over });
const refused = (status: number, code: string, message: string, over: object = {}) => ({ response: { status, data: { error: { code, message, ...over } } } });

let client: QueryClient;
const Address = () => { const { pathname, search } = useLocation(); return <output data-testid="address">{pathname + search}</output>; };
const show = (path = '/creator-hub/passes/gold') => render(
  <QueryClientProvider client={client}>
    <TooltipProvider>
      <MemoryRouter initialEntries={[path]}>
        <Address />
        <Routes><Route path="/creator-hub/passes/:id" element={<PassPage />} /><Route path="*" element={<p>another page</p>} /></Routes>
      </MemoryRouter>
    </TooltipProvider>
  </QueryClientProvider>,
);
const address = () => screen.getByTestId('address').textContent;
const plain = (text: string | null | undefined) => (text ?? '').replace(/\u00a0/g, ' ').replace(/\u200b/g, '');
/** A figure is its name, then its value, then its scale. */
const figure = (name: string) => {
  const term = screen.getAllByRole('term').find((item) => item.textContent === name);
  return within(term!.parentElement!).getAllByRole('definition').map((item) => plain(item.textContent));
};
const button = (name: string) => screen.getByRole('button', { name });
const press = (name: string) => fireEvent.click(button(name));
const videoRow = async (title: RegExp) => screen.findByRole('row', { name: title });
const choose = async (title: string, action: string) => {
  fireEvent.keyDown(await screen.findByRole('button', { name: `Actions for ${title}` }), { key: 'Enter' });
  fireEvent.click(await screen.findByRole('menuitem', { name: action }));
};

beforeEach(() => {
  jest.clearAllMocks();
  mockOpen = true;
  mockYouTube.mockReturnValue({ status: 'linked' });
  (passApi.getPassDetails as jest.Mock).mockResolvedValue(PASS);
  (passApi.addVideoToPass as jest.Mock).mockResolvedValue({});
  (getBusinessPass as jest.Mock).mockResolvedValue(sales());
  (getCreatorPassVideos as jest.Mock).mockResolvedValue(videos());
  (getPassVideoWatch as jest.Mock).mockResolvedValue({ period: 'all', measuredSince: '2026-02-01T00:00:00Z', minBuyersForAverages: 5, passes: [], videos: [played('v1'), played('v2', { buyersStarted: 2, buyersCompleted: 1, averagePercentWatched: null, averagesWithheld: true })] });
  (fetchYouTubeVideos as jest.Mock).mockResolvedValue({
    videos: [['aaaaaaaaaaa', 'First episode'], ['ccccccccccc', 'Third episode'], ['ddddddddddd', 'Fourth episode']].map(([videoId, title]) => ({ videoId, title, thumbnailUrl: '', durationSeconds: 60, url: `https://www.youtube.com/watch?v=${videoId}` })),
    nextPageToken: null,
  });
  (space.getPassNote as jest.Mock).mockResolvedValue({ note: null });
  (space.getPassUpdate as jest.Mock).mockResolvedValue({ update: null });
  (space.getPassFiles as jest.Mock).mockResolvedValue({ files: [], usage: { items: 0, bytes: 0 }, limits: { items: 20, bytesPerFile: 1, bytesPerPass: 1, extensions: ['pdf'] } });
  (space.getCreatorDiscussion as jest.Mock).mockResolvedValue({ threads: [], nextCursor: null, total: 0, filter: 'all', unanswered: 2, settings: { emailsOn: true } });
  client = new QueryClient();
  // Failures are shown at once: the requests' own retries would take seconds.
  client.getQueryCache().subscribe(({ query }) => { query.options.retry = false; });
});
afterEach(() => client.clear());

describe('the pass', () => {
  it('says what it sold, each currency on its own, next to the days before', async () => {
    show();
    await screen.findByText('5 of 8');
    expect(figure('Your earnings in EUR')[0]).toBe('EUR 40.50');
    expect(figure('Your earnings in EUR')[1]).toMatch(/^EUR 10\.00 in the /);
    expect(figure('Your earnings in USDC')[0]).toBe('USDC 12.50');
    expect(figure('Purchases')[0]).toBe('6');
    expect(figure('Customers')).toEqual(['5', '4 new, 1 returning']);
    expect(figure('Holders now')).toEqual(['21', '3 never opened it']);
    // Whatever the days on screen: they may have bought it long before.
    const never = new URLSearchParams(screen.getByRole('link', { name: '3 never opened it' }).getAttribute('href')!.split('?')[1]);
    expect(Object.fromEntries(never)).toEqual({ pass: 'gold', period: 'all', opened: 'never' });
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('keeps the page when its sales fail, and never writes 0', async () => {
    (getBusinessPass as jest.Mock).mockRejectedValue(new Error('boom'));
    show();
    expect(await screen.findByRole('alert')).toHaveTextContent('this pass’s sales');
    expect(screen.queryByText('Purchases')).not.toBeInTheDocument();
    expect(screen.queryByText('No sales in this period')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Pause sales' })).not.toBeInTheDocument();
    expect(await videoRow(/First episode/)).toBeInTheDocument();
  });

  it('opens the campaigns of a source, and keeps it in the address', async () => {
    show();
    fireEvent.click(await screen.findByText('Where customers come from'));
    fireEvent.click(screen.getByRole('button', { name: 'YouTube' }));
    expect(await screen.findByRole('dialog', { name: /YouTube/ })).toBeInTheDocument();
    expect(address()).toBe('/creator-hub/passes/gold?open=youtube');
  });

  it('gives a way to sell when nothing was sold', async () => {
    (getBusinessPass as jest.Mock).mockResolvedValue(sales({ totals: totals({ purchases: 0, units: 0, buyers: 0, newBuyers: 0, money: [] }), previous: null, daily: [] }));
    show();
    expect(await screen.findByText('No sales in this period')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Tag your links' })).toHaveAttribute('href', expect.stringContaining('/creator-hub/business/sources'));
  });

  it('says why it cannot be bought, and what fixes it', async () => {
    (getBusinessPass as jest.Mock).mockResolvedValue(sales({ pass: summary({ status: 'blocked', statusLabel: 'Not on sale', purchaseBlock: { canPurchase: false, code: 'PASS_CONTENT_INVALID', reason: 'PassVideos check failed' } }) }));
    show();
    expect(await screen.findByText('A video of this pass can’t be sold, or the pass has no video. The list of videos says which one and why.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /videos/i })).toHaveAttribute('href', expect.stringContaining('#pass-videos'));
  });

  it('counts the messages that wait for an answer, and opens the discussion from its address', async () => {
    const { unmount } = show();
    fireEvent.mouseDown(await screen.findByRole('tab', { name: /^Discussion ?2$/ }), { button: 0 });
    expect(await screen.findByText('No messages yet')).toBeInTheDocument();
    expect(address()).toBe('/creator-hub/passes/gold?tab=discussion');
    unmount();
    show('/creator-hub/passes/gold?tab=discussion');
    expect(await screen.findByText('No messages yet')).toBeInTheDocument();
  });

  it('offers to finish a draft, and shows no sales for it', async () => {
    (passApi.getPassDetails as jest.Mock).mockResolvedValue({ ...PASS, publish_status: 'draft', sold_count: 0, can_purchase: false });
    (getBusinessPass as jest.Mock).mockResolvedValue(sales({ pass: summary({ status: 'draft', statusLabel: 'Draft', purchaseBlock: { canPurchase: false, code: 'PASS_NOT_PUBLISHED', reason: null } }) }));
    show();
    expect(await screen.findByRole('link', { name: 'Finish publishing' })).toHaveAttribute('href', '/creator-hub/create-content-pass?draft=gold');
    expect(screen.queryByRole('heading', { name: 'Sales' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Pause sales' })).not.toBeInTheDocument();
    expect(getPassVideoWatch).not.toHaveBeenCalled();
    // Nobody holds it yet: no discussion, and no email to stop.
    expect(screen.queryByRole('tab')).not.toBeInTheDocument();
    expect(space.getCreatorDiscussion).not.toHaveBeenCalled();
  });

  it('says a pass is not in the account, and a failure for what it is', async () => {
    (passApi.getPassDetails as jest.Mock).mockRejectedValueOnce(refused(404, 'NOT_FOUND', 'Not found'));
    const { unmount } = show('/creator-hub/passes/other?channel=1');
    expect(await screen.findByRole('heading', { name: 'This pass isn’t in your account' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Show all passes' })).toHaveAttribute('href', '/creator-hub/passes?channel=1');
    unmount();
    client.clear();
    (passApi.getPassDetails as jest.Mock).mockRejectedValueOnce(new Error('boom'));
    show();
    expect(await screen.findByRole('alert')).toHaveTextContent('Couldn’t load this pass.');
    press('Retry');
    expect(await screen.findByRole('heading', { name: 'Gold pass' })).toBeInTheDocument();
  });

  it('changes the title and the description only', async () => {
    (passApi.updateDraftPass as jest.Mock).mockRejectedValueOnce(refused(400, 'INVALID', 'title: must match /^.{1,120}$/')).mockResolvedValue({});
    show();
    fireEvent.click(await screen.findByRole('button', { name: 'Edit title and description' }));
    const dialog = await screen.findByRole('dialog', { name: 'Edit title and description' });
    const save = within(dialog).getByRole('button', { name: 'Save details' });
    const title = within(dialog).getByRole('textbox', { name: 'Title' });
    expect(save).toBeDisabled();
    fireEvent.change(title, { target: { value: ' ' } });
    expect(await within(dialog).findByText('A pass needs a title.')).toBeInTheDocument();
    expect(save).toBeDisabled();
    fireEvent.change(title, { target: { value: ' Platinum pass ' } });
    fireEvent.click(save);
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(/^Couldn’t save the details\. Try again\.$/);
    expect(title).toHaveValue(' Platinum pass ');
    fireEvent.click(save);
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(passApi.updateDraftPass).toHaveBeenLastCalledWith('gold', { title: 'Platinum pass', description: PASS.description });
  });
});

describe('its videos', () => {
  it('says who opened and finished each one, and hides an average too few people make', async () => {
    show();
    await screen.findByText('5 of 8');
    const first = plain((await videoRow(/First episode/)).textContent);
    expect(first).toContain('12 of 21');
    expect(first).toContain('71');
    expect((await videoRow(/Second episode/)).textContent).toContain('Too few');
  });

  it('keeps the videos when their state cannot be read, with nothing to press by mistake', async () => {
    (getCreatorPassVideos as jest.Mock).mockRejectedValue(new Error('boom'));
    show();
    expect(await screen.findByText('Couldn’t check whether these videos can be sold.')).toBeInTheDocument();
    expect(await videoRow(/First episode/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Actions for First episode' })).not.toBeInTheDocument();
    // Nobody knows who holds the pass: the promise is said, not a number.
    press('Add videos');
    expect(await screen.findByRole('dialog', { name: 'Add videos' })).toHaveTextContent('Once somebody holds the pass, a video that works stays in it.');
  });

  it('asks YouTube again and says what it answered', async () => {
    const warning = jest.spyOn(toast, 'warning');
    (checkCreatorPassVideo as jest.Mock).mockResolvedValue({ ...videos(), outcome: 'problem', message: 'YouTube answered: privacyStatus=private', video: { problem: 'youtube_private' } });
    show();
    await choose('Second episode', 'Check on YouTube');
    await waitFor(() => expect(warning).toHaveBeenCalledWith('This video is private on YouTube, so your customers can’t watch it. Set it to unlisted on YouTube.'));
    expect(checkCreatorPassVideo).toHaveBeenCalledWith('gold', 'v2');
  });

  it('never offers to remove a video people paid for', async () => {
    show();
    fireEvent.keyDown(await screen.findByRole('button', { name: 'Actions for First episode' }), { key: 'Enter' });
    await screen.findByRole('menuitem', { name: 'Check on YouTube' });
    expect(screen.queryByRole('menuitem', { name: 'Remove from pass' })).not.toBeInTheDocument();
  });

  it('removes a video for the exact number of holders that was agreed to', async () => {
    (removeCreatorPassVideo as jest.Mock)
      .mockRejectedValueOnce(refused(409, 'REMOVAL_CONFIRMATION_STALE', 'confirmBuyersWithAccess is stale', { buyersWithAccess: 22 }))
      .mockResolvedValue({ ...videos(), removedVideoId: 'v2' });
    show();
    await choose('Second episode', 'Remove from pass');
    const remove = await screen.findByRole('button', { name: 'Remove for 21 holders' });
    expect(remove).toBeDisabled();
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(remove);
    // The number moved: it is asked again, with nothing agreed to yet.
    const again = await screen.findByRole('button', { name: 'Remove for 22 holders' });
    expect(screen.getByText('The number of holders changed: 22 people hold this pass now. Check it, then confirm again.')).toBeInTheDocument();
    expect(screen.getByRole('checkbox')).not.toBeChecked();
    expect(again).toBeDisabled();
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(again);
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect((removeCreatorPassVideo as jest.Mock).mock.calls).toEqual([['gold', 'v2', 21], ['gold', 'v2', 22]]);
  });

  it('replaces a broken video instead of removing it', async () => {
    (replaceCreatorPassVideo as jest.Mock).mockResolvedValue(videos());
    show();
    await choose('Second episode', 'Remove from pass');
    fireEvent.click(await screen.findByRole('button', { name: 'Replace it instead' }));
    const sheet = await screen.findByRole('dialog', { name: 'Replace “Second episode”' });
    expect(screen.getAllByRole('dialog')).toHaveLength(1);
    fireEvent.click(await within(sheet).findByRole('checkbox', { name: /Third episode/ }));
    fireEvent.click(within(sheet).getByRole('checkbox', { name: /Fourth episode/ }));
    expect(within(sheet).getByRole('checkbox', { name: /Third episode/ })).not.toBeChecked();
    fireEvent.click(within(sheet).getByRole('button', { name: 'Replace video' }));
    await waitFor(() => expect(replaceCreatorPassVideo).toHaveBeenCalledWith('gold', 'v2', 'https://www.youtube.com/watch?v=ddddddddddd', 'Fourth episode'));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('adds several videos, and never sends again one that was added', async () => {
    (passApi.addVideoToPass as jest.Mock).mockResolvedValueOnce({}).mockRejectedValueOnce(refused(403, 'VIDEO_OWNERSHIP_VERIFICATION_FAILED', 'Unable to retrieve video metadata')).mockResolvedValue({});
    show();
    await screen.findByText('5 of 8');
    press('Add videos');
    const sheet = await screen.findByRole('dialog', { name: 'Add videos' });
    expect(sheet).toHaveTextContent('21 people hold this pass.');
    expect(await within(sheet).findByRole('checkbox', { name: /First episode/ })).toBeDisabled();
    fireEvent.click(within(sheet).getByRole('checkbox', { name: /Third episode/ }));
    fireEvent.click(within(sheet).getByRole('checkbox', { name: /Fourth episode/ }));
    fireEvent.click(within(sheet).getByRole('button', { name: 'Add description: Third episode' }));
    fireEvent.change(within(sheet).getByRole('textbox', { name: 'Description of Third episode' }), { target: { value: ' The third ' } });
    fireEvent.click(within(sheet).getByRole('button', { name: 'Add 2 videos' }));
    expect(await within(sheet).findByRole('alert')).toHaveTextContent('“Fourth episode” wasn’t added. YouTube couldn’t confirm this video. It must be unlisted, on the channel you connected.');
    fireEvent.click(within(sheet).getByRole('button', { name: 'Add 1 video' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect((passApi.addVideoToPass as jest.Mock).mock.calls.map(([, data]) => data.title)).toEqual(['Third episode', 'Fourth episode', 'Fourth episode']);
    expect((passApi.addVideoToPass as jest.Mock).mock.calls.map(([, data]) => data.description)).toEqual(['The third', undefined, undefined]);
  });

  it('adds a video by its link, whether YouTube is connected or not', async () => {
    mockYouTube.mockReturnValue({ status: 'unlinked' });
    (youtubeAuthApi.startOAuth as jest.Mock).mockRejectedValue(new Error('boom'));
    (youtubeApi.getVideoMetadata as jest.Mock).mockRejectedValue(new Error('boom'));
    show();
    await screen.findByText('5 of 8');
    press('Add videos');
    const sheet = await screen.findByRole('dialog', { name: 'Add videos' });
    fireEvent.click(within(sheet).getByRole('button', { name: 'Connect YouTube' }));
    expect(await within(sheet).findByRole('alert')).toHaveTextContent('Couldn’t open YouTube. Try again.');
    const link = within(sheet).getByRole('textbox', { name: 'YouTube link' });
    const paste = (value: string) => { fireEvent.change(link, { target: { value } }); fireEvent.click(within(sheet).getByRole('button', { name: 'Add link' })); };
    paste('https://example.com/video');
    expect(await within(sheet).findByText('This isn’t the link of a YouTube video.')).toBeInTheDocument();
    paste('https://youtu.be/aaaaaaaaaaa');
    expect(await within(sheet).findByText('This video is already in the pass.')).toBeInTheDocument();
    paste('https://youtu.be/eeeeeeeeeee');
    fireEvent.change(await within(sheet).findByRole('textbox', { name: 'Title of video 1' }), { target: { value: 'Bonus' } });
    fireEvent.click(within(sheet).getByRole('button', { name: 'Add 1 video' }));
    await waitFor(() => expect(passApi.addVideoToPass).toHaveBeenCalledWith('gold', { src_url: 'https://youtu.be/eeeeeeeeeee', title: 'Bonus' }));
  });

  it('offers to add the first video', async () => {
    (passApi.getPassDetails as jest.Mock).mockResolvedValue({ ...PASS, videos: [] });
    (getCreatorPassVideos as jest.Mock).mockResolvedValue(videos({ videos: [] }));
    show();
    expect(await screen.findByRole('heading', { name: 'No videos yet' })).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Add videos' })).toHaveLength(1);
  });
});
