import React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { DraftWorkspaceApi, WorkspaceDraft } from '../../../../hooks/useDraftWorkspace';
import type { UploadQueueApi } from '../../../../hooks/useUploadQueue';
import { draft, entry, file, queue, server, workspace } from '../../../../tests/fixtures/uploadDrafts';
import { DraftEditor } from '../DraftEditor';
import { technicalState } from '../draftStatus';

const mockQueue = jest.fn();
const mockSelection = jest.fn();
const mockSignIn = jest.fn();
const mockWrite = jest.fn();
const mockCreate = jest.fn();
jest.mock('../../../../contexts/UploadQueueContext', () => ({ useUploadQueueContext: () => mockQueue(), useUploadSession: () => ({ requestSignIn: mockSignIn }) }));
jest.mock('../../../../contexts/ChannelSelectionContext', () => ({ useChannelSelection: () => mockSelection() }));
// The editor library needs a real browser: what matters here is the text it gives.
jest.mock('../../../ui/RichTextEditor', () => ({
  __esModule: true,
  default: ({ label, value, onChange }: { label: string; value: string; onChange: (html: string) => void }) => <textarea aria-label={label} value={value} onChange={({ target }) => onChange(target.value)} />,
}));
jest.mock('../../assist/WriteDescription', () => ({
  WriteDescription: (props: { onUse: (chosen: object) => void; onBack: () => void }) => {
    mockWrite(props);
    return <button type="button" onClick={() => { props.onUse({ description: '<p>Written</p>' }); props.onBack(); }}>Use the text</button>;
  },
}));
jest.mock('../../assist/CreateThumbnail', () => ({
  CreateThumbnail: (props: { onUse: (url: string) => void; onBack: () => void }) => {
    mockCreate(props);
    return <button type="button" onClick={() => { props.onUse('https://img.test/new.png'); props.onBack(); }}>Use the image</button>;
  },
}));

const CHANNELS = [{ id: 1, name: 'Base Tube', description: '<p>We make tools.</p>' }, { id: 2, name: 'Second channel' }];
interface Setup { draft?: WorkspaceDraft; workspace?: Partial<DraftWorkspaceApi>; queue?: Partial<UploadQueueApi>; channels?: object[] }
async function show({ draft: item = draft(), workspace: over = {}, queue: uploads = {}, channels = CHANNELS.slice(0, 1) }: Setup = {}) {
  const api = workspace({ items: [item], ...over });
  const uploadQueue = queue(uploads);
  const onDelete = jest.fn();
  mockQueue.mockReturnValue(uploadQueue);
  mockSelection.mockReturnValue({ channels });
  const ui = (now: WorkspaceDraft) => (
    <MemoryRouter>
      <DraftEditor draft={now} workspace={api} technical={technicalState(now, { cancelling: false, heldElsewhere: false, online: true })} onDelete={onDelete} />
    </MemoryRouter>
  );
  const view = render(ui(item));
  await screen.findByRole('textbox', { name: 'Description' });
  return { api, queue: uploadQueue, onDelete, change: (now: WorkspaceDraft) => view.rerender(ui(now)) };
}
const publish = () => screen.getByRole('button', { name: 'Publish' });
const local = (...codes: string[]) => ({ readiness: () => ({ ready: false, blockers: codes.map((code) => ({ source: 'local', code })) }) }) as unknown as Partial<DraftWorkspaceApi>;
const byServer = (...codes: string[]) => ({ readiness: () => ({ ready: false, blockers: codes.map((code) => ({ source: 'server', code })) }) }) as unknown as Partial<DraftWorkspaceApi>;
const processing = { server: server({ playbackReady: false, canPublish: false }) };
const published = (over: object = {}) => draft({ record: { server: server({ publicationState: 'published' }) }, ...over });

beforeEach(() => jest.clearAllMocks());

