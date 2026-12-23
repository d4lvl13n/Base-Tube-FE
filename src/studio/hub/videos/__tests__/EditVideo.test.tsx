import React from 'react';
import { act, configure, createEvent, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import VideosPage from '../VideosPage';
import { getChannelVideos } from '../../../../api/channel';
import { deleteVideo, getVideoById, updateVideo } from '../../../../api/video';
import { ErrorCode } from '../../../../types/error';
import { toast, Toaster } from '../../../ui';

const mockQueue = jest.fn();
const mockProcessing = jest.fn();
const mockChannel = { id: 1, name: 'Nina Bold', handle: 'nina', description: '' };
jest.mock('../../../../contexts/ChannelSelectionContext', () => ({ useChannelSelection: () => ({ channels: [mockChannel], selectedChannel: mockChannel, isLoading: false, isError: false, retry: () => undefined }) }));
jest.mock('../../../../contexts/DraftWorkspaceContext', () => ({ useDraftWorkspaceContext: () => null }));
jest.mock('../../../../contexts/UploadQueueContext', () => ({ useUploadQueueContext: () => mockQueue() }));
jest.mock('../../../../hooks/useVideoProcessing', () => ({ useVideoProcessing: () => mockProcessing() }));
jest.mock('../../../../api/channel', () => ({ getChannelVideos: jest.fn() }));
jest.mock('../../../../api/video', () => ({ getVideoById: jest.fn(), updateVideo: jest.fn(), deleteVideo: jest.fn(), retryVideoProcessing: jest.fn() }));
// Both have tests of their own: here, only what comes back from them.
jest.mock('../../assist/CreateThumbnail', () => ({ CreateThumbnail: ({ onUse, onBack }: { onUse: (url: string) => void; onBack: () => void }) => <button onClick={() => { onUse('https://ai.test/new.png'); onBack(); }}>use the created one</button> }));
jest.mock('../../assist/WriteDescription', () => ({ WriteDescription: ({ onUse, onBack }: { onUse: (text: object) => void; onBack: () => void }) => <button onClick={() => { onUse({ title: 'Written title', description: '<p>Written text</p>' }); onBack(); }}>use the written one</button> }));

const list = getChannelVideos as jest.Mock;
const one = getVideoById as jest.Mock;
const update = updateVideo as jest.Mock;
const remove = deleteVideo as jest.Mock;

const video = (id: number, over: object = {}) => ({ id, channel_id: 1, title: `Video ${id}`, description: '<p>About it</p>', duration: 65, views_count: 10, likes_count: 1, is_public: true, status: 'processed', createdAt: '2025-03-04T10:00:00.000Z', thumbnail_url: `https://img.test/${id}.webp`, ...over });
let stored: ReturnType<typeof video>[];
const refusal = { code: ErrorCode.NETWORK_ERROR, message: 'Network Error' };
const png = (bytes = 10, type = 'image/png') => new File([new Uint8Array(bytes)], 'cover.png', { type });

configure({ asyncUtilTimeout: 3000 });
let client: QueryClient;
let router: ReturnType<typeof createMemoryRouter>;
const show = (search = '?highlight=3', before: string[] = []) => {
  router = createMemoryRouter(
    [{ path: '/creator-hub/videos', element: <><VideosPage /><Toaster /></> }, { path: '*', element: <p>the dashboard</p> }],
    { initialEntries: [...before, `/creator-hub/videos${search}`] },
  );
  return render(<QueryClientProvider client={client}><RouterProvider router={router} /></QueryClientProvider>);
};
const search = () => router.state.location.search;
const panel = (name = 'Video 3') => screen.findByRole('dialog', { name });
const gone = () => waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
const titleField = () => screen.findByRole('textbox', { name: 'Title' });
const type = async (value: string) => fireEvent.change(await titleField(), { target: { value } });
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const save = () => screen.getByRole('button', { name: 'Save changes' });
const sent = (call = 0) => Object.fromEntries(Array.from((update.mock.calls[call][1] as FormData).entries()));

beforeEach(() => {
  jest.clearAllMocks();
  toast.dismiss();
  stored = [video(3), video(2, { is_public: false }), video(1)];
  mockQueue.mockReturnValue({ entries: [] });
  mockProcessing.mockReturnValue({ processingVideos: {}, restart: jest.fn() });
  list.mockImplementation(() => Promise.resolve({ data: stored.slice(0, 3), pagination: { total: stored.length, page: 1, limit: 24, totalPages: 1 } }));
  one.mockImplementation((id: string) => Promise.resolve({ ...stored.find((each) => each.id === Number(id)), video_url: `https://files.test/${id}.mp4` }));
  update.mockImplementation((id: string, form: FormData) => {
    const texts = Object.fromEntries(['title', 'description'].filter((key) => form.has(key)).map((key) => [key, form.get(key)]));
    stored = stored.map((each) => (each.id === Number(id) ? { ...each, ...texts, ...(form.has('is_public') && { is_public: form.get('is_public') === 'true' }) } : each));
    return Promise.resolve({ success: true, data: stored.find((each) => each.id === Number(id)) });
  });
  remove.mockImplementation((id: string) => { stored = stored.filter((each) => each.id !== Number(id)); return Promise.resolve({ success: true }); });
  URL.createObjectURL = jest.fn(() => 'blob:new');
  URL.revokeObjectURL = jest.fn();
  // The editor measures the text to place the cursor; there is no layout here.
  Range.prototype.getClientRects = () => ({ length: 0, item: () => null, [Symbol.iterator]: [][Symbol.iterator] }) as unknown as DOMRectList;
  Range.prototype.getBoundingClientRect = () => ({ x: 0, y: 0, top: 0, left: 0, right: 0, bottom: 0, width: 0, height: 0 }) as DOMRect;
  client = new QueryClient();
  client.getQueryCache().subscribe(({ query }) => { query.options.retry = false; });
});
afterEach(() => client.clear());

describe('opening a video', () => {
  it('opens from its row, keeps the filters, and Back closes it', async () => {
    show('?visibility=public');
    fireEvent.click(await screen.findByRole('button', { name: 'Video 3' }));
    await panel();
    expect(Object.fromEntries(new URLSearchParams(search()))).toEqual({ visibility: 'public', highlight: '3' });
    await act(async () => { await router.navigate(-1); });
    await gone();
    expect(search()).toBe('?visibility=public');
  });

  it('opens the video another page links to', async () => {
    show();
    const open = await panel();
    expect(within(open).getByRole('textbox', { name: 'Title' })).toHaveValue('Video 3');
    expect(await within(open).findByRole('textbox', { name: 'Description' })).toHaveTextContent('About it');
    press('Close');
    await gone();
    expect(search()).toBe('');
    // The keyboard goes on from the row, not from the top of the page.
    await waitFor(() => expect(screen.getByRole('button', { name: 'Video 3' })).toHaveFocus());
  });

  it('opens a video the list has not loaded yet', async () => {
    stored = [...stored, video(77)];
    show('?highlight=77');
    expect(await panel('Video 77')).toBeInTheDocument();
    expect(await titleField()).toHaveValue('Video 77');
  });

  it('never opens the video of another channel', async () => {
    stored = [...stored, video(77, { channel_id: 9 })];
    show('?highlight=77');
    expect(await within(await panel('Video')).findByText(/This video isn’t on this channel/)).toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: 'Title' })).not.toBeInTheDocument();
  });

  it('says it could not be loaded, and tries again', async () => {
    stored = [...stored, video(77)];
    one.mockRejectedValueOnce(new Error('boom'));
    show('?highlight=77');
    expect(await screen.findByText('Couldn’t load this video.')).toBeInTheDocument();
    press('Retry');
    expect(await titleField()).toHaveValue('Video 77');
  });

  it('opens an upload once it has become a video', async () => {
    const upload = { uploadId: 'up-1', localId: 'l-1', videoId: null as number | null };
    mockQueue.mockReturnValue({ entries: [upload] });
    show('?highlight=up-1');
    fireEvent.click(await screen.findByRole('checkbox', { name: 'Select Video 1' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    stored = [video(8), ...stored.slice(0, 2)];
    mockQueue.mockReturnValue({ entries: [{ ...upload, videoId: 8 }] });
    // Any change on the page draws it again, as the queue does when news arrives.
    fireEvent.click(screen.getByRole('checkbox', { name: 'Select Video 1' }));
    await panel('Video 8');
    expect(search()).toBe('?highlight=8');
  });
});

describe('watching it', () => {
  it('shows the thumbnail, and plays only when asked', async () => {
    show();
    await panel();
    fireEvent.click(await screen.findByRole('button', { name: 'Play video' }));
    expect(screen.getByLabelText('Video')).toHaveAttribute('src', 'https://files.test/3.mp4');
  });

  it('does not offer to play what has no file yet', async () => {
    stored = [video(3, { status: 'processing', is_public: false })];
    one.mockResolvedValue(stored[0]);
    show();
    expect(await panel()).toHaveTextContent('Processing');
    await waitFor(() => expect(one).toHaveBeenCalled());
    expect(screen.queryByRole('button', { name: 'Play video' })).not.toBeInTheDocument();
    expect(within(await panel()).getByRole('switch', { name: 'Public' })).toBeDisabled();
    expect(screen.queryByRole('link', { name: 'View video' })).not.toBeInTheDocument();
  });

  it('says so when the file cannot be read or played', async () => {
    show();
    fireEvent.click(await screen.findByRole('button', { name: 'Play video' }));
    fireEvent.error(screen.getByLabelText('Video'));
    expect(await screen.findByText('The preview couldn’t be loaded.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Play video' })).toBeInTheDocument();
  });

  it('changes who can see it at once, without saving', async () => {
    show();
    fireEvent.click(within(await panel()).getByRole('switch', { name: 'Public' }));
    await waitFor(() => expect(within(screen.getByRole('dialog')).getByRole('switch', { name: 'Public' })).not.toBeChecked());
    expect(sent()).toEqual({ is_public: 'false' });
    expect(save()).toBeDisabled();
  });

  it('stays open when the change takes it out of the filter', async () => {
    list.mockImplementation((_channel, _page, { visibility }) => {
      const data = stored.filter(({ is_public: isPublic }) => !visibility || isPublic === (visibility === 'public'));
      return Promise.resolve({ data, pagination: { total: data.length, page: 1, limit: 24, totalPages: 1 } });
    });
    show('?visibility=public&highlight=3');
    fireEvent.click(within(await panel()).getByRole('switch', { name: 'Public' }));
    await waitFor(() => expect(screen.queryByRole('switch', { name: 'Public: Video 3', hidden: true })).not.toBeInTheDocument());
    expect(await within(await panel()).findByRole('switch', { name: 'Public', checked: false })).toBeInTheDocument();
  });
});

