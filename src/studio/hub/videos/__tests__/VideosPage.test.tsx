import React from 'react';
import { act, configure, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import VideosPage from '../VideosPage';
import { getChannelVideos } from '../../../../api/channel';
import { deleteVideo, getVideoById, retryVideoProcessing, updateVideo } from '../../../../api/video';
import { ErrorCode } from '../../../../types/error';
import { toast, Toaster } from '../../../ui';

const mockChannel = jest.fn();
const mockWorkspace = jest.fn();
const mockQueue = jest.fn();
const mockProcessing = jest.fn();
jest.mock('../../../../contexts/ChannelSelectionContext', () => ({ useChannelSelection: () => mockChannel() }));
jest.mock('../../../../contexts/DraftWorkspaceContext', () => ({ useDraftWorkspaceContext: () => mockWorkspace() }));
jest.mock('../../../../contexts/UploadQueueContext', () => ({ useUploadQueueContext: () => mockQueue() }));
jest.mock('../../../../hooks/useVideoProcessing', () => ({ useVideoProcessing: (ids: number[]) => mockProcessing(ids) }));
jest.mock('../../../../api/channel', () => ({ getChannelVideos: jest.fn() }));
jest.mock('../../../../api/video', () => ({ getVideoById: jest.fn(), updateVideo: jest.fn(), deleteVideo: jest.fn(), retryVideoProcessing: jest.fn() }));

const list = getChannelVideos as jest.Mock;
const update = updateVideo as jest.Mock;
const remove = deleteVideo as jest.Mock;
const retry = retryVideoProcessing as jest.Mock;

const CHANNEL = { id: 1, name: 'Nina Bold', handle: 'nina', description: '' };
const selection = (channel: object = CHANNEL) => ({ channels: [channel], selectedChannel: channel, isLoading: false, isError: false, retry: jest.fn() });
const video = (id: number, over: object = {}) => ({ id, channel_id: 1, title: `Video ${id}`, description: '', duration: 65, views_count: 10 * id, likes_count: id, is_public: true, status: 'processed', createdAt: '2025-03-04T10:00:00.000Z', ...over });
type Video = ReturnType<typeof video>;

/** What the server holds. The requests below read and change it. */
let stored: Video[];
let size: number;
const answer = (page: number, { search, visibility, status }: { search?: string; visibility?: string; status?: string }) => {
  const matching = stored.filter((one) => (!search || one.title.includes(search))
    && (!visibility || one.is_public === (visibility === 'public'))
    && (!status || one.status !== 'processed'));
  return { data: matching.slice((page - 1) * size, page * size), pagination: { total: matching.length, page, limit: size, totalPages: Math.ceil(matching.length / size) } };
};
/** An answer that comes when the test says so. */
const later = () => {
  let done!: (value?: unknown) => void;
  let fail!: (failure: unknown) => void;
  const promise = new Promise((resolve, reject) => { done = resolve; fail = reject; });
  return { promise, done, fail };
};

configure({ asyncUtilTimeout: 3000 });
let client: QueryClient;
let router: ReturnType<typeof createMemoryRouter>;
const show = (search = '') => {
  router = createMemoryRouter(
    [{ path: '/creator-hub/videos', element: <><VideosPage /><Toaster /></> }, { path: '*', element: <p>another page</p> }],
    { initialEntries: [`/creator-hub/videos${search}`] },
  );
  return render(<QueryClientProvider client={client}><RouterProvider router={router} /></QueryClientProvider>);
};
const rows = async () => within(await screen.findByRole('list', { name: 'Videos' })).getAllByRole('listitem');
const titles = () => within(screen.getByRole('list', { name: 'Videos' })).getAllByRole('listitem').map((row) => within(row).getAllByRole('button')[0].textContent);
const switchOf = (id: number) => screen.findByRole('switch', { name: `Public: Video ${id}` });
/** What the switch says, once the click has reached the page. */
const isPublic = (id: number, checked: boolean) => screen.findByRole('switch', { name: `Public: Video ${id}`, checked });
const tick = (name: string | RegExp) => fireEvent.click(screen.getByRole('checkbox', { name }));
const openMenu = async (name: string | RegExp) => {
  fireEvent.keyDown(await screen.findByRole('button', { name }), { key: 'Enter' });
  return screen.findByRole('menu');
};
const choose = async (menu: string | RegExp, item: string) => {
  await openMenu(menu);
  fireEvent.click(await screen.findByRole(/Filter/.test(String(menu)) ? 'menuitemradio' : 'menuitem', { name: item }));
};
const lastQuery = () => list.mock.calls[list.mock.calls.length - 1];
const search = () => router.state.location.search;
const refusal = { code: ErrorCode.NETWORK_ERROR, message: 'Network Error' };

beforeEach(() => {
  jest.clearAllMocks();
  window.innerWidth = 1280;
  toast.dismiss();
  size = 24;
  stored = [video(3), video(2, { is_public: false }), video(1)];
  mockChannel.mockReturnValue(selection());
  mockWorkspace.mockReturnValue(null);
  mockQueue.mockReturnValue({ entries: [] });
  mockProcessing.mockReturnValue({ processingVideos: {}, restart: jest.fn() });
  list.mockImplementation((_channel, page, query) => Promise.resolve(answer(page, query)));
  (getVideoById as jest.Mock).mockImplementation((id: string) => Promise.resolve(stored.find((one) => one.id === Number(id))));
  update.mockImplementation((id: string, form: FormData) => {
    stored = stored.map((one) => (one.id === Number(id) ? { ...one, is_public: form.get('is_public') === 'true' } : one));
    return Promise.resolve({ success: true, data: stored.find((one) => one.id === Number(id)) });
  });
  remove.mockImplementation((id: string) => {
    stored = stored.filter((one) => one.id !== Number(id));
    return Promise.resolve({ success: true });
  });
  retry.mockResolvedValue({ success: true, message: '' });
  client = new QueryClient();
  client.getQueryCache().subscribe(({ query }) => { query.options.retry = false; });
});
afterEach(() => { client.clear(); window.innerWidth = 1024; });

describe('the list', () => {
  it('shows the videos of the chosen channel, with the facts of each', async () => {
    show();
    const [first] = await rows();
    expect(titles()).toEqual(['Video 3', 'Video 2', 'Video 1']);
    expect(first).toHaveTextContent('30 views');
    expect(first).toHaveTextContent('3 likes');
    expect(first).toHaveTextContent('2025');
    expect(first).toHaveTextContent('Length 1:05');
    expect(screen.getByText('3 videos')).toBeInTheDocument();
    expect(await switchOf(3)).toBeChecked();
    expect(await switchOf(2)).not.toBeChecked();
    expect(list.mock.calls[0].slice(0, 3)).toEqual(['1', 1, { limit: 24, sort: 'newest' }]);
    expect(screen.getByRole('link', { name: 'Add videos' })).toHaveAttribute('href', '/creator-hub/uploads');
  });

  it('says nothing about a length nobody knows', async () => {
    stored = [video(1, { duration: 0 })];
    show();
    const [row] = await rows();
    expect(row).not.toHaveTextContent(/Length|0:00/);
  });

  it('without a video, only offers to add one', async () => {
    stored = [];
    show();
    expect(await screen.findByText('No videos yet')).toBeInTheDocument();
    expect(screen.queryByRole('searchbox')).not.toBeInTheDocument();
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: 'Add videos' })).toHaveLength(1);
  });

  it('says it could not be loaded, never that it is empty, and tries again', async () => {
    list.mockRejectedValueOnce(new Error('boom'));
    show();
    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(screen.queryByText('No videos yet')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await rows()).toHaveLength(3);
  });

  it('loads more on demand, and keeps what is there when that fails', async () => {
    size = 2;
    show();
    expect(await rows()).toHaveLength(2);
    expect(screen.getByText('3 videos')).toBeInTheDocument();
    list.mockRejectedValueOnce(new Error('boom'));
    fireEvent.click(screen.getByRole('button', { name: 'Show more' }));
    expect(await screen.findByText('Couldn’t load more videos.')).toBeInTheDocument();
    expect(await rows()).toHaveLength(2);
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    await waitFor(() => expect(titles()).toEqual(['Video 3', 'Video 2', 'Video 1']));
    expect(screen.queryByRole('button', { name: 'Show more' })).not.toBeInTheDocument();
  });

  it('shows a video once when a new one pushed it to the next page', async () => {
    size = 2;
    show();
    await rows();
    stored = [video(4), ...stored];
    fireEvent.click(screen.getByRole('button', { name: 'Show more' }));
    await waitFor(() => expect(titles()).toEqual(['Video 3', 'Video 2', 'Video 1']));
  });

  it('leads to the drafts, and straight to the only one', async () => {
    const draft = (id: string, publicationState = 'private') => ({ key: id, record: { draftId: id, server: { publicationState }, desired: { title: id } } });
    const activate = jest.fn();
    mockWorkspace.mockReturnValue({ activate, items: [draft('a b'), draft('c', 'published')] });
    const { unmount } = show();
    expect(await screen.findByRole('link', { name: '1 draft' })).toHaveAttribute('href', '/creator-hub/uploads/a%20b');
    expect(activate).toHaveBeenCalled();
    unmount();
    mockWorkspace.mockReturnValue({ activate, items: [draft('a'), draft('b')] });
    show();
    expect(await screen.findByRole('link', { name: '2 drafts' })).toHaveAttribute('href', '/creator-hub/uploads');
  });
});

