import { EMPTY_PASS } from './passForm';
import type { PassForm } from './types';

/*
 * A new pass is typed for minutes before its draft is saved, and connecting YouTube leaves the
 * site in the middle of it. Until the draft exists, what was typed survives in this tab.
 */
const key = (account: string) => `creator-hub:new-pass:v1:${account}`;

const isForm = (value: unknown): value is PassForm => {
  const form = value as PassForm | null;
  return typeof form?.title === 'string' && Array.isArray(form.src_urls) && form.src_urls.every((row) => typeof row?.value === 'string');
};

export function readKeptForm(account: string): PassForm | null {
  try {
    const value: unknown = JSON.parse(sessionStorage.getItem(key(account)) || 'null');
    // A field left empty is missing from what was stored: it stays empty.
    return isForm(value) ? { ...value, price_tiers: value.price_tiers ?? EMPTY_PASS.price_tiers } : null;
  } catch {
    return null;
  }
}

export function keepForm(account: string, form: PassForm): void {
  try {
    sessionStorage.setItem(key(account), JSON.stringify(form));
  } catch {
    // No room, or storage is off: the form lasts until the page is reloaded.
  }
}

export function forgetForm(account: string): void {
  try {
    sessionStorage.removeItem(key(account));
  } catch {
    // Nothing was kept.
  }
}