describe('changing it', () => {
  it('sends only what changed, once something has', async () => {
    show();
    await titleField();
    expect(save()).toBeDisabled();
    await type('  Better title ');
    fireEvent.click(save());
    await gone();
    expect(update.mock.calls[0][0]).toBe('3');
    expect(sent()).toEqual({ title: 'Better title' });
    expect(await screen.findByRole('button', { name: 'Better title' })).toBeInTheDocument();
    expect(await screen.findAllByText('Saved')).toHaveLength(1);
  });

  it('has nothing to save when a change is taken back', async () => {
    show();
    await type('Other');
    expect(save()).toBeEnabled();
    await type('Video 3');
    expect(save()).toBeDisabled();
  });

  it('keeps what was typed when saving fails, and says so in the panel', async () => {
    update.mockRejectedValueOnce(refusal);
    show();
    await type('Better title');
    fireEvent.click(save());
    expect(await within(await panel()).findByRole('alert')).toHaveTextContent('Your changes couldn’t be saved.');
    expect(await titleField()).toHaveValue('Better title');
    expect(screen.queryByText('Saved')).not.toBeInTheDocument();
    fireEvent.click(save());
    await gone();
    expect(sent(1)).toEqual({ title: 'Better title' });
  });

  it('does not save without a title', async () => {
    show();
    await type(' ');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    fireEvent.click(save());
    expect(await screen.findByRole('alert')).toHaveTextContent('Give the video a title.');
    expect(update).not.toHaveBeenCalled();
  });

  it.each([['Cmd', { metaKey: true }], ['Ctrl', { ctrlKey: true }]])('saves on %s+S, and never lets the browser save its page', async (_name, keys) => {
    show();
    const field = await titleField();
    const early = createEvent.keyDown(field, { key: 's', ...keys });
    fireEvent(field, early);
    expect(early.defaultPrevented).toBe(true);
    expect(update).not.toHaveBeenCalled();
    await type('Better title');
    fireEvent.keyDown(field, { key: 's', ...keys });
    await gone();
    expect(update).toHaveBeenCalledTimes(1);
  });

  it('takes the text written with AI, and leaves it to the creator to save', async () => {
    show();
    await titleField();
    fireEvent.click(await screen.findByRole('button', { name: 'Write with AI' }));
    fireEvent.click(await screen.findByRole('button', { name: 'use the written one' }));
    expect(await titleField()).toHaveValue('Written title');
    expect(update).not.toHaveBeenCalled();
    fireEvent.click(save());
    await gone();
    expect(sent()).toEqual({ title: 'Written title', description: '<p>Written text</p>' });
  });
});