describe('finding a video', () => {
  it('searches, filters and orders on the server, and keeps them in the address', async () => {
    show();
    await rows();
    fireEvent.change(screen.getByRole('searchbox', { name: 'Search videos' }), { target: { value: 'Video 2' } });
    await waitFor(() => expect(titles()).toEqual(['Video 2']));
    expect(lastQuery()[2]).toEqual({ limit: 24, sort: 'newest', search: 'Video 2' });
    await choose(/Filter and order/, 'Private');
    await waitFor(() => expect(lastQuery()[2]).toMatchObject({ visibility: 'private' }));
    await choose(/Filter and order/, 'Most viewed');
    await waitFor(() => expect(lastQuery()[2]).toMatchObject({ sort: 'most_viewed' }));
    expect(Object.fromEntries(new URLSearchParams(search()))).toEqual({ q: 'Video 2', visibility: 'private', sort: 'most_viewed' });
    expect(screen.getByRole('button', { name: /Filter and order/ })).toHaveTextContent('Private, most viewed');
  });

  it('opens on the filters of its address, and ignores one it does not know', async () => {
    show('?visibility=private&sort=sideways');
    expect(await rows()).toHaveLength(1);
    expect(lastQuery()[2]).toEqual({ limit: 24, sort: 'newest', visibility: 'private' });
  });

  it('asks for the videos in processing or failed by their state', async () => {
    stored = [video(5, { status: 'failed', is_public: false }), video(4)];
    show('?visibility=processing');
    expect(await rows()).toHaveLength(1);
    expect(lastQuery()[2]).toEqual({ limit: 24, sort: 'newest', status: 'processing' });
  });

  it('tells no match from no video, and goes back to all of them', async () => {
    show('?q=zzz&visibility=public');
    expect(await screen.findByText('No videos match')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Show all videos' }));
    expect(await rows()).toHaveLength(3);
    expect(search()).toBe('');
    await waitFor(() => expect(screen.getByRole('searchbox')).toHaveValue(''));
  });

  it('keeps the videos on screen while the new ones load', async () => {
    show();
    await rows();
    const reply = later();
    list.mockReturnValueOnce(reply.promise);
    await choose(/Filter and order/, 'Private');
    await waitFor(() => expect(screen.getByRole('list', { name: 'Videos' })).toHaveAttribute('aria-busy', 'true'));
    expect(titles()).toHaveLength(3);
    await act(async () => reply.done(answer(1, { visibility: 'private' })));
    await waitFor(() => expect(titles()).toEqual(['Video 2']));
  });
});

describe('who can see a video', () => {
  it('changes at once, tells the server, and can be taken back', async () => {
    const reply = later();
    update.mockReturnValueOnce(reply.promise);
    show();
    fireEvent.click(await switchOf(3));
    await isPublic(3, false);
    expect(update.mock.calls[0][0]).toBe('3');
    expect(Array.from((update.mock.calls[0][1] as FormData).entries())).toEqual([['is_public', 'false']]);
    await act(async () => reply.done({ success: true }));
    expect(await screen.findByText('“Video 3” is now private')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }));
    await waitFor(() => expect((update.mock.calls[1][1] as FormData).get('is_public')).toBe('true'));
    await isPublic(3, true);
  });

  it('goes back when the server refuses, says why, and offers to try again', async () => {
    update.mockRejectedValueOnce({ code: ErrorCode.VALIDATION_ERROR, message: 'This video is under review.' });
    show();
    fireEvent.click(await switchOf(3));
    expect(await screen.findByText('The visibility of “Video 3” couldn’t be changed. This video is under review.')).toBeInTheDocument();
    await isPublic(3, true);
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    await isPublic(3, false);
    expect(update).toHaveBeenCalledTimes(2);
  });

  it('keeps the last choice of two, whatever becomes of the first', async () => {
    const first = later();
    update.mockReturnValueOnce(first.promise);
    show();
    fireEvent.click(await switchOf(3));
    fireEvent.click(await isPublic(3, false));
    await isPublic(3, true);
    // One at a time: sent together, the older one could win on the server.
    expect(update).toHaveBeenCalledTimes(1);
    await act(async () => first.fail(refusal));
    await waitFor(() => expect(update).toHaveBeenCalledTimes(2));
    expect((update.mock.calls[1][1] as FormData).get('is_public')).toBe('true');
    expect(await switchOf(3)).toBeChecked();
    expect(screen.queryByText(/couldn’t be changed/)).not.toBeInTheDocument();
  });

  it('takes a video out of the filter it no longer matches, and brings it back when that is refused', async () => {
    const reply = later();
    update.mockReturnValueOnce(reply.promise);
    show('?visibility=public');
    fireEvent.click(await switchOf(3));
    await waitFor(() => expect(titles()).toEqual(['Video 1']));
    await act(async () => reply.fail(refusal));
    await waitFor(() => expect(titles()).toEqual(['Video 3', 'Video 1']));
  });

  it('Undo brings a video back to the filter it left', async () => {
    show('?visibility=public');
    fireEvent.click(await switchOf(3));
    await waitFor(() => expect(titles()).toEqual(['Video 1']));
    fireEvent.click(await screen.findByRole('button', { name: 'Undo' }));
    await waitFor(() => expect(titles()).toEqual(['Video 3', 'Video 1']));
  });

  it('cannot make public what nobody could watch, but can make it private', async () => {
    stored = [video(5, { status: 'processing', is_public: false }), video(4, { status: 'processing' })];
    show();
    expect(await switchOf(5)).toBeDisabled();
    expect(await switchOf(4)).toBeEnabled();
  });

  it('publishes a draft from the draft, the server refuses it from here', async () => {
    stored = [video(6, { is_public: false, creator_draft_id: 'd-1' }), video(5, { creator_draft_id: 'd-2' })];
    show();
    expect(await screen.findByRole('link', { name: 'Open the draft of Video 6' })).toHaveAttribute('href', '/creator-hub/uploads/d-1');
    expect(screen.queryByRole('switch', { name: 'Public: Video 6' })).not.toBeInTheDocument();
    expect((await rows())[0]).toHaveTextContent('Draft');
    // Private again, it is a draft: Undo would be refused.
    fireEvent.click(await switchOf(5));
    expect(await screen.findByText('“Video 5” is now private')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Undo' })).not.toBeInTheDocument();
  });
});

