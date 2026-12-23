import type { UserProfile } from '../../../types/user';
import { plainApiError } from '../../../utils/plainApiError';
import { profile } from '../../copy/profile';
import { profileError } from '../profileError';

const text = profile.account;

export interface AccountValues {
  username: string;
  name: string;
  email: string;
}
export type AccountEdits = Partial<AccountValues> & { picture?: File };
export type AccountField = keyof AccountValues | 'picture';
export type AccountErrors = Partial<Record<AccountField, string>>;

/** An account opened with a wallet gets an address made from it: not an email anyone reads. */
const MADE_UP = /@web3\.user$/i;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const USERNAME = /^[A-Za-z0-9_.-]+$/;
const MAX_PICTURE = 5 * 1024 * 1024;
export const PICTURE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export const realEmail = (email: string | null | undefined): string => (email && !MADE_UP.test(email) ? email : '');

export const valuesOf = ({ username, name, email }: UserProfile): AccountValues => ({ username: username ?? '', name: name ?? '', email: realEmail(email) });

/** What differs from the saved profile, without the spaces around it. */
export function changesOf(edits: AccountEdits, saved: AccountValues): AccountEdits {
  const changes: AccountEdits = edits.picture ? { picture: edits.picture } : {};
  for (const field of ['username', 'name', 'email'] as const) {
    const value = edits[field]?.trim();
    if (value !== undefined && value !== saved[field]) changes[field] = value;
  }
  return changes;
}

/** What to correct before sending. A field that was not changed is never refused. */
export function problemsOf({ username, email }: AccountEdits): AccountErrors {
  const errors: AccountErrors = {};
  if (username !== undefined) {
    if (username.length < 3 || username.length > 30) errors.username = text.usernameLength;
    else if (!USERNAME.test(username)) errors.username = text.usernameCharacters;
  }
  if (email !== undefined && !EMAIL.test(email)) errors.email = email ? text.emailWrong : text.emailNeeded;
  return errors;
}

export function pictureProblem(file: File): string | undefined {
  if (!PICTURE_TYPES.includes(file.type)) return text.pictureType;
  return file.size > MAX_PICTURE ? text.pictureSize : undefined;
}

export function asFormData(changes: AccountEdits): FormData {
  const body = new FormData();
  for (const [field, value] of Object.entries(changes)) if (value !== undefined) body.append(field, value);
  return body;
}

/** Why the server refused: on the field to correct when it is known, else for the whole form. */
export function refusalOf(error: unknown, sent: AccountEdits): { errors?: AccountErrors; message?: string } {
  const { status, code } = plainApiError(error, text.saveFailed, { serverText: false });
  // A username or an email that another account holds: the answer does not say which.
  if (status === 422 && code === 'PROFILE_UPDATE_FAILED') {
    if (sent.username !== undefined && sent.email !== undefined) return { message: text.eitherTaken };
    if (sent.username !== undefined) return { errors: { username: text.usernameTaken } };
    if (sent.email !== undefined) return { errors: { email: text.emailTaken } };
  }
  const message = profileError(error, text.saveFailed);
  return code === 'INVALID_FILE_TYPE' ? { errors: { picture: message } } : { message };
}