describe('its thumbnail', () => {
  const choose = async (file: File) => fireEvent.change(await screen.findByLabelText('Thumbnail'), { target: { files: [file] } });

  it('sends the chosen image, or keeps the current one', async () => {
    show();
    await choose(png());
    fireEvent.click(await screen.findByRole('button', { name: 'Keep the current thumbnail' }));
    expect(save()).toBeDisabled();
    await choose(png());
    await waitFor(() => expect(save()).toBeEnabled());
    fireEvent.click(save());
    await gone();
    expect(Object.keys(sent())).toEqual(['thumbnail']);
    expect(sent().thumbnail).toMatchObject({ name: 'thumbnail.png', type: 'image/png' });
  });

  it('says at once what the server would refuse', async () => {
    show();
    await choose(png(10, 'image/gif'));
    expect(await screen.findByText('Choose a JPG, PNG or WebP image.')).toBeInTheDocument();
    // This browser cannot make it smaller.
    await choose(png(3 * 1024 * 1024 + 1));
    expect(await screen.findByText('This image is over 3 MB. Choose a smaller one.')).toBeInTheDocument();
    expect(save()).toBeDisabled();
  });

  it('takes the one created with AI, and says when it is lost', async () => {
    const fetched = jest.spyOn(global, 'fetch').mockResolvedValueOnce({ ok: false, status: 403 } as Response);
    show();
    const create = async () => {
      fireEvent.click(await screen.findByRole('button', { name: 'Create with AI' }));
      fireEvent.click(await screen.findByRole('button', { name: 'use the created one' }));
    };
    await create();
    expect(await screen.findByText(/This thumbnail couldn’t be added/)).toBeInTheDocument();
    fetched.mockResolvedValueOnce({ ok: true, blob: () => Promise.resolve(new Blob(['x'], { type: 'image/png' })) } as Response);
    await create();
    expect(await screen.findByRole('button', { name: 'Keep the current thumbnail' })).toBeInTheDocument();
    expect(fetched).toHaveBeenCalledWith('https://ai.test/new.png');
    fetched.mockRestore();
  });

  it('is chosen in the draft for a video made from one', async () => {
    stored = [video(3, { is_public: false, creator_draft_id: 'd-1' })];
    show();
    const open = await panel();
    expect(within(open).getByRole('link', { name: 'Open draft' })).toHaveAttribute('href', '/creator-hub/uploads/d-1');
    expect(within(open).queryByLabelText('Thumbnail')).not.toBeInTheDocument();
    expect(within(open).queryByRole('switch')).not.toBeInTheDocument();
  });
});