describe('the menu of a video', () => {
  const write = jest.fn();
  const windowOpen = window.open;
  beforeEach(() => { write.mockResolvedValue(undefined); Object.assign(navigator, { clipboard: { writeText: write } }); window.open = jest.fn(); });
  afterEach(() => { window.open = windowOpen; });

  it('views it, and copies its link', async () => {
    show();
    await choose('More for Video 3', 'View video');
    expect(window.open).toHaveBeenCalledWith('/video/3', '_blank', 'noopener');
    await choose('More for Video 3', 'Copy link');
    expect(await screen.findByText('Link copied')).toBeInTheDocument();
    expect(write).toHaveBeenCalledWith(`${window.location.origin}/video/3`);
    await choose('More for Video 2', 'Copy link');
    expect(await screen.findByText('Link copied. Only you can open it until the video is public.')).toBeInTheDocument();
  });

  it('says so when the browser refuses the copy', async () => {
    write.mockRejectedValue(new Error('denied'));
    show();
    await choose('More for Video 3', 'Copy link');
    expect(await screen.findByText(/Your browser blocked the copy/)).toBeInTheDocument();
  });

  it('deletes it once confirmed', async () => {
    show();
    await choose('More for Video 3', 'Delete video');
    const question = await screen.findByRole('dialog', { name: 'Delete this video?' });
    expect(question).toHaveTextContent('Video 3');
    expect(remove).not.toHaveBeenCalled();
    fireEvent.click(within(question).getByRole('button', { name: 'Delete video' }));
    await waitFor(() => expect(titles()).toEqual(['Video 2', 'Video 1']));
    expect(remove.mock.calls.map(([id]) => id)).toEqual(['3']);
    expect(await screen.findByText('Video deleted')).toBeInTheDocument();
    expect(screen.getByText('2 videos')).toBeInTheDocument();
  });

  it('keeps the question open when the deletion fails', async () => {
    remove.mockRejectedValueOnce(refusal);
    show();
    await choose('More for Video 3', 'Delete video');
    fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Delete video' }));
    expect(await within(await screen.findByRole('dialog')).findByRole('alert')).toHaveTextContent('The video couldn’t be deleted.');
    expect(stored).toHaveLength(3);
  });

  it('counts a video deleted elsewhere as deleted', async () => {
    remove.mockImplementationOnce(() => { stored = stored.filter(({ id }) => id !== 3); return Promise.reject({ code: ErrorCode.NOT_FOUND, message: 'x' }); });
    show();
    await choose('More for Video 3', 'Delete video');
    fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Delete video' }));
    await waitFor(() => expect(titles()).toEqual(['Video 2', 'Video 1']));
  });

  it('on a phone, holds the visibility too, which the row then says', async () => {
    window.innerWidth = 375;
    show();
    const [, second] = await rows();
    expect(screen.queryByRole('switch')).not.toBeInTheDocument();
    expect(second).toHaveTextContent('Private');
    await choose('More for Video 2', 'Make public');
    await waitFor(() => expect((update.mock.calls[0][1] as FormData).get('is_public')).toBe('true'));
  });
});