describe('the details', () => {
  it('save themselves: while typing, and at once when a field is left', async () => {
    const { api } = await show();
    const title = screen.getByRole('textbox', { name: 'Title' });
    fireEvent.change(title, { target: { value: 'A better title' } });
    expect(api.edit).toHaveBeenCalledWith('k1', { title: 'A better title' });
    fireEvent.blur(title);
    expect(api.commit).toHaveBeenCalledWith('k1');
  });

  it('turn an emptied description into none', async () => {
    const { api } = await show({ draft: draft({ record: { desired: { title: 'T', description: '<p>Hi</p>', tags: null } } }) });
    const description = screen.getByRole('textbox', { name: 'Description' });
    fireEvent.change(description, { target: { value: '<p></p>' } });
    expect(api.edit).toHaveBeenLastCalledWith('k1', { description: null });
    fireEvent.blur(description);
    expect(api.commit).toHaveBeenCalledWith('k1');
  });

  it('keep the comma of a tag being typed', async () => {
    const { api } = await show();
    const tags = screen.getByRole('textbox', { name: 'Tags' });
    fireEvent.focus(tags);
    fireEvent.change(tags, { target: { value: 'sea, sun,' } });
    expect(tags).toHaveValue('sea, sun,');
    expect(api.edit).toHaveBeenLastCalledWith('k1', { tags: ['sea', 'sun'] });
  });

  it('say what is wrong under the field', async () => {
    await show({ draft: draft({ record: { desired: { title: ' ', description: null, tags: Array.from({ length: 21 }, (_, n) => `tag${n}`) } }, runtime: { save: 'invalid' } }) });
    expect(screen.getByRole('textbox', { name: 'Title' })).toHaveAccessibleDescription('Add a title.');
    expect(screen.getByRole('textbox', { name: 'Tags' })).toHaveAccessibleDescription('Use 20 tags or less.');
    expect(screen.getByText('Not saved. Fix the fields in red.')).toBeInTheDocument();
  });
});

describe('the save', () => {
  it('is said in one word when all is well', async () => {
    const { change } = await show();
    expect(screen.getByText('Saved')).toBeInTheDocument();
    change(draft({ runtime: { save: 'saving' } }));
    expect(screen.getByText('Saving…')).toBeInTheDocument();
  });

  it('can be tried again when it failed', async () => {
    const { api } = await show({ draft: draft({ runtime: { save: 'failed', saveError: 'The server did not answer.' } }) });
    expect(screen.getByText('Not saved. The server did not answer.')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(api.retrySave).toHaveBeenCalledWith('k1');
  });

  it('promises to keep the changes only when this browser can', async () => {
    const { change } = await show({ draft: draft({ runtime: { save: 'offline' } }) });
    expect(screen.getByText(/kept on this device/)).toBeInTheDocument();
    change(draft({ runtime: { save: 'offline', persistFailed: true } }));
    expect(screen.queryByText(/kept on this device/)).not.toBeInTheDocument();
    expect(screen.getByText(/don’t close this tab/)).toBeInTheDocument();
  });

  it('asks which version to keep when the draft changed somewhere else', async () => {
    const mine = { title: 'Mine', description: '<p>Same</p>', tags: null };
    const { api } = await show({ draft: draft({ record: { desired: mine }, runtime: { save: 'conflict', conflict: server({ title: 'Theirs', description: '<p>Same</p>' }) } }) });
    const conflict = screen.getByRole('alert', { name: 'This draft was changed somewhere else' });
    expect(within(conflict).getByText('Mine')).toBeInTheDocument();
    expect(within(conflict).getByText('Theirs')).toBeInTheDocument();
    // Only what differs is worth reading.
    expect(within(conflict).queryByText('Same')).not.toBeInTheDocument();
    fireEvent.click(within(conflict).getByRole('button', { name: 'Keep my version' }));
    expect(api.resolveConflict).toHaveBeenCalledWith('k1', 'keep');
    fireEvent.click(within(conflict).getByRole('button', { name: 'Use the saved version' }));
    expect(api.resolveConflict).toHaveBeenCalledWith('k1', 'reload');
  });

  it('offers only the saved version when the other one could not be read', async () => {
    await show({ draft: draft({ runtime: { save: 'conflict', conflict: null } }) });
    expect(screen.getByText('The other version couldn’t be loaded.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Keep my version' })).not.toBeInTheDocument();
  });
});

