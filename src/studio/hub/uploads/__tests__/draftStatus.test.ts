import type { StatusContext } from '../draftStatus';
import { displayTitle, technicalState } from '../draftStatus';
import { draftSummary } from '../draftSummary';
import { draft, entry, server } from '../../../../tests/fixtures/uploadDrafts';

const CONTEXT: StatusContext = { cancelling: false, heldElsewhere: false, online: true };
const recovery = (action: string, code: string | null = null) => server({ playbackReady: false, transferConfirmed: false, recovery: { action, code, retryAfterSeconds: null } as never });
const sending = (over: object, context: Partial<StatusContext> = {}) => technicalState(draft({ record: { server: server({ transferConfirmed: false, playbackReady: false }) }, entry: entry(over) }), { ...CONTEXT, ...context });

it('counts only bytes that move', () => {
  expect(sending({ status: 'uploading', progress: 42 })).toMatchObject({ label: 'Uploading 42%', percent: 42, transferring: true, action: 'cancel' });
  expect(technicalState(draft({ record: { server: server({ playbackReady: false }) } }), CONTEXT)).toMatchObject({ key: 'received', label: 'Processing', percent: null, transferring: false });
});

it('keeps the same identity while the percentage changes', () => {
  expect(sending({ progress: 10 }).key).toBe(sending({ progress: 90 }).key);
});

it.each([
  ['auth_required', 'Sign in again', 'sign_in'],
  ['reselect_required', 'Needs its file', 'choose_file'],
  ['held', 'Not confirmed yet', 'none'],
  ['failed', 'Upload failed', 'send_again'],
  ['aborted', 'Upload canceled', 'send_again'],
])('asks for the creator when an upload is %s', (status, label, action) => {
  expect(sending({ status })).toMatchObject({ label, action, tone: 'attention' });
});

it('promises to resume only a file that was started in this browser', () => {
  expect(sending({ status: 'reselect_required', lastModified: 5 }).detail).toContain('Only the missing parts are uploaded.');
  expect(sending({ status: 'reselect_required', lastModified: 0 }).detail).toContain('all of it is uploaded again');
});

it('says "canceling" until the server confirms, and never "canceled" when it did not', () => {
  expect(sending({}, { cancelling: true })).toMatchObject({ label: 'Canceling…', action: 'none' });
  expect(sending({ status: 'aborted', errorCode: 'UPLOAD_ABORT_FAILED' })).toMatchObject({ label: 'Not canceled yet', action: 'verify_cancel' });
});

it('waits alone when the connection is lost, and offers to retry for any other cause', () => {
  expect(sending({ status: 'retry_wait', errorCode: 'NETWORK_ERROR' })).toMatchObject({ label: 'Offline', action: 'none' });
  // What the server says is never repeated, and nothing is asked: the upload starts again by itself.
  expect(sending({ status: 'retry_wait', errorCode: 'INTERNAL_ERROR', errorMessage: 'UPLOAD_INTAKE_R2_ENDPOINT is required to use Upload V2 intake storage' }))
    .toMatchObject({ label: 'Trying again soon', detail: 'Something went wrong on our side. The upload starts again by itself.', action: 'retry_now' });
});

it('leaves an upload to the tab that sends it', () => {
  expect(sending({}, { heldElsewhere: true })).toMatchObject({ label: 'Uploading in another tab', action: 'none' });
});

it.each([
  ['retry_processing', 'Processing failed', 'retry_processing'],
  ['replace_file', 'Upload expired', 'send_again'],
  ['reselect_file', 'Needs its file', 'choose_file'],
  ['contact_support', 'Needs our help', 'none'],
])('follows the server when it asks to %s', (action, label, expected) => {
  expect(technicalState(draft({ record: { server: recovery(action) } }), CONTEXT)).toMatchObject({ label, action: expected, tone: 'attention' });
});

it('shows a code only as a reference for support', () => {
  const state = technicalState(draft({ record: { server: recovery('contact_support', 'VIDEO_X12') } }), CONTEXT);
  expect(state.label).not.toContain('VIDEO_X12');
  expect(state.detail).toContain('Give this reference to support: VIDEO_X12');
});

it('names a draft by its title, then its file', () => {
  expect(displayTitle(draft())).toBe('First video');
  expect(displayTitle(draft({ record: { desired: { title: '  ', description: null, tags: null } } }))).toBe('first.mp4');
  expect(displayTitle(draft({ record: { desired: { title: '', description: null, tags: null }, filename: null } }))).toBe('Untitled video');
});

describe('one line in the list', () => {
  const line = (value = draft(), ready = true) => draftSummary(value, technicalState(value, CONTEXT), ready);

  it('says what is wrong before anything else', () => {
    expect(line(draft({ runtime: { save: 'failed' } }))).toMatchObject({ text: 'Not saved', attention: true });
    expect(line(draft({ record: { server: recovery('replace_file') }, runtime: { save: 'failed' } }))).toMatchObject({ text: 'Upload expired', attention: true });
    expect(line(draft({ runtime: { publish: 'failed' } }))).toMatchObject({ text: 'Not published', attention: true });
  });

  it('then where the draft is', () => {
    expect(line()).toMatchObject({ text: 'Ready to publish', attention: false });
    expect(line(draft(), false).text).toBe('Ready to watch');
    expect(line(draft({ record: { server: server({ publicationState: 'published' }) } })).text).toBe('Published');
    expect(line(draft({ runtime: { publish: 'publishing' } })).text).toBe('Publishing…');
  });
});
