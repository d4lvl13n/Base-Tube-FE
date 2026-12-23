import React from 'react';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import type { DraftWorkspaceApi } from '../../../../hooks/useDraftWorkspace';
import type { UploadQueueApi } from '../../../../hooks/useUploadQueue';
import { draft, entry, file, queue, server, workspace } from '../../../../tests/fixtures/uploadDrafts';
import { toast } from '../../../ui';
import UploadsPage from '../UploadsPage';

const mockWorkspace = jest.fn();
const mockQueue = jest.fn();
const mockSelection = jest.fn();
const mockSignIn = jest.fn();
jest.mock('../../../../contexts/DraftWorkspaceContext', () => ({ useDraftWorkspaceContext: () => mockWorkspace() }));
jest.mock('../../../../contexts/UploadQueueContext', () => ({
  useUploadQueueContext: () => mockQueue(),
  useUploadSession: () => ({ requestSignIn: mockSignIn }),
  useOptionalUploadSession: () => ({ requestSignIn: mockSignIn }),
}));
jest.mock('../../../../contexts/ChannelSelectionContext', () => ({ useChannelSelection: () => mockSelection() }));
// The open draft has its own tests.
jest.mock('../DraftEditor', () => ({
  DraftEditor: ({ draft: open, onDelete }: { draft: { record: { desired: { title: string } } }; onDelete: () => void }) => (
    <section aria-label={`Editor of ${open.record.desired.title}`}><button type="button" onClick={onDelete}>Delete from the editor</button></section>
  ),
}));

const CHANNEL = { id: 1, name: 'Base Tube' };
const SECOND = { id: 2, name: 'Second channel' };
const selection = (over: object = {}) => ({ channels: [CHANNEL], selectedChannel: CHANNEL, selectedChannelId: '1', setSelectedChannelId: jest.fn(), isLoading: false, isError: false, retry: jest.fn(), ...over });
const named = (key: string, title: string, over: object = {}) => draft({ key, record: { draftId: `id-${key}`, desired: { title, description: null, tags: null }, server: server({ id: `id-${key}` }), ...over } });
const TWO = [named('a', 'Beach day'), named('b', 'City walk')];

const Address = () => <output aria-label="address">{useLocation().pathname}</output>;
const address = () => screen.getByLabelText('address').textContent;
const ui = (at: string) => (
  <MemoryRouter initialEntries={[at]}>
    <Address />
    <Routes>
      <Route path="/creator-hub/uploads" element={<UploadsPage />} />
      <Route path="/creator-hub/uploads/:draftId" element={<UploadsPage />} />
      <Route path="*" element={null} />
    </Routes>
  </MemoryRouter>
);
interface Setup { at?: string; workspace?: Partial<DraftWorkspaceApi> | null; queue?: Partial<UploadQueueApi>; selection?: object; width?: number }
function show({ at = '/creator-hub/uploads', workspace: drafts = {}, queue: uploads = {}, selection: channels = {}, width = 1440 }: Setup = {}) {
  Object.defineProperty(window, 'innerWidth', { configurable: true, writable: true, value: width });
  let api = drafts && workspace(drafts);
  const uploadQueue = queue(uploads);
  mockWorkspace.mockImplementation(() => api);
  mockQueue.mockReturnValue(uploadQueue);
  mockSelection.mockReturnValue(selection(channels));
  const view = render(ui(at));
  return {
    api: () => api!,
    queue: uploadQueue,
    /** The workspace changed: a file was added, a draft is gone. */
    change: (next: Partial<DraftWorkspaceApi>) => { api = { ...api!, ...next }; view.rerender(ui(at)); },
  };
}
const drafts = () => screen.queryByRole('list', { name: 'Your drafts' });
const chooseFiles = (files: File[], label = 'Add videos') => fireEvent.change(screen.getByLabelText(label, { selector: 'input' }), { target: { files } });

