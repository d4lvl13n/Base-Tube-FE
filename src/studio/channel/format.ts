/** "2026-10-03T09:00Z" → "Oct 3, 2026". The date is read as written: no time zone can shift it. */
export function day(iso?: string | null): string {
  const [year, month, date] = (iso ?? '').slice(0, 10).split('-').map(Number);
  if (!year || !month || !date) return '';
  return new Date(Date.UTC(year, month - 1, date)).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
}

/** 48.91 → 49, 4.13 → 4.1: more digits would claim a precision these comparisons do not have. */
export const roundRatio = (ratio: number): number => (ratio >= 10 ? Math.round(ratio) : Math.round(ratio * 10) / 10);

const amount = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });
export const number = (value: number): string => amount.format(value);
export const percent = (value: number): string => `${amount.format(value)}%`;

/** A list of short things in a sentence: "title, thumbnail". */
export const listed = (items: string[]): string => items.filter(Boolean).join(', ');
