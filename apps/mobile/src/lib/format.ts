/** H:MM:SS or M:SS. */
export function formatDuration(seconds?: number | null): string {
  if (!seconds || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const rest = String(total % 60).padStart(2, '0');
  return hours > 0 ? `${hours}:${String(minutes).padStart(2, '0')}:${rest}` : `${minutes}:${rest}`;
}

const STEPS: ReadonlyArray<[string, number]> = [['year', 31_536_000], ['month', 2_592_000], ['week', 604_800], ['day', 86_400], ['hour', 3_600], ['minute', 60]];

/** "2 hours ago". Empty for a date that cannot be read. */
export function timeAgo(date?: string | null, now = Date.now()): string {
  const seconds = date ? (now - new Date(date).getTime()) / 1000 : NaN;
  if (!Number.isFinite(seconds)) return '';
  for (const [unit, size] of STEPS) {
    if (seconds < size) continue;
    const value = Math.round(seconds / size);
    return `${value} ${unit}${value === 1 ? '' : 's'} ago`;
  }
  return 'now';
}

/** "Dec 22, 2026". */
export function shortDay(date?: string | null): string {
  const read = date ? new Date(date) : null;
  return read && Number.isFinite(read.getTime()) ? read.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '';
}

/** USD/EUR price from cents. The price written by the server wins. */
export function formatPrice(priceCents?: number | null, currency = 'USD', formatted?: string | null): string {
  if (formatted) return formatted;
  const amount = (priceCents || 0) / 100;
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: currency || 'USD', maximumFractionDigits: amount % 1 === 0 ? 0 : 2 }).format(amount);
}

/** A description is written as a web text: here, only its words. */
export function plainText(text?: string | null): string {
  if (!text) return '';
  return text
    .replace(/<\s*(br|\/p|\/div|\/li|\/h[1-6])\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, '’').replace(/&amp;/g, '&')
    .replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n')
    .trim();
}