describe('publishing', () => {
  it('is one click when the video is ready', async () => {
    const { api } = await show();
    fireEvent.click(publish());
    expect(api.publish).toHaveBeenCalledWith('k1');
  });

  it('does not wait for the last words to be saved: it saves them', async () => {
    await show({ workspace: local('SAVE_PENDING') });
    expect(publish()).toBeEnabled();
  });

  it('says what is missing, once, next to the button', async () => {
    await show({ draft: draft({ record: processing }), workspace: { readiness: () => ({ ready: false, blockers: [{ source: 'local', code: 'PLAYBACK_UNAVAILABLE' }, { source: 'local', code: 'THUMBNAIL_UNSAVED' }, { source: 'server', code: 'PLAYBACK_NOT_READY' }] }) } as never });
    expect(publish()).toBeDisabled();
    expect(publish()).toHaveAccessibleDescription('You can publish once the video is processed. The thumbnail isn’t saved yet.');
  });

  it('waits for one thumbnail, not two', async () => {
    const waiting = { readiness: () => ({ ready: false, blockers: [{ source: 'local', code: 'PLAYBACK_UNAVAILABLE' }, { source: 'local', code: 'THUMBNAIL_UNSAVED' }, { source: 'server', code: 'VIDEO_NOT_READY' }, { source: 'server', code: 'THUMBNAIL_NOT_READY' }] }) };
    await show({ draft: draft({ record: processing }), workspace: waiting as never });
    expect(publish()).toHaveAccessibleDescription('You can publish once the video is processed. The thumbnail isn’t saved yet.');
  });

  it('keeps a reason it does not know for support', async () => {
    await show({ draft: draft({ record: { server: server({ canPublish: false }) } }), workspace: byServer('NEW_RULE_7') });
    expect(publish()).toHaveAccessibleDescription('This video can’t be published yet. Give this reference to support: NEW_RULE_7');
  });

  it('shows why it failed and can be pressed again', async () => {
    await show({ draft: draft({ runtime: { publish: 'failed', publishError: 'The connection was lost.' } }) });
    expect(screen.getByRole('alert')).toHaveTextContent('The connection was lost.');
    expect(publish()).toBeEnabled();
  });

  it('never sends a second publication when the answer of the first was lost', async () => {
    const { api } = await show({ draft: draft({ record: { publication: { clientOperationId: 'op', state: 'published', expectedRevision: 1, createdAt: '' } } }) });
    expect(screen.queryByRole('button', { name: 'Publish' })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Check again' }));
    expect(api.verifyPublication).toHaveBeenCalledWith('k1');
  });
});

describe('the file', () => {
  const uploading = (over: object = {}) => draft({ entry: entry(over), record: { server: server({ transferConfirmed: false, playbackReady: false }) } });

  it('shows how far it is, and can be canceled', async () => {
    const { queue: uploads } = await show({ draft: uploading({ progress: 42 }) });
    expect(screen.getByText('Uploading 42%')).toBeInTheDocument();
    expect(screen.getByRole('progressbar', { name: 'Upload of First video' })).toHaveAttribute('aria-valuenow', '42');
    fireEvent.click(screen.getByRole('button', { name: 'Cancel upload' }));
    await waitFor(() => expect(uploads.abortEntry).toHaveBeenCalledWith('local-1'));
  });

  it('has no percentage while it is processed, and the details stay open', async () => {
    await show({ draft: draft({ record: processing }) });
    expect(screen.getAllByText('Processing')).not.toHaveLength(0);
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Title' })).toBeEnabled();
  });

  it('is asked for again after a reload, and a wrong one is refused with a reason', async () => {
    const attachFile = jest.fn(async () => 'This is not the same file.');
    await show({ draft: uploading({ status: 'reselect_required' }), workspace: { attachFile } });
    expect(screen.getByRole('button', { name: 'Choose file' })).toBeInTheDocument();
    const chosen = file('other.mp4');
    fireEvent.change(screen.getByLabelText('Choose file', { selector: 'input' }), { target: { files: [chosen] } });
    await waitFor(() => expect(attachFile).toHaveBeenCalledWith('k1', chosen));
    expect(await screen.findByRole('alert')).toHaveTextContent('This is not the same file.');
  });

  it('can be processed again', async () => {
    const retryProcessing = jest.fn(async () => null);
    await show({ draft: draft({ record: { server: server({ playbackReady: false, recovery: { action: 'retry_processing', code: null, retryAfterSeconds: null } as never }) } }), workspace: { retryProcessing } });
    fireEvent.click(screen.getByRole('button', { name: 'Process again' }));
    await waitFor(() => expect(retryProcessing).toHaveBeenCalledWith('k1'));
  });

  it('offers to check or cancel again when a cancellation was not confirmed', async () => {
    const { queue: uploads } = await show({ draft: uploading({ status: 'aborted', errorCode: 'UPLOAD_ABORT_FAILED' }) });
    fireEvent.click(screen.getByRole('button', { name: 'Check again' }));
    expect(uploads.verifyEntry).toHaveBeenCalledWith('local-1');
    // One action at a time.
    await waitFor(() => expect(screen.getByRole('button', { name: 'Cancel upload' })).toBeEnabled());
    fireEvent.click(screen.getByRole('button', { name: 'Cancel upload' }));
    await waitFor(() => expect(uploads.abortEntry).toHaveBeenCalledWith('local-1'));
  });

  it('retries a draft that was not created', async () => {
    const { api } = await show({ draft: draft({ record: { draftId: null, server: null }, runtime: { create: 'failed', createError: 'You have too many drafts.' } }) });
    expect(screen.getByText('You have too many drafts.')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(api.retryCreate).toHaveBeenCalledWith('k1');
  });
});

describe('the thumbnail', () => {
  const choice = (over: object) => draft({ record: { thumbnail: { seq: 1, kind: 'custom', source: 'import', clientAssetId: 'c', blobKey: 'b', blobPersisted: true, filename: 'cover.png', assetId: null, status: 'selected', errorCode: null, ...over } as never } });

  it('can be an image of the creator, and says why one is refused', async () => {
    const chooseThumbnailFile = jest.fn(async () => ({ ok: false, message: 'This image is over the 5 MB limit.' }));
    await show({ workspace: { chooseThumbnailFile } });
    const image = file('cover.png', 9e6, 'image/png');
    fireEvent.change(screen.getByLabelText('Choose image', { selector: 'input' }), { target: { files: [image] } });
    await waitFor(() => expect(chooseThumbnailFile).toHaveBeenCalledWith('k1', image, 'cover.png', 'import'));
    expect(await screen.findByRole('alert')).toHaveTextContent('This image is over the 5 MB limit.');
  });

  it('goes back to an image from the video, offered only when it is not already one', async () => {
    const { api, change } = await show();
    expect(screen.queryByRole('button', { name: 'Use an image from the video' })).not.toBeInTheDocument();
    change(choice({}));
    fireEvent.click(screen.getByRole('button', { name: 'Use an image from the video' }));
    expect(api.chooseAutomaticThumbnail).toHaveBeenCalledWith('k1');
  });

  it('is retried when it was not saved, unless the image itself is gone', async () => {
    const { api, change } = await show({ draft: choice({ status: 'failed', errorCode: 'NETWORK_ERROR' }) });
    const notice = screen.getByRole('alert');
    expect(notice).toHaveTextContent('The thumbnail isn’t saved.The connection was lost. Try again in a moment.');
    fireEvent.click(within(notice).getByRole('button', { name: 'Retry' }));
    expect(api.retryThumbnail).toHaveBeenCalledWith('k1');
    for (const errorCode of ['THUMBNAIL_FILE_MISSING', 'INVALID_THUMBNAIL', 'THUMBNAIL_TOO_LARGE']) {
      change(choice({ status: 'failed', errorCode }));
      expect(screen.queryByRole('button', { name: 'Retry' })).not.toBeInTheDocument();
    }
  });

  it('never repeats what the server said, even kept in the browser by an older version', async () => {
    await show({ draft: choice({ status: 'failed', errorCode: 'INTERNAL_ERROR', errorMessage: 'Private draft media storage unavailable' }) });
    expect(screen.getByRole('alert')).toHaveTextContent('The thumbnail isn’t saved.Something went wrong on our side. Try again in a moment.');
    expect(screen.queryByText(/storage/)).not.toBeInTheDocument();
  });

  it('is part of what is saved: "Saved" waits for it', async () => {
    const { change } = await show({ draft: choice({ status: 'uploading' }), workspace: local('THUMBNAIL_UNSAVED') });
    expect(screen.queryByText('Saved')).not.toBeInTheDocument();
    expect(publish()).toBeDisabled();
    expect(screen.queryByText('The thumbnail isn’t saved yet.')).not.toBeInTheDocument();
    change(choice({ status: 'failed' }));
    expect(screen.queryByText('Saved')).not.toBeInTheDocument();
    change(choice({}));
    expect(screen.getByText('Saved')).toBeInTheDocument();
  });

  it('is created with AI from what is known of the video', async () => {
    const { api } = await show({ draft: draft({ record: { desired: { title: 'Trip', description: '<p>Sea</p>', tags: null } } }) });
    fireEvent.click(screen.getByRole('button', { name: 'Create with AI' }));
    expect(mockCreate).toHaveBeenLastCalledWith(expect.objectContaining({ videoId: 42, title: 'Trip', description: '<p>Sea</p>' }));
    // The step takes the place of the draft: one task, one filled button.
    expect(screen.queryByRole('button', { name: 'Publish' })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Use the image' }));
    await waitFor(() => expect(api.chooseAiThumbnail).toHaveBeenCalledWith('k1', 'https://img.test/new.png'));
    expect(publish()).toBeInTheDocument();
  });

  it('is not created from a video the server cannot watch yet', async () => {
    await show({ draft: draft({ record: processing }) });
    fireEvent.click(screen.getByRole('button', { name: 'Create with AI' }));
    expect(mockCreate).toHaveBeenLastCalledWith(expect.objectContaining({ videoId: undefined }));
  });

  it('hides the video, which plays in its place', async () => {
    const preview = { playback: { url: 'https://media.test/v.mp4', expiresAt: '2099-01-01T00:00:00Z' }, thumbnail: { url: 'https://img.test/t.jpg', expiresAt: '2099-01-01T00:00:00Z' } };
    const { api } = await show({ workspace: { preview: () => preview } as never });
    expect(api.loadPreview).toHaveBeenCalledWith('k1');
    expect(screen.getByAltText('Thumbnail of First video')).toHaveAttribute('src', 'https://img.test/t.jpg');
    fireEvent.click(screen.getByRole('button', { name: 'Play the video' }));
    expect(screen.getByLabelText('First video, playing')).toHaveAttribute('src', 'https://media.test/v.mp4');
    fireEvent.click(screen.getByRole('button', { name: 'Back to the thumbnail' }));
    expect(screen.getByAltText('Thumbnail of First video')).toBeInTheDocument();
  });
});

it('writes the description with AI from the title, the tags and the channel, and saves it at once', async () => {
  const { api } = await show({ draft: draft({ record: { desired: { title: 'Trip', description: null, tags: ['sea', 'sun'] } } }) });
  fireEvent.click(screen.getByRole('button', { name: 'Write with AI' }));
  expect(mockWrite).toHaveBeenLastCalledWith(expect.objectContaining({ about: 'video', title: 'Trip', context: { tags: 'sea, sun', channelName: 'Base Tube', channelDescription: 'We make tools.' } }));
  fireEvent.click(screen.getByRole('button', { name: 'Use the text' }));
  expect(api.edit).toHaveBeenCalledWith('k1', { description: '<p>Written</p>' });
  expect(api.commit).toHaveBeenCalledWith('k1');
  expect(publish()).toBeInTheDocument();
});

it('names the channel of the draft only when there are several', async () => {
  const { change } = await show({ channels: CHANNELS });
  expect(screen.getByText('Base Tube')).toBeInTheDocument();
  mockSelection.mockReturnValue({ channels: CHANNELS.slice(0, 1) });
  change(draft());
  expect(screen.queryByText('Base Tube')).not.toBeInTheDocument();
});

describe('once published', () => {
  const menu = async (item: string) => {
    fireEvent.keyDown(screen.getByRole('button', { name: 'More actions' }), { key: 'Enter' });
    fireEvent.click(await screen.findByRole('menuitem', { name: item }));
  };

  it('offers the video and its link instead of Publish', async () => {
    const writeText = jest.fn(async () => {});
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    await show({ draft: published() });
    expect(screen.queryByRole('button', { name: 'Publish' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'View video' })).toHaveAttribute('href', '/video/42');
    fireEvent.click(screen.getByRole('button', { name: 'Copy link' }));
    expect(await screen.findByRole('button', { name: 'Link copied' })).toBeInTheDocument();
    expect(writeText).toHaveBeenCalledWith(`${window.location.origin}/video/42`);
  });

  it('shows the link itself when the browser refuses to copy', async () => {
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: jest.fn(async () => { throw new Error('denied'); }) } });
    await show({ draft: published() });
    fireEvent.click(screen.getByRole('button', { name: 'Copy link' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(`${window.location.origin}/video/42`);
  });

  it('becomes private after a question, which stays open when it fails', async () => {
    const { api, change } = await show({ draft: published() });
    await menu('Make private');
    const dialog = await screen.findByRole('dialog', { name: 'Make this video private?' });
    expect(api.unpublish).not.toHaveBeenCalled();
    (api.unpublish as jest.Mock).mockImplementation(async () => change(published({ runtime: { publish: 'failed', publishError: 'The upload service is restarting.' } })));
    fireEvent.click(within(dialog).getByRole('button', { name: 'Make private' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('The upload service is restarting.');
    (api.unpublish as jest.Mock).mockImplementation(async () => change(draft()));
    fireEvent.click(within(dialog).getByRole('button', { name: 'Make private' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(publish()).toBeInTheDocument();
  });

  it('can leave the list, or be deleted', async () => {
    const { api, onDelete } = await show({ draft: published() });
    await menu('Remove from this list');
    expect(api.dismiss).toHaveBeenCalledWith('k1');
    await menu('Delete video');
    expect(onDelete).toHaveBeenCalled();
  });
});
