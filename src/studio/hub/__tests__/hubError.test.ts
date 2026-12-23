import { PassApiError } from '../../../api/pass';
import { hubError } from '../hubError';

const FAILED = 'Couldn’t do this. Try again.';
const answer = (status: number, error: unknown) => ({ response: { status, data: { success: false, error } } });

it('says what a known refusal means, with our sentence', () => {
  expect(hubError(answer(409, { code: 'API_KEY_LIMIT_REACHED', message: 'max 10' }), FAILED)).toBe('You have the most API keys allowed. Revoke one, then create another.');
  expect(hubError(new PassApiError({ code: 'PREFERENCE_FROZEN', message: 'frozen', action: null, canRetry: false }), FAILED)).toBe('How this pass pays you is already set, so it can’t change.');
});

it.each([
  ['a sentence with a code', answer(500, { code: 'PASS_CREATE_FAILED', message: 'SequelizeDatabaseError: Unknown column' })],
  ['a sentence without a code', answer(500, 'Invalid API Key provided: sk_test_****')],
  ['an answer that is an error and has status 200', answer(200, { code: 'X', message: 'Nope' })],
  ['an error thrown again without its answer', new Error('confirmBuyersWithAccess must be a whole number')],
  ['an error already read by the passes', new PassApiError({ code: null, message: 'V1 sells in EUR only', action: null, canRetry: false })],
])('never shows the server’s text: %s', (_name, error) => {
  expect(hubError(error, FAILED)).toBe(FAILED);
});

it('says what any page can meet', () => {
  expect(hubError(answer(401, { message: 'jwt expired' }), FAILED)).toMatch(/Sign in again/);
  expect(hubError(answer(429, { message: 'RATE' }), FAILED)).toMatch(/Wait a moment/);
  expect(hubError(Object.assign(new Error('Network Error'), { isAxiosError: true, code: 'ERR_NETWORK' }), FAILED)).toMatch(/Check your connection/);
});
