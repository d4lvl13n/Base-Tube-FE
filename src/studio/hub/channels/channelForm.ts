import type { Channel } from '../../../types/channel';
import { handleValidation } from '../../../types/channel';
import { hasEditorContent, plainTextToEditorHtml } from '../../../utils/descriptionText';
import { stripHandleSuffix } from '../../../utils/handleUtils';
import { hubChannels } from '../../copy/hubChannels';
import type { HandleStatus } from './useHandleStatus';

const text = hubChannels.fields;

export const LINKS = ['facebook_link', 'instagram_link', 'twitter_link'] as const;

export interface ChannelValues {
  name: string;
  /** Without its ".base" ending. */
  handle: string;
  /** HTML. */
  description: string;
  facebook_link: string;
  instagram_link: string;
  twitter_link: string;
  /** A new banner. The saved one is not a value: it can be replaced, not removed. */
  channel_image: File | null;
}
export type ChannelField = keyof ChannelValues;
/** Only what was changed: what was not touched follows the saved channel. */
export type ChannelEdits = Partial<ChannelValues>;
export type FieldErrors = Partial<Record<ChannelField, string>>;

export const EMPTY: ChannelValues = { name: '', handle: '', description: '', facebook_link: '', instagram_link: '', twitter_link: '', channel_image: null };

/** A description from YouTube is plain text: the editor would lose its line breaks. */
const asHtml = (description = '') => (/<[a-z!/][^>]*>/i.test(description) ? description : plainTextToEditorHtml(description));

export const valuesOf = (channel: Channel): ChannelValues => ({
  name: channel.name,
  handle: stripHandleSuffix(channel.handle),
  description: asHtml(channel.description ?? ''),
  facebook_link: channel.facebook_link ?? '',
  instagram_link: channel.instagram_link ?? '',
  twitter_link: channel.twitter_link ?? '',
  channel_image: null,
});

/** What a person types, turned into a handle the way the server does it. */
export const asHandle = (typed: string): string =>
  typed.trimStart().toLowerCase()
    .replace(/\.base\s*$/, '')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9_]+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_/, '')
    .slice(0, handleValidation.maxLength);

/** "Nina Bold!" gives "nina_bold". */
export const handleFrom = (name: string): string => asHandle(name).replace(/_$/, '');

/** A full web address, or null. Only http and https: the public page makes a link of it. */
export function asLink(typed: string): string | null {
  const value = typed.trim();
  if (!value) return '';
  try {
    const url = new URL(/^[a-z][a-z0-9+.-]*:/i.test(value) ? value : `https://${value}`);
    return /^https?:$/.test(url.protocol) && url.hostname.includes('.') ? url.href : null;
  } catch {
    return null;
  }
}

const BANNER_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const BANNER_LIMIT = 3 * 1024 * 1024;
export const bannerProblem = (file: File): string | undefined =>
  !BANNER_TYPES.includes(file.type) ? text.bannerType : file.size > BANNER_LIMIT ? text.bannerSize : undefined;

/** What must be corrected before the channel can be sent. A handle that could not be checked is left to the server. */
export function problemsOf(values: ChannelValues, handle: HandleStatus): FieldErrors {
  const found: FieldErrors = {};
  if (values.name.trim().length < 3) found.name = text.nameShort;
  if (handle === 'short') found.handle = text.handleShort;
  if (handle === 'taken') found.handle = text.handleTaken;
  for (const link of LINKS) if (asLink(values[link]) === null) found[link] = text.linkWrong;
  return found;
}

/** The values as they are sent and compared: trimmed, with full links, and no empty paragraphs. */
const sent = (values: ChannelValues): ChannelValues => ({
  ...values,
  name: values.name.trim(),
  handle: handleFrom(values.handle),
  description: hasEditorContent(values.description) ? values.description : '',
  ...Object.fromEntries(LINKS.map((link) => [link, asLink(values[link]) ?? values[link].trim()])),
});

/** The fields that differ from the saved channel. */
export function changesOf(values: ChannelValues, saved: ChannelValues): ChannelEdits {
  const [now, before] = [sent(values), sent(saved)];
  return Object.fromEntries(Object.entries(now).filter(([field, value]) => value !== before[field as ChannelField]));
}

/** Only what changed is sent. An emptied field is sent empty, which is how the server clears it. */
export function asFormData(changes: ChannelEdits): FormData {
  const form = new FormData();
  for (const [field, value] of Object.entries(changes)) if (value !== null) form.append(field, value);
  return form;
}
