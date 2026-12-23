import { billing } from '../copy/billing';

const { back } = billing.success;
const LIBRARY = '/ai-thumbnails/projects';

/** The words of the button that leaves the payment page, by where it leads. */
export function wayBackLabel(path: string): string {
  const pathname = path.split(/[?#]/)[0];
  if (pathname === LIBRARY) return back.library;
  if (pathname.startsWith('/ai-thumbnails/generate')) return back.create;
  if (pathname.startsWith(`${LIBRARY}/batch`)) return back.batch;
  if (pathname.startsWith('/ai-thumbnails/settings') || pathname.startsWith(`${LIBRARY}/profiles`)) return back.settings;
  if (pathname.startsWith(`${LIBRARY}/`)) return back.project;
  if (/^\/ai-thumbnails\/(?:audit|channel-audit|history)/.test(pathname)) return back.audit;
  if (pathname.startsWith('/ai-thumbnails/gallery')) return back.images;
  return back.other;
}
