import type { UserProfile } from '../../../types/user';
import { asFormData, changesOf, pictureProblem, problemsOf, refusalOf, valuesOf } from '../account/accountForm';

const account: UserProfile = { id: 'u1', username: 'ada', name: 'Ada', email: 'ada@example.com', profile_image_url: null, createdAt: '', updatedAt: '' };
const saved = valuesOf(account);
const failure = (status: number, code: string, message = 'The server’s own text') => ({ response: { status, data: { success: false, error: { code, message } } } });
const file = (type: string, size = 10) => { const made = new File(['x'], 'me', { type }); Object.defineProperty(made, 'size', { value: size }); return made; };

it('shows no email for an account that never gave one', () => {
  expect(valuesOf({ ...account, email: '0xabc@web3.user', name: null })).toEqual({ username: 'ada', name: '', email: '' });
});

it('sends only what changed, without the spaces around it', () => {
  expect(changesOf({ username: ' ada ', name: ' Ada L ' }, saved)).toEqual({ name: 'Ada L' });
  expect(Array.from(asFormData({ name: 'Ada L' }).entries())).toEqual([['name', 'Ada L']]);
});

it.each([
  [{ username: 'ab' }, { username: 'Use 3 to 30 characters.' }],
  [{ username: 'ada lovelace' }, { username: 'Use only letters, numbers, dots, dashes and underscores.' }],
  [{ email: '' }, { email: 'Enter your email address.' }],
  [{ email: 'ada' }, { email: 'Enter a full email address, like name@example.com.' }],
  [{ username: 'ada.l_2-x', email: 'a@b.co' }, {}],
  [{ name: 'Ada' }, {}],
])('checks %j before sending', (changes, errors) => expect(problemsOf(changes)).toEqual(errors));

it('refuses a picture the server would refuse', () => {
  expect(pictureProblem(file('image/gif'))).toBe('Use a JPEG, PNG or WebP image.');
  expect(pictureProblem(file('image/png', 6 * 1024 * 1024))).toMatch(/over 5 MB/);
  expect(pictureProblem(file('image/webp'))).toBeUndefined();
});

it('puts a taken username or email on its own field', () => {
  const taken = failure(422, 'PROFILE_UPDATE_FAILED');
  expect(refusalOf(taken, { username: 'bob' })).toEqual({ errors: { username: 'This username is taken. Choose another one.' } });
  expect(refusalOf(taken, { email: 'b@b.co' })).toEqual({ errors: { email: 'Another account uses this email address.' } });
  expect(refusalOf(taken, { username: 'bob', email: 'b@b.co' }).message).toMatch(/this username or this email address/);
});

it('says every other refusal in our words, never the server’s', () => {
  expect(refusalOf(failure(400, 'INVALID_FILE_TYPE'), { picture: file('image/png') })).toEqual({ errors: { picture: 'Use a JPEG, PNG or WebP image.' } });
  expect(refusalOf(failure(500, 'PROFILE_IMAGE_UPLOAD_FAILED'), {}).message).toMatch(/^The picture couldn’t be uploaded/);
  expect(refusalOf(failure(500, 'SOMETHING_NEW'), { name: 'x' }).message).toMatch(/^Your profile wasn’t saved/);
});
