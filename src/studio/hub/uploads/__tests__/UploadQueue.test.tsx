import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { uploadCopy } from '../../../../components/upload/uploadCopy';
import type { UploadQueueApi } from '../../../../hooks/useUploadQueue';
import UploadQueue, { IDLE_COLLAPSE_MS } from '../UploadQueue';
import { draft, entry, file, queue, workspace } from '../../../../tests/fixtures/uploadDrafts';

const mockWorkspace = jest.fn();
const mockSession = jest.fn();
jest.mock('../../../../contexts/DraftWorkspaceContext', () => ({ useDraftWorkspaceContext: () => mockWorkspace() }));
jest.mock('../../../../contexts/UploadQueueContext', () => ({ useOptionalUploadSession: () => mockSession() }));

const ui = (value: UploadQueueApi) => <MemoryRouter><UploadQueue queue={value} /></MemoryRouter>;
const show = (over: Partial<UploadQueueApi> = {}) => {
  const value = queue(over);
  return { value, ...render(ui(value)) };
};
const list = () => screen.queryByRole('region', { name: 'Uploads' });
const named = (localId: string, over: object) => entry({ localId, uploadId: localId, filename: `${localId}.mp4`, ...over });
const working = (id: string) => named(id, { status: 'uploading' });
const ready = (id: string) => named(id, { status: 'ready', progress: 100, videoId: 5, videoStatus: 'processed' });
const failed = (id: string) => named(id, { status: 'failed', errorCode: 'UPLOAD_FAILED' });

beforeEach(() => { mockWorkspace.mockReturnValue(null); mockSession.mockReturnValue(null); });

describe('a failed action', () => {
  it('is told in our words, never with a code', () => {
    show({ actionError: { code: 'UPLOAD_ABORT_FAILED', message: '{"error":{"code":"ABORT_500"}}' } });
    expect(screen.getByRole('alert')).toHaveTextContent(uploadCopy.abortFailed);
    expect(screen.queryByText(/ABORT_500/)).not.toBeInTheDocument();
  });

  it('has a sentence of ours for a code that is new', () => {
    show({ actionError: { code: 'SOMETHING_NEW', message: 'Upload capabilities are unavailable' } });
    expect(screen.getByRole('alert')).toHaveTextContent(uploadCopy.unknownFailure);
    expect(screen.queryByText(/capabilities/)).not.toBeInTheDocument();
  });
});

describe('closing', () => {
  it('hides the list until a new file joins it', () => {
    const { rerender } = show({ entries: [failed('a')] });
    fireEvent.click(screen.getByRole('button', { name: 'Close uploads' }));
    expect(list()).not.toBeInTheDocument();
    rerender(ui(queue({ entries: [failed('a'), working('b')] })));
    expect(list()).toBeInTheDocument();
  });

  it('stays closed while what it showed merely finishes, and comes back when one starts again', () => {
    const { rerender } = show({ entries: [working('a')] });
    fireEvent.click(screen.getByRole('button', { name: 'Close uploads' }));
    rerender(ui(queue({ entries: [ready('a')] })));
    expect(list()).not.toBeInTheDocument();
    rerender(ui(queue({ entries: [working('a')] })));
    expect(list()).toBeInTheDocument();
  });

  it('closes with Escape, without closing what is behind it', () => {
    const behind = jest.fn();
    render(<div onKeyDown={behind}>{ui(queue({ entries: [failed('a')] }))}</div>);
    fireEvent.keyDown(list()!, { key: 'Escape' });
    expect(list()).not.toBeInTheDocument();
    expect(behind).not.toHaveBeenCalled();
  });
});

describe('clearing', () => {
  it('is offered only when something is finished', () => {
    const { rerender } = show({ entries: [working('a')] });
    expect(screen.queryByRole('button', { name: 'Clear finished' })).not.toBeInTheDocument();
    const value = queue({ entries: [working('a'), ready('b'), failed('c')] });
    rerender(ui(value));
    fireEvent.click(screen.getByRole('button', { name: 'Clear finished' }));
    expect(value.clearFinished).toHaveBeenCalledTimes(1);
  });
});

it('forgets its news once the list is used', () => {
  const { value } = show({ entries: [working('a')], selectionNotice: '2 files added to the upload queue.' });
  expect(screen.getByRole('status')).toHaveTextContent('2 files added to the upload queue.');
  fireEvent.pointerDown(list()!);
  expect(value.dismissSelectionNotice).toHaveBeenCalled();
});

