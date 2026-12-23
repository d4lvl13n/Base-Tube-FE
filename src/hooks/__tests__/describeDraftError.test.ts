import { UploadApiError } from '@basetube/api';
import { describeDraftError } from '../useDraftWorkspace';

const failure = (status: number, code: string, message = 'Private draft media storage unavailable') => new UploadApiError(message, status, code, null);
const OURS = 'Something went wrong on our side. Your changes are kept. Try again in a moment.';

it.each([
  ['a server that is not set up', failure(500, 'INTERNAL_ERROR')],
  ['a server that hides its reason', failure(500, 'INTERNAL_ERROR', 'Internal server error')],
  ['a code nobody translated', failure(409, 'DRAFT_REVISION_CONFLICT', 'Draft revision conflict')],
  ['a missing route', failure(404, 'NOT_FOUND', 'Resource not found')],
  // Its usual words promise that an upload starts again by itself: nothing does here.
  ['a busy storage', failure(503, 'STORAGE_UNAVAILABLE')],
  ['a bug', new TypeError('x is undefined')],
])('never repeats what the server says: %s', (_, error) => {
  expect(describeDraftError(error)).toBe(OURS);
});

it('says what it knows', () => {
  expect(describeDraftError(failure(0, 'NETWORK_ERROR', 'Network Error'))).toBe('The connection was lost. Your changes are kept. Try again in a moment.');
  expect(describeDraftError(failure(403, 'CHANNEL_FORBIDDEN'))).toBe('This account can’t change this draft.');
  expect(describeDraftError(failure(410, 'DRAFT_DELETED'))).toBe('This draft no longer exists.');
  expect(describeDraftError(failure(400, 'INVALID_DRAFT_METADATA'))).toBe('Check the title, description and tags, then try again.');
});
