/**
 * Going to YouTube and coming back. The server brings the creator to /create-channel; when the
 * trip started from a channel's settings, that page sends them on to where they were.
 */
import { youtubeAuthApi } from '../../../api/youtubeAuth';
import { settingsOf } from './addresses';

const FROM = 'bt.channels.youtubeFrom';

/** Opens Google's page. Rejects when there is no address to go to. */
export async function goToYouTube(fromChannel?: number): Promise<void> {
  const address = await youtubeAuthApi.startOAuth('create');
  if (!address) throw new Error('no address');
  try {
    if (fromChannel) window.sessionStorage.setItem(FROM, String(fromChannel));
    else window.sessionStorage.removeItem(FROM);
  } catch { /* Storage is off: the answer is shown on the page YouTube returns to. */ }
  window.location.href = address;
}

/** The settings the trip started from, if it did not start on /create-channel. */
export function readOrigin(): string | null {
  try {
    const channel = window.sessionStorage.getItem(FROM);
    return channel && settingsOf(channel);
  } catch {
    return null;
  }
}
export function forgetOrigin(): void {
  try { window.sessionStorage.removeItem(FROM); } catch { /* Nothing was written either. */ }
}

type YouTubeAnswer = { linked: true } | { linked: false; code: string };

/**
 * What YouTube answered. It stays in the address until the creator closes it: the app is built
 * again once the account is known, and an answer taken out too early would be lost.
 */
export function readAnswer(params: URLSearchParams): YouTubeAnswer | null {
  const code = params.get('ytError');
  if (code) return { linked: false, code };
  return params.get('ytLinked') ? { linked: true } : null;
}

export function withoutAnswer(params: URLSearchParams): URLSearchParams {
  const rest = new URLSearchParams(params);
  rest.delete('ytError');
  rest.delete('ytLinked');
  return rest;
}
