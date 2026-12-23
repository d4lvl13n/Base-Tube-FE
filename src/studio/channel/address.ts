/** What the address and the browser storage say about a channel audit. */

/** /ai-thumbnails/channel-audit?audit=<id> opens a saved report. */
export function readAuditId(search: string): number | null {
  const id = Number(new URLSearchParams(search).get('audit'));
  return Number.isInteger(id) && id > 0 ? id : null;
}

/** The parts of the address that belong to an open report. */
export const REPORT_PARAMS = ['audit', 'view', 'video', 'reference'] as const;

/**
 * Written in the history entries the page makes itself, so they are not mistaken for a new
 * visit. A plain address without this mark (the Channel tab, a link) means "show the form".
 */
export const KEPT = { channelAudit: 'kept' } as const;
export const isKept = (state: unknown): boolean =>
  Boolean(state && typeof state === 'object' && (state as { channelAudit?: string }).channelAudit === KEPT.channelAudit);

export type YouTubeReturn = { kind: 'linked' } | { kind: 'error'; code: string };

/** YouTube sends the creator back with ?ytLinked=1 or ?ytError=<code>. */
export function readYouTubeReturn(search: string): YouTubeReturn | null {
  const params = new URLSearchParams(search);
  const error = params.get('ytError');
  if (error) return { kind: 'error', code: error };
  return params.get('ytLinked') ? { kind: 'linked' } : null;
}

const LAST_CHANNEL_KEY = 'bt.channelAudit.lastUrl';

/** The channel audited before leaving for Google, so it can be audited again in one click. */
export function readLastChannel(account: string): string {
  try {
    return window.sessionStorage.getItem(`${LAST_CHANNEL_KEY}:${account}`) || '';
  } catch {
    return '';
  }
}
export function rememberChannel(account: string, channel: string): void {
  try {
    window.sessionStorage.setItem(`${LAST_CHANNEL_KEY}:${account}`, channel);
  } catch {
    /* Storage is off: only the prefill is lost. */
  }
}

/** "https://www.youtube.com/@ninabold" and "@ninabold" are both shown as "@ninabold". */
export function channelName(reference: string): string {
  const handle = reference.match(/@[^\s/?#]+/);
  if (handle) return handle[0];
  return reference.trim().replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, '');
}