beforeEach(() => {
  jest.clearAllMocks();
  jest.spyOn(toast, 'success').mockImplementation(() => 1);
});

describe('before the first video', () => {
  it('is one place to drop or choose files, with its limits', () => {
    const { api } = show();
    expect(screen.getByRole('heading', { level: 1, name: 'Add videos' })).toBeInTheDocument();
    expect(screen.getByText('Drop your videos here')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Choose files' })).toBeInTheDocument();
    expect(screen.getByText('MP4, MOV or AVI, up to 2 GB each')).toBeInTheDocument();
    expect(drafts()).not.toBeInTheDocument();
    expect(api().activate).toHaveBeenCalled();
  });

  it('asks for a channel first when there is none', () => {
    show({ selection: { channels: [], selectedChannel: undefined, selectedChannelId: '' } });
    expect(screen.getByRole('link', { name: 'Create channel' })).toHaveAttribute('href', '/create-channel');
    expect(screen.queryByRole('button', { name: 'Choose files' })).not.toBeInTheDocument();
  });

  it('never says there is no channel when the channels could not be read', () => {
    const retry = jest.fn();
    show({ selection: { channels: [], selectedChannel: undefined, selectedChannelId: '', isError: true, retry } });
    expect(screen.getByRole('alert')).toHaveTextContent('Couldn’t load your channels.');
    expect(screen.queryByRole('link', { name: 'Create channel' })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(retry).toHaveBeenCalled();
  });

  it('shows neither the drop area nor an empty list while the drafts are read', () => {
    show({ workspace: { hydrated: false } });
    expect(screen.queryByText('No channel yet')).not.toBeInTheDocument();
    expect(drafts()).not.toBeInTheDocument();
  });

  it('waits for the account', () => {
    show({ workspace: null });
    expect(screen.getByRole('heading', { name: 'Add videos' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Choose files' })).not.toBeInTheDocument();
  });

  it('says which channel the videos go to when there are several', () => {
    show({ selection: { channels: [CHANNEL, SECOND] } });
    expect(screen.getByRole('button', { name: 'New videos go to Base Tube' })).toBeInTheDocument();
  });
});

describe('adding', () => {
  it('sends the files to the chosen channel, opens the first and gives it its address once it has one', async () => {
    const fresh = draft({ key: 'n', record: { draftId: null, server: null, desired: { title: 'New one', description: null, tags: null } }, runtime: { create: 'creating' } });
    const addFiles = jest.fn(async () => ({ added: ['n', 'm'], rejected: [] }));
    const { change } = show({ workspace: { addFiles } });
    const files = [file('one.mp4'), file('two.mov')];
    chooseFiles(files);
    expect(addFiles).toHaveBeenCalledWith(files, 1);
    expect(await screen.findByText('2 videos added')).toBeInTheDocument();
    change({ items: [fresh] });
    expect(screen.getByRole('region', { name: 'Editor of New one' })).toBeInTheDocument();
    expect(address()).toBe('/creator-hub/uploads');
    change({ items: [named('n', 'New one')] });
    await waitFor(() => expect(address()).toBe('/creator-hub/uploads/id-n'));
  });

  it('leaves the open draft alone', async () => {
    const addFiles = jest.fn(async () => ({ added: ['n'], rejected: [] }));
    show({ at: '/creator-hub/uploads/id-a', workspace: { items: TWO, addFiles } });
    chooseFiles([file('one.mp4')]);
    await screen.findByText('1 video added');
    expect(screen.getByRole('region', { name: 'Editor of Beach day' })).toBeInTheDocument();
  });

  it('takes files dropped anywhere in the window', async () => {
    const { api } = show({ at: '/creator-hub/uploads/id-a', workspace: { items: TWO } });
    const dropped = [file('one.mp4')];
    const event = (type: string) => Object.assign(new Event(type, { bubbles: true, cancelable: true }), { dataTransfer: { types: ['Files'], files: dropped } });
    act(() => { window.dispatchEvent(event('dragover')); });
    expect(screen.getByText('Drop to add your videos')).toBeInTheDocument();
    await act(async () => { window.dispatchEvent(event('drop')); });
    expect(screen.queryByText('Drop to add your videos')).not.toBeInTheDocument();
    expect(api().addFiles).toHaveBeenCalledWith(dropped, 1);
  });

  it('never lets the browser leave the page for a dropped file, even when nothing can be added', () => {
    show({ workspace: { items: TWO }, selection: { channels: [], selectedChannel: undefined, selectedChannelId: '', isError: true } });
    const event = Object.assign(new Event('drop', { bubbles: true, cancelable: true }), { dataTransfer: { types: ['Files'], files: [file('one.mp4')] } });
    act(() => { window.dispatchEvent(event); });
    expect(event.defaultPrevented).toBe(true);
  });

  it('names the files that were not taken, with the reason said once', async () => {
    const [notes, photo] = [file('notes.pdf'), file('photo.png')];
    show({ workspace: { addFiles: jest.fn(async () => ({ added: [], rejected: [notes, photo].map((one) => ({ file: one, code: 'INVALID', message: 'We accept MP4, MOV and AVI files.' })) })) as never } });
    chooseFiles([notes, photo]);
    expect(await screen.findByText('2 files weren’t added')).toBeInTheDocument();
    expect(screen.getByText('notes.pdf, photo.png')).toBeInTheDocument();
    expect(screen.getAllByText(/We accept MP4, MOV and AVI files/)).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: 'Hide this message' }));
    expect(screen.queryByText('notes.pdf, photo.png')).not.toBeInTheDocument();
  });

  it('continues a draft that waits for one of the files instead of making a second one', async () => {
    const back = file('beach.mp4', 500);
    const other = file('new.mp4', 700);
    const resumeWithFiles = jest.fn(async () => ({ resumed: 1, restarted: 0, unmatched: [] }));
    const { api } = show({ workspace: { items: TWO, resumeWithFiles, waitingForFile: [{ key: 'a', title: 'Beach day', filename: 'beach.mp4', sizeBytes: 500 }] } });
    chooseFiles([back, other]);
    expect(resumeWithFiles).toHaveBeenCalledWith([back]);
    await waitFor(() => expect(api().addFiles).toHaveBeenCalledWith([other], 1));
    expect(toast.success).toHaveBeenCalledWith('1 video continues uploading');
  });
});

describe('the list', () => {
  it('opens a draft from its row, and says where each one is', () => {
    show({ workspace: { items: [TWO[0], named('b', 'City walk', { server: server({ publicationState: 'published' }) })] } });
    expect(within(drafts()!).getByText('Ready to publish')).toBeInTheDocument();
    expect(within(drafts()!).getByText('Published')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('link', { name: 'Beach day' }));
    expect(address()).toBe('/creator-hub/uploads/id-a');
    expect(screen.getByRole('region', { name: 'Editor of Beach day' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Beach day' })).toHaveAttribute('aria-current', 'true');
  });

  it('counts what uploads, and warns before the tab is closed', () => {
    const sending = named('a', 'Beach day', { server: server({ transferConfirmed: false, playbackReady: false }) });
    const { queue: uploads } = show({ workspace: { items: [{ ...sending, entry: entry({ progress: 42 }) }] }, queue: { entries: [entry({ creatorDraft: { clientDraftId: 'a', draftId: 'id-a' } } as never)] } });
    expect(screen.getByText('1 video uploading. Keep this tab open.')).toBeInTheDocument();
    expect(screen.getByRole('progressbar', { name: 'Upload of Beach day' })).toHaveAttribute('aria-valuenow', '42');
    fireEvent.click(screen.getByRole('button', { name: 'Pause the next uploads' }));
    expect(uploads.setPaused).toHaveBeenCalledWith(true);
  });

  it('says when the tab can be closed', () => {
    show({ workspace: { items: [{ ...TWO[0], entry: entry({ status: 'ready', videoId: 42 }) }] } });
    expect(screen.getByText('Everything is saved. You can close this tab.')).toBeInTheDocument();
  });

  it('loads more', async () => {
    const { api } = show({ workspace: { items: TWO, hasMore: true } });
    fireEvent.click(screen.getByRole('button', { name: 'Show more' }));
    await waitFor(() => expect(api().loadMore).toHaveBeenCalled());
  });

  it('says so when the drafts could not all be read, keeps the ones it has and reads them again', async () => {
    const { api } = show({ workspace: { items: TWO, listError: 'More drafts could not be loaded.' } });
    expect(screen.getByRole('alert')).toHaveTextContent('More drafts could not be loaded.');
    expect(screen.getByRole('link', { name: 'Beach day' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    await waitFor(() => expect(api().retryList).toHaveBeenCalled());
  });

  it('keeps the uploads that have no draft', () => {
    show({ queue: { entries: [entry({ filename: 'old.mp4', status: 'failed', errorCode: 'UPLOAD_FAILED' })] } });
    const other = screen.getByRole('region', { name: 'Other uploads' });
    expect(within(other).getByText('old.mp4')).toBeInTheDocument();
    expect(within(other).getByRole('button', { name: 'Upload old.mp4 again' })).toBeInTheDocument();
  });
});

describe('after a reload', () => {
  const waitingForFile = [{ key: 'a', title: 'Beach day', filename: 'beach.mp4', sizeBytes: 500 }, { key: 'b', title: 'City walk', filename: 'city.mp4', sizeBytes: 600 }];

  it('takes all the files back at once, and names the ones that belong to no draft', async () => {
    const stranger = file('stranger.mp4');
    const { api } = show({ workspace: { items: TWO, waitingForFile, resumeWithFiles: jest.fn(async () => ({ resumed: 1, restarted: 1, unmatched: [stranger] })) } });
    expect(screen.getByText('2 videos need their files again')).toBeInTheDocument();
    chooseFiles([file('beach.mp4', 500), file('city.mp4', 600), stranger], 'Choose the 2 files');
    expect(await screen.findByText('stranger.mp4')).toBeInTheDocument();
    expect(toast.success).toHaveBeenCalledWith('2 videos continue uploading');
    // Never added in silence as a new video.
    expect(api().addFiles).not.toHaveBeenCalled();
  });

  it('deletes them together after a question, and counts the ones that stay', async () => {
    const deleteDraft = jest.fn(async (key: string) => key === 'a');
    show({ workspace: { items: TWO, waitingForFile, deleteDraft } });
    fireEvent.click(screen.getByRole('button', { name: 'Delete these 2 drafts' }));
    const dialog = await screen.findByRole('dialog', { name: 'Delete these 2 drafts?' });
    expect(deleteDraft).not.toHaveBeenCalled();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Delete these 2 drafts' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('A draft couldn’t be deleted.');
    expect(deleteDraft.mock.calls).toEqual([['a'], ['b']]);
  });

  it('does not ask twice for the file of the open draft', () => {
    show({ at: '/creator-hub/uploads/id-a', workspace: { items: TWO, waitingForFile: waitingForFile.slice(0, 1) } });
    expect(screen.queryByText(/needs its file again/)).not.toBeInTheDocument();
  });
});

it('asks to sign in again when the session ended', () => {
  show({ workspace: { items: TWO }, queue: { authRequired: true } });
  fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
  expect(mockSignIn).toHaveBeenCalled();
});

it('warns when this browser keeps nothing', () => {
  show({ workspace: { items: TWO, durable: false } });
  expect(screen.getByText(/This browser can’t keep your changes after a reload/)).toBeInTheDocument();
});

describe('a link to a draft', () => {
  it('is loaded when the list does not hold it', async () => {
    const open = jest.fn(async () => 'z');
    const { change } = show({ at: '/creator-hub/uploads/id-z', workspace: { items: TWO, open } });
    await waitFor(() => expect(open).toHaveBeenCalledWith('id-z'));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    change({ items: [...TWO, named('z', 'Old draft')] });
    expect(screen.getByRole('region', { name: 'Editor of Old draft' })).toBeInTheDocument();
  });

  it('says so when it cannot be opened, and tries again', async () => {
    const open = jest.fn(async () => null);
    show({ at: '/creator-hub/uploads/gone', workspace: { items: TWO, open } });
    expect(await screen.findByRole('alert')).toHaveTextContent('This draft couldn’t be opened.');
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    await waitFor(() => expect(open).toHaveBeenCalledTimes(2));
  });
});

describe('deleting', () => {
  const ask = async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Delete from the editor' }));
    return screen.findByRole('dialog', { name: 'Delete “Beach day”?' });
  };

  it('asks first, then leaves the draft that is gone', async () => {
    const { api, change } = show({ at: '/creator-hub/uploads/id-a', workspace: { items: TWO } });
    const dialog = await ask();
    expect(api().deleteDraft).not.toHaveBeenCalled();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Delete draft' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(api().deleteDraft).toHaveBeenCalledWith('a');
    expect(toast.success).toHaveBeenCalledWith('Draft deleted');
    change({ items: [TWO[1]] });
    await waitFor(() => expect(address()).toBe('/creator-hub/uploads'));
    expect(screen.queryByRole('region', { name: /Editor of/ })).not.toBeInTheDocument();
  });

  it('stays open and says why when it did not work', async () => {
    const { change } = show({
      at: '/creator-hub/uploads/id-a',
      workspace: {
        items: TWO,
        deleteDraft: jest.fn(async () => {
          change({ items: [{ ...TWO[0], runtime: { ...TWO[0].runtime, deleteError: 'This draft changed since you opened it.' } }, TWO[1]] });
          return false;
        }),
      },
    });
    const dialog = await ask();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Delete draft' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('This draft changed since you opened it.');
  });

  it('works from the list, without opening the draft', async () => {
    const { api } = show({ workspace: { items: TWO } });
    fireEvent.click(screen.getByRole('button', { name: 'Delete City walk' }));
    const dialog = await screen.findByRole('dialog', { name: 'Delete “City walk”?' });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Delete draft' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(api().deleteDraft).toHaveBeenCalledWith('b');
    expect(address()).toBe('/creator-hub/uploads');
  });
});

it('tells that a video is published, once, with the way to watch it', () => {
  const { change } = show({ workspace: { items: TWO } });
  const published = { ...TWO[0], runtime: { ...TWO[0].runtime, publishedJustNow: true } };
  change({ items: [published, TWO[1]] });
  change({ items: [published, TWO[1]] });
  expect(toast.success).toHaveBeenCalledTimes(1);
  expect(toast.success).toHaveBeenCalledWith('“Beach day” is published', { action: expect.objectContaining({ label: 'View video' }) });
});

describe('without room for two columns', () => {
  it('shows the list, then the open draft in its place, with the way back and to its neighbors', () => {
    show({ width: 375, workspace: { items: TWO } });
    expect(drafts()).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Choose files' })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('link', { name: 'Beach day' }));
    expect(drafts()).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Previous draft' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: 'Next draft' }));
    expect(address()).toBe('/creator-hub/uploads/id-b');
    fireEvent.click(screen.getByRole('button', { name: 'All drafts' }));
    expect(drafts()).toBeInTheDocument();
  });

  it('stays on the list when several videos are added, so all of them are seen', async () => {
    const addFiles = jest.fn(async () => ({ added: ['a', 'b'], rejected: [] }));
    const { change } = show({ width: 375, workspace: { addFiles } });
    chooseFiles([file('one.mp4'), file('two.mp4')]);
    await screen.findByText('2 videos added');
    change({ items: TWO });
    expect(drafts()).toBeInTheDocument();
  });
});