describe('several videos', () => {
  it('selects all that are loaded, then none', async () => {
    show();
    await rows();
    tick('Select Video 1');
    expect(screen.getByRole('checkbox', { name: 'Select these 3 videos' })).toBePartiallyChecked();
    expect(screen.getByRole('status')).toHaveTextContent('1 selected');
    tick('Select these 3 videos');
    expect(screen.getByRole('checkbox', { name: 'Select Video 2' })).toBeChecked();
    expect(screen.getByRole('status')).toHaveTextContent('3 selected');
    fireEvent.click(screen.getByRole('button', { name: 'Clear selection' }));
    expect(screen.getByRole('status')).toHaveTextContent('3 videos');
  });

  it('starts again from none under another filter', async () => {
    show();
    await rows();
    tick('Select Video 1');
    await choose(/Filter and order/, 'Public');
    await waitFor(() => expect(titles()).toEqual(['Video 3', 'Video 1']));
    expect(screen.getByRole('checkbox', { name: 'Select Video 1' })).not.toBeChecked();
  });

  it('makes them public, and names those that could not be', async () => {
    stored = [video(6, { is_public: false }), video(5, { is_public: false, status: 'processing' }), video(4, { is_public: false, creator_draft_id: 'd' }), video(3, { is_public: false })];
    update.mockImplementation((id: string) => (id === '3' ? Promise.reject(refusal) : Promise.resolve({ success: true })));
    show();
    await rows();
    tick('Select these 4 videos');
    fireEvent.click(screen.getByRole('button', { name: 'Make public' }));
    expect(await screen.findByText('1 video is now public. 1 video couldn’t be changed and is still selected. 1 video isn’t ready yet. 1 is a draft: publish from the draft.')).toBeInTheDocument();
    expect(update.mock.calls.map(([id]) => id).sort()).toEqual(['3', '6']);
    expect(screen.getByRole('status')).toHaveTextContent('1 selected');
    expect(screen.getByRole('checkbox', { name: 'Select Video 3' })).toBeChecked();
  });

  it('makes private what is still in processing', async () => {
    stored = [video(5, { status: 'processing' }), video(4)];
    show();
    await rows();
    tick('Select these 2 videos');
    fireEvent.click(screen.getByRole('button', { name: 'Make private' }));
    expect(await screen.findByText('2 videos are now private.')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('2 videos');
  });

  it('deletes them, and asks again only about those that are still there', async () => {
    remove.mockImplementationOnce(() => Promise.reject(refusal));
    show();
    await rows();
    tick('Select these 3 videos');
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    fireEvent.click(within(await screen.findByRole('dialog', { name: 'Delete 3 videos?' })).getByRole('button', { name: 'Delete 3 videos' }));
    const again = await screen.findByRole('dialog', { name: 'Delete this video?' });
    expect(await within(again).findByRole('alert')).toHaveTextContent('1 of 3 videos couldn’t be deleted. Try again.');
    fireEvent.click(within(again).getByRole('button', { name: 'Delete video' }));
    expect(await screen.findByText('No videos yet')).toBeInTheDocument();
    expect(remove.mock.calls.map(([id]) => id)).toEqual(['3', '2', '1', '3']);
  });

  it('never deletes what a filter hides', async () => {
    show('?visibility=public');
    await rows();
    tick('Select these 2 videos');
    // Made private from its row, it leaves the list: it is no longer selected either.
    fireEvent.click(await switchOf(3));
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('1 selected'));
  });

  it('on a phone, puts the actions in one menu', async () => {
    window.innerWidth = 375;
    show();
    await rows();
    tick('Select Video 3');
    await choose('Actions', 'Make private');
    await waitFor(() => expect(update).toHaveBeenCalledTimes(1));
  });
});