describe('leaving with changes', () => {
  it('asks inside the panel, and goes back to the form', async () => {
    show();
    await type('Better title');
    press('Close');
    expect(await screen.findByRole('heading', { name: 'Save your changes?' })).toBeInTheDocument();
    expect(screen.getAllByRole('dialog')).toHaveLength(1);
    press('Back');
    expect(await titleField()).toHaveValue('Better title');
  });

  it('discards them', async () => {
    show();
    await type('Better title');
    fireEvent.keyDown(await titleField(), { key: 'Escape' });
    await screen.findByRole('heading', { name: 'Save your changes?' });
    // Escape closes the question first, then the panel.
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('heading', { name: 'Save your changes?' })).not.toBeInTheDocument());
    press('Close');
    fireEvent.click(await screen.findByRole('button', { name: 'Discard changes' }));
    await gone();
    expect(update).not.toHaveBeenCalled();
    // Opened again, it starts from the saved video.
    fireEvent.click(screen.getByRole('button', { name: 'Video 3' }));
    expect(await titleField()).toHaveValue('Video 3');
  });

  it('saves them on the way out', async () => {
    show();
    await type('Better title');
    press('Close');
    await screen.findByRole('heading', { name: 'Save your changes?' });
    fireEvent.click(save());
    await gone();
    expect(sent()).toEqual({ title: 'Better title' });
  });

  it('holds the browser’s Back too', async () => {
    show('');
    fireEvent.click(await screen.findByRole('button', { name: 'Video 3' }));
    await type('Better title');
    await act(async () => { await router.navigate(-1); });
    expect(await screen.findByRole('heading', { name: 'Save your changes?' })).toBeInTheDocument();
    expect(search()).toBe('?highlight=3');
    press('Discard changes');
    await gone();
    expect(search()).toBe('');
  });

  it('lets the browser ask before the tab is closed, only when something would be lost', async () => {
    show();
    const closeTab = () => { const event = new Event('beforeunload', { cancelable: true }); window.dispatchEvent(event); return event.defaultPrevented; };
    await titleField();
    expect(closeTab()).toBe(false);
    await type('Better title');
    expect(closeTab()).toBe(true);
    await type('Video 3');
    expect(closeTab()).toBe(false);
  });

  it('does not ask when nothing changed', async () => {
    show();
    await titleField();
    press('Close');
    await gone();
  });
});

describe('deleting it', () => {
  it('asks inside the panel, then closes it', async () => {
    show();
    await titleField();
    press('Delete video');
    expect(await screen.findByRole('heading', { name: 'Delete this video?' })).toBeInTheDocument();
    expect(remove).not.toHaveBeenCalled();
    press('Delete video');
    await gone();
    expect(remove.mock.calls.map(([id]) => id)).toEqual(['3']);
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Video 3' })).not.toBeInTheDocument());
    expect(search()).toBe('');
  });

  it('stays open when that fails', async () => {
    remove.mockRejectedValueOnce(refusal);
    show();
    await titleField();
    press('Delete video');
    await screen.findByRole('heading', { name: 'Delete this video?' });
    press('Delete video');
    expect(await within(await panel()).findByRole('alert')).toHaveTextContent('The video couldn’t be deleted.');
    expect(screen.getByRole('heading', { name: 'Delete this video?' })).toBeInTheDocument();
  });
});