describe('folding', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('folds to one line that still counts, once nothing moves', () => {
    show({ entries: [ready('a'), failed('b')] });
    expect(screen.getByText('b.mp4')).toBeInTheDocument();
    act(() => { jest.advanceTimersByTime(IDLE_COLLAPSE_MS + 1); });
    expect(screen.queryByText('b.mp4')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: '1 ready, 1 failed' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Show uploads' }));
    expect(screen.getByText('b.mp4')).toBeInTheDocument();
  });

  it('stays open while something moves', () => {
    show({ entries: [working('a'), ready('b')] });
    act(() => { jest.advanceTimersByTime(IDLE_COLLAPSE_MS + 1); });
    expect(screen.getByText('a.mp4')).toBeInTheDocument();
  });
});

describe('an upload', () => {
  it('has a percentage only while its bytes move', () => {
    show({ entries: [working('a'), named('b', { status: 'processing', videoId: 5 })] });
    expect(screen.getByText('Uploading 20%')).toBeInTheDocument();
    expect(screen.getByText('Processing')).toBeInTheDocument();
    expect(screen.getAllByRole('progressbar')).toHaveLength(1);
  });

  it('can be canceled while it runs, and says so until the server confirms', () => {
    const { value, rerender } = show({ entries: [working('a')] });
    fireEvent.click(screen.getByRole('button', { name: 'Cancel the upload of a.mp4' }));
    expect(value.abortEntry).toHaveBeenCalledWith('a');
    rerender(ui(queue({ entries: [working('a')], cancellingIds: new Set(['a']) })));
    expect(screen.getByText('Canceling…')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Cancel the upload/ })).not.toBeInTheDocument();
  });

  it('can be sent again or removed when it failed', () => {
    const { value } = show({ entries: [failed('a')] });
    fireEvent.click(screen.getByRole('button', { name: 'Upload a.mp4 again' }));
    fireEvent.click(screen.getByRole('button', { name: 'Remove a.mp4 from this list' }));
    expect(value.replaceAttempt).toHaveBeenCalledWith('a');
    expect(value.removeEntry).toHaveBeenCalledWith('a');
  });

  it('is never sent twice once its video exists: it leads to the video instead', () => {
    show({ entries: [named('a', { status: 'failed', videoId: 9, videoStatus: 'failed' })] });
    expect(screen.queryByRole('button', { name: /again/ })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'a.mp4' })).toHaveAttribute('href', '/creator-hub/videos?highlight=9');
  });

  it('retries now instead of waiting', () => {
    const { value } = show({ entries: [named('a', { status: 'retry_wait', errorCode: 'NETWORK_ERROR' })] });
    fireEvent.click(screen.getByRole('button', { name: 'Try again now' }));
    expect(value.retryEntry).toHaveBeenCalledWith('a');
  });

  it('asks to sign in again when the session ended', () => {
    const requestSignIn = jest.fn();
    mockSession.mockReturnValue({ requestSignIn });
    show({ entries: [named('a', { status: 'auth_required' })] });
    expect(screen.getByText('Sign in again to continue. Your progress is kept.')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(requestSignIn).toHaveBeenCalled();
  });

  it('takes its file back after a reload', () => {
    const { value } = show({ entries: [named('a', { status: 'reselect_required' })] });
    const chosen = file('a.mp4');
    fireEvent.change(screen.getByLabelText('Choose file', { selector: 'input' }), { target: { files: [chosen] } });
    expect(value.reselectFiles).toHaveBeenCalledWith([chosen]);
  });

  it('shows the title of its draft and opens it', () => {
    mockWorkspace.mockReturnValue(workspace({ items: [draft({ record: { desired: { title: 'My trip', description: null, tags: null } } })] }));
    show({ entries: [named('a', { status: 'reselect_required', creatorDraft: { clientDraftId: 'k1', draftId: 'd1' } })] });
    expect(screen.getByRole('link', { name: 'My trip' })).toHaveAttribute('href', '/creator-hub/uploads/d1');
    // The draft's own page checks the file: it is not asked for here.
    expect(screen.queryByLabelText('Choose file', { selector: 'button' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Choose file' })).not.toBeInTheDocument();
  });
});

it('pauses the next uploads, and only when there are some', () => {
  const { value, rerender } = show({ entries: [working('a')] });
  fireEvent.click(screen.getByRole('button', { name: 'Pause the next uploads' }));
  expect(value.setPaused).toHaveBeenCalledWith(true);
  rerender(ui(queue({ entries: [ready('a')] })));
  expect(screen.queryByRole('button', { name: /Pause/ })).not.toBeInTheDocument();
});