describe('processing', () => {
  const news = (rowsById: object, restart = jest.fn()) => { mockProcessing.mockReturnValue({ processingVideos: rowsById, restart }); return restart; };

  it('follows the videos that are not ready, and says what is being done', async () => {
    stored = [video(5, { status: 'processing', is_public: false }), video(4, { status: 'failed', is_public: false }), video(3)];
    news({ 5: { id: 5, status: 'processing', renditions: [{ quality: '720p', state: 'in_progress' }] } });
    show();
    const [first] = await rows();
    expect(first).toHaveTextContent('Processing');
    expect(first).toHaveTextContent('Making the 720p version');
    expect(first).not.toHaveTextContent(/views|%/);
    expect(mockProcessing).toHaveBeenLastCalledWith([5, 4]);
  });

  it('shows a video as ready as soon as it is, and says it once', async () => {
    stored = [video(5, { status: 'processing', is_public: false }), video(3)];
    show();
    expect(await switchOf(5)).toBeDisabled();
    news({ 5: { id: 5, status: 'processed', renditions: [] } });
    // Any change on the page draws it again, as the hook does when news arrives.
    tick('Select Video 3');
    expect(await screen.findByText('“Video 5” is ready')).toBeInTheDocument();
    expect(await switchOf(5)).toBeEnabled();
    tick('Select Video 3');
    expect(screen.getAllByText('“Video 5” is ready')).toHaveLength(1);
  });

  it('takes a video that is ready out of "Processing or failed"', async () => {
    stored = [video(5, { status: 'processing', is_public: false }), video(4, { status: 'processing', is_public: false })];
    news({ 5: { id: 5, status: 'processed', renditions: [] } });
    show('?visibility=processing');
    await waitFor(() => expect(titles()).toEqual(['Video 4']));
  });

  it('says why it failed, and starts it again', async () => {
    stored = [video(5, { status: 'failed', is_public: false })];
    const restart = news({ 5: { id: 5, status: 'failed', renditions: [], error: { code: 'X', message: '{"err":"ffmpeg exited 1"}' } } });
    show();
    const [row] = await rows();
    expect(row).toHaveTextContent('Failed');
    expect(row).toHaveTextContent('This video couldn’t be processed.');
    expect(row).not.toHaveTextContent('ffmpeg');
    fireEvent.click(screen.getByRole('button', { name: 'Retry processing Video 5' }));
    expect(await screen.findByText('Processing started again')).toBeInTheDocument();
    expect(retry).toHaveBeenCalledWith(5);
    expect(restart).toHaveBeenCalledWith([5]);
  });

  it('says when it could not be started again', async () => {
    stored = [video(5, { status: 'failed', is_public: false })];
    retry.mockRejectedValue(new Error('boom'));
    show();
    fireEvent.click(await screen.findByRole('button', { name: 'Retry processing Video 5' }));
    expect(await screen.findByText(/Processing couldn’t be started again/)).toBeInTheDocument();
    expect((await rows())[0]).toHaveTextContent('Failed');
  });
});
