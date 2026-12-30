import type { OpenedFile } from '../../../types/passSpace';

/**
 * Taking a file or following a link of a pass. The address is asked for at the press, so it arrives
 * too late for the browser to see a press: a tab opened then would be blocked.
 */

/** A press on a link: its tab is opened at once, and waits for the address. */
export function waitingTab(): Window | null {
  const tab = window.open('', '_blank');
  // The other site must not reach this page.
  if (tab) tab.opener = null;
  return tab;
}

function press(page: Document, url: string, attributes: Partial<Pick<HTMLAnchorElement, 'target' | 'download'>> = {}) {
  const link = page.createElement('a');
  Object.assign(link, { href: url, rel: 'noopener noreferrer', ...attributes });
  page.body.appendChild(link);
  link.click();
  link.remove();
}

/** The server sends a file as a download: this page stays, and nothing is blocked. */
export const download = ({ url, name }: OpenedFile) => press(document, url, { download: name });

/** The tab goes to the link without saying where it comes from. */
export const follow = (tab: Window, { url }: OpenedFile) => press(tab.document, url);
/** From another press, when the browser refused the tab. */
export const openInTab = ({ url }: OpenedFile) => press(document, url, { target: '_blank' });

/** Web addresses only (http: the storage of a computer in development). The server keeps https links only. */
export const isSafe = ({ url }: OpenedFile): boolean => { try { return /^https?:$/.test(new URL(url).protocol); } catch { return false; } };
