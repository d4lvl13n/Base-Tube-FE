import type { TipId } from '../copy/tips';

/**
 * Which tips an account has read on this browser, and the only one on screen. A tip is read
 * once closed by hand, or once it left the screen after long enough to be read.
 */
const PREFIX = 'thumbnail-studio:tips:v1:';
export const TIP_READ_MS = 2000;

interface OpenTip { account: string; id: TipId; by: string; at: number }

let open: OpenTip | null = null;
let version = 0;
/** Also kept here, for a browser that stores nothing. */
const known = new Map<string, Set<string>>();
const listeners = new Set<() => void>();
const changed = () => { version += 1; listeners.forEach((listener) => listener()); };

export const subscribeTips = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
export const tipsVersion = () => version;

function readTips(account: string): Set<string> {
  const read = known.get(account) ?? new Set<string>();
  known.set(account, read);
  try {
    const stored = JSON.parse(localStorage.getItem(PREFIX + account) || '[]');
    if (Array.isArray(stored)) stored.forEach((id) => read.add(String(id)));
  } catch { /* What is known here is enough. */ }
  return read;
}

export const isTipRead = (account: string, id: TipId) => account === 'anonymous' || readTips(account).has(id);
export const openTip = () => open;

/** Shows it unless another one is there: that one is read first. */
export function offerTip(account: string, id: TipId, by: string, now = Date.now()) {
  if (open || isTipRead(account, id)) return;
  open = { account, id, by, at: now };
  changed();
}

/** Closed by hand, or not needed: the person used what it is about. */
export function markTipRead(account: string, id: TipId) {
  if (isTipRead(account, id)) return;
  const read = readTips(account).add(id);
  try { localStorage.setItem(PREFIX + account, JSON.stringify(Array.from(read))); } catch { /* Known until this tab closes. */ }
  if (open?.account === account && open.id === id) open = null;
  changed();
}

/** What it points at is gone, or the person pressed something else. A tip that only flashed by comes back another time. */
export function leaveTip(by: string, now = Date.now()) {
  if (open?.by !== by) return;
  const { account, id, at } = open;
  if (now - at >= TIP_READ_MS) { markTipRead(account, id); return; }
  open = null;
  changed();
}

/** From the help: every tip shows again, each at its moment. */
export function replayTips(account: string) {
  known.delete(account);
  try { localStorage.removeItem(PREFIX + account); } catch { /* Nothing was stored. */ }
  open = null;
  changed();
}
