const STEPS: Array<[Intl.RelativeTimeFormatUnit, number]> = [['year', 31_536_000], ['month', 2_592_000], ['week', 604_800], ['day', 86_400], ['hour', 3_600], ['minute', 60]];
const format = new Intl.RelativeTimeFormat('en', { numeric: 'auto', style: 'long' });

/** "2 hours ago", "yesterday". Empty for a date that cannot be read. */
export function timeAgo(date: string | number | Date, now = Date.now()): string {
  const seconds = (new Date(date).getTime() - now) / 1000;
  if (!Number.isFinite(seconds)) return '';
  for (const [unit, size] of STEPS) if (Math.abs(seconds) >= size) return format.format(Math.round(seconds / size), unit);
  return format.format(0, 'second');
}

/** "Dec 22, 2026, 10:32 AM": which one of several made the same day. Empty for a date that cannot be read. */
export const dayAndTime = (date: string | number | Date): string => {
  const read = new Date(date);
  return Number.isFinite(read.getTime()) ? read.toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' }) : '';
};

/** "22 Dec 2026" style dates, in one shape everywhere. */
export const shortDay = (date: string | number | Date): string =>
  new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
