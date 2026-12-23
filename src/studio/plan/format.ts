import type { ChannelAuditV2PerVideo } from '../../types/ctr';

const LOCALE = 'en-US';
const known = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);
const short = (value: number, unit: number, letter: string) => {
  const amount = value / unit;
  return `${amount >= 100 ? Math.round(amount) : amount.toFixed(1).replace(/\.0$/, '')}${letter}`;
};

/** 8100 → "8.1K", 1284000 → "1.3M". */
export function formatCount(value?: number | null): string {
  const count = known(value) ? value : 0;
  if (Math.abs(count) >= 999_500) return short(count, 1_000_000, 'M');
  if (Math.abs(count) >= 1_000) return short(count, 1_000, 'K');
  return String(count);
}

/** A monthly average: one decimal below 100, whole up to 10,000, then "44.6K". */
export function formatPace(value?: number | null): string {
  if (!known(value)) return '';
  if (value >= 10_000) return formatCount(Math.round(value));
  return value >= 100 ? Math.round(value).toLocaleString(LOCALE) : String(Math.round(value * 10) / 10);
}

/** Seconds → "6:42" or "1:06:42". */
export function formatTime(seconds?: number | null): string {
  if (!known(seconds)) return '';
  const total = Math.max(0, Math.floor(seconds));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const rest = String(total % 60).padStart(2, '0');
  return hours ? `${hours}:${String(minutes).padStart(2, '0')}:${rest}` : `${minutes}:${rest}`;
}

/** "2026-07-09" → "Jul 9". Read as parts, never as a moment: no time zone can shift the day. */
export function formatDay(iso?: string | null): string {
  const [year, month, day] = (iso ?? '').slice(0, 10).split('-').map(Number);
  if (!year || !month || !day) return '';
  return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString(LOCALE, { month: 'short', day: 'numeric', timeZone: 'UTC' });
}

export const youtubeAt = (videoId: string, seconds?: number | null) =>
  `https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}${known(seconds) ? `&t=${Math.floor(seconds)}s` : ''}`;

export const youtubeUrl = (video: Pick<ChannelAuditV2PerVideo, 'videoId' | 'videoUrl'>) => video.videoUrl || youtubeAt(video.videoId);
export const isShort = (video: { videoUrl?: string }) => Boolean(video.videoUrl?.includes('/shorts/'));

export const lowerFirst = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);
export const upperFirst = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** Machine prefixes on an observation mean nothing to a creator. */
export const cleanFact = (value: string) =>
  value
    .replace(/^(Text transcribed by two automated reads|Confirmed visible text|Thumbnail text):\s*/i, '')
    .replace(/^First visual inspection only; verify:\s*/i, '')
    .replace(/\s*Other text is omitted\.?$/i, '')
    .replace(/([”"])\.$/, '$1')
    .replace(/([”"]);\s*(?=[“"])/g, '$1, ')
    .trim();

/** Splits after a sentence end, but not inside a quoted video title. */
export function sentences(text: string): string[] {
  const unclosed = (part: string) => (part.match(/“/g)?.length ?? 0) > (part.match(/”/g)?.length ?? 0);
  return text
    .split(/(?<=[.?!][”"]?)\s+(?=[A-Z“"])/)
    .map((part) => part.trim())
    .filter(Boolean)
    .reduce<string[]>((all, part) => {
      if (all.length && unclosed(all[all.length - 1])) all[all.length - 1] += ` ${part}`;
      else all.push(part);
      return all;
    }, []);
}
