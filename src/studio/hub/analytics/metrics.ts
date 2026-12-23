/*
 * The arithmetic of a channel's statistics, away from the screens so it can be tested.
 *
 *  - A total is the sum over the period, never the last point.
 *  - A rate compares two numbers of the same period. When it cannot be computed honestly
 *    the answer is null, and the screen says nothing rather than 0.
 *  - The server counts days, weeks and months in UTC. Their keys are calendar dates, not
 *    moments: they are never moved to another time zone.
 */
import { hubAnalytics } from '../../copy/hubAnalytics';

// The old Analytics tabs still read their own words from here. This line goes away with their folder.

export interface TrendPoint {
  date: string;
  count: number;
}

export type SeriesGranularity = 'day' | 'week' | 'month';

// ---- Counts ----

/** Reads a count from an answer without trusting its type. What is missing is null, not 0. */
export const readCount = (value: unknown): number | null => {
  if (value === null || value === undefined || value === '' || typeof value === 'boolean') return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
};

/** The total over the whole period. */
export const sumCounts = (series?: readonly TrendPoint[] | null): number =>
  (series ?? []).reduce((total, point) => total + (readCount(point?.count) ?? 0), 0);

/** Below this many views, likes can outnumber views ("131%"): the counts stand on their own. */
export const MIN_VIEWS_FOR_RATE = 100;

/** "3.5" per 100 views, or null when there are too few views to say it. Never capped. */
export const per100Views = (part: number | null, views: number | null): string | null =>
  part === null || views === null || views < MIN_VIEWS_FOR_RATE
    ? null
    : ((part / views) * 100).toLocaleString('en-US', { maximumFractionDigits: 1 });

export interface RetentionBucket {
  durationCategory: string;
  retentionRate: number;
  viewCount: number;
}

/** The groups of video lengths the server sends: up to 1, 5 and 20 minutes, then longer. */
export const DURATION_BUCKET_ORDER = ['very_short', 'short', 'medium', 'long'] as const;

/**
 * The part of a video a view plays, on average. Every view weighs the same: one view of a long
 * video must not count as much as a thousand views of the short ones. Null without any view.
 */
export const weightedPercentWatched = (buckets?: readonly RetentionBucket[] | null): number | null => {
  let views = 0;
  let weighted = 0;
  for (const bucket of buckets ?? []) {
    const bucketViews = Number(bucket?.viewCount);
    const rate = Number(bucket?.retentionRate);
    if (!(bucketViews > 0) || !Number.isFinite(rate)) continue;
    views += bucketViews;
    weighted += rate * bucketViews;
  }
  return views > 0 ? Math.min(100, Math.max(0, weighted / views)) : null;
};

// ---- Lengths of time ----

/** One way to write a length of time: "45 s", "1 min 30 s", "2 h 5 min". A dash when there is none. */
export const formatDuration = (seconds: number | null | undefined): string => {
  if (seconds === null || seconds === undefined || !Number.isFinite(seconds)) return '—';
  const whole = Math.max(0, Math.round(seconds));
  if (whole < 60) return `${whole} s`;
  if (whole < 3600) {
    const rest = whole % 60;
    return rest === 0 ? `${Math.floor(whole / 60)} min` : `${Math.floor(whole / 60)} min ${rest} s`;
  }
  const minutes = Math.round(whole / 60);
  const rest = minutes % 60;
  return rest === 0 ? `${Math.floor(minutes / 60)} h` : `${Math.floor(minutes / 60)} h ${rest} min`;
};

/**
 * Watch time. The first week of a channel is "1 min 19 s", not "0.0 hours". The hours, already
 * rounded, are only read when the server did not send the seconds.
 */
export const formatWatchTime = (seconds: number | null | undefined, hours: number): string => {
  if (typeof seconds === 'number' && Number.isFinite(seconds)) {
    const whole = Math.max(0, Math.round(seconds));
    return whole < 3600 ? formatDuration(whole) : `${(whole / 3600).toFixed(1)} hours`;
  }
  return `${(Number.isFinite(hours) ? hours : 0).toFixed(1)} hours`;
};

// ---- Dates ----

const DATE_KEY = /^(\d{4})-(\d{2})(?:-(\d{2}))?/;
const DAY_MS = 86_400_000;

/** The UTC midnight a key stands for ("2026-11-10", or "2026-11" for its first day), or null. */
const readDateKey = (key: string | null | undefined): number | null => {
  const [, year, month, day = '01'] = DATE_KEY.exec(String(key ?? '')) ?? [];
  if (!year || Number(month) < 1 || Number(month) > 12 || Number(day) < 1 || Number(day) > 31) return null;
  return Date.UTC(Number(year), Number(month) - 1, Number(day));
};
const toDateKey = (time: number) => new Date(time).toISOString().slice(0, 10);

const FORMATS: Record<SeriesGranularity, Intl.DateTimeFormatOptions> = {
  day: { month: 'short', day: 'numeric' },
  week: { month: 'short', day: 'numeric', year: 'numeric' },
  month: { month: 'short', year: 'numeric' },
};
const write = (time: number, granularity: SeriesGranularity) => new Date(time).toLocaleDateString('en-US', { ...FORMATS[granularity], timeZone: 'UTC' });

/** "Nov 10" (day), "Nov 10, 2026" (week) or "Nov 2026" (month). What is not a key comes back unchanged. */
export const formatDateKey = (key: string | null | undefined, granularity: SeriesGranularity = 'day'): string => {
  const time = readDateKey(key);
  return time === null ? String(key ?? '') : write(time, granularity);
};

/** "Nov 10, 2026" for a key or a timestamp (its UTC day), or null. */
export const formatCalendarDate = (value: string | null | undefined): string | null => {
  const time = readDateKey(value);
  return time === null ? null : write(time, 'week');
};

// ---- Series over time ----

/** The start of the day, week (Monday) or month a moment is in. */
const startOf = (time: number, granularity: SeriesGranularity): number => {
  const date = new Date(time);
  if (granularity === 'month') return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1);
  const day = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
  return granularity === 'week' ? day - ((new Date(day).getUTCDay() + 6) % 7) * DAY_MS : day;
};

const nextAfter = (time: number, granularity: SeriesGranularity): number => {
  if (granularity === 'day') return time + DAY_MS;
  if (granularity === 'week') return time + 7 * DAY_MS;
  const date = new Date(time);
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 1);
};

/** A broken date must not turn one chart into a million points. */
const MAX_POINTS = 2000;

/**
 * A series with every missing day, week or month in it as 0, oldest first.
 *
 * With `days`, it covers the N + 1 UTC days that a period of N days touches, as the server does:
 * the first and the last are not full days. Without, it runs from the first date to today. Values
 * of the same day are added; rows without a date are left out.
 */
export const fillSeries = (
  points: readonly TrendPoint[] | null | undefined,
  granularity: SeriesGranularity,
  days?: number | null,
  now: number = Date.now(),
): TrendPoint[] => {
  const counts = new Map<number, number>();
  for (const point of points ?? []) {
    const time = readDateKey(point?.date);
    if (time === null) continue;
    const key = granularity === 'month' ? startOf(time, 'month') : time;
    counts.set(key, (counts.get(key) ?? 0) + (readCount(point.count) ?? 0));
  }
  const end = startOf(now, granularity);
  const rolling = granularity === 'day' && typeof days === 'number' && days > 0;
  if (!rolling && counts.size === 0) return [];
  const start = rolling ? end - days * DAY_MS : Math.min(...Array.from(counts.keys(), (time) => startOf(time, granularity)));

  // A date after today (the browser's clock is late) is still data.
  const times = new Set(counts.keys());
  for (let time = start, made = 0; time <= end && made < MAX_POINTS; time = nextAfter(time, granularity), made += 1) times.add(time);
  return Array.from(times).sort((a, b) => a - b).map((time) => ({ date: toDateKey(time), count: counts.get(time) ?? 0 }));
};

const declaredGranularity = (value: string | null | undefined): SeriesGranularity | null => {
  const [found] = (['day', 'week', 'month'] as const).filter((name) => String(value ?? '').toLowerCase().startsWith(name));
  return found ?? (String(value ?? '').toLowerCase() === 'daily' ? 'day' : null);
};

/** How the growth series are counted: what the server says, else by month for all time and by day otherwise. */
export const growthGranularity = (metrics: { granularity?: string | null } | null | undefined, period: '7d' | '30d' | 'all'): 'day' | 'month' => {
  const declared = declaredGranularity(metrics?.granularity);
  return declared === 'day' || declared === 'month' ? declared : period === 'all' ? 'month' : 'day';
};

/** How likes, comments and shares are counted: what the server says, else by week for all time and by day otherwise. */
export const engagementGranularity = (declared: string | null | undefined, period: '7d' | '30d' | 'all'): SeriesGranularity =>
  declaredGranularity(declared) ?? (period === 'all' ? 'week' : 'day');

// ---- When people watch ----

/** Views from Monday to Sunday. The server numbers the days from 1, Sunday (UTC). */
export const viewsByWeekday = (rows: ReadonlyArray<{ dayOfWeek: number; viewCount: number }> | undefined): number[] => {
  const views = Array<number>(7).fill(0);
  for (const { dayOfWeek, viewCount } of rows ?? []) {
    if (dayOfWeek >= 1 && dayOfWeek <= 7) views[(Number(dayOfWeek) + 5) % 7] += readCount(viewCount) ?? 0;
  }
  return views;
};

const HOURS = 24;

/**
 * Views for each hour of the day as the creator's clock shows it, from midnight. The server counts
 * in UTC. Where the clock is a half hour off, each hour starts at the half ("5:30 AM").
 */
export const viewsByLocalHour = (
  rows: ReadonlyArray<{ hour: number; viewCount: number }> | undefined,
  minutesFromUtc: number = -new Date().getTimezoneOffset(),
): Array<{ minute: number; count: number }> => {
  const day = HOURS * 60;
  const counts = Array<number>(HOURS).fill(0);
  for (const { hour, viewCount } of rows ?? []) if (hour >= 0 && hour < HOURS) counts[hour] += readCount(viewCount) ?? 0;
  return counts
    .map((count, hour) => ({ minute: (((hour * 60 + minutesFromUtc) % day) + day) % day, count }))
    .sort((a, b) => a.minute - b.minute);
};

/** "5 AM", "5:30 PM" for a minute of the day. */
export const formatClock = (minute: number): string => {
  const hour = Math.floor(minute / 60);
  const rest = minute % 60;
  return `${hour % 12 || 12}${rest ? `:${String(rest).padStart(2, '0')}` : ''} ${hour < 12 ? 'AM' : 'PM'}`;
};

// ---- Words the server leaves to us ----

/**
 * How views are counted: the server's own sentence, or the same rule without its numbers while that
 * has not arrived. Said once on a page.
 */
export const viewCountingText = (rules: { summary?: string | null } | null | undefined): string => {
  const summary = typeof rules?.summary === 'string' ? rules.summary.trim() : '';
  if (/own views/i.test(summary)) return summary;
  return `${summary || hubAnalytics.counting.rule} ${hubAnalytics.counting.ownViews}`;
};

/** A country's name; "ZZ" is one the server could not find. */
export const countryLabel = (row: { country?: string | null; countryCode?: string | null }): string =>
  !row.countryCode || row.countryCode.toUpperCase() === 'ZZ'
    ? hubAnalytics.audience.unknownCountry
    : row.country?.trim() || row.countryCode.toUpperCase();

const HIDDEN_COMMENTS = new Set(['hidden', 'removed', 'deleted']);

/** False for a comment that was deleted or hidden: it must never come back on screen. */
export const isVisibleComment = (comment: unknown): boolean => {
  if (!comment || typeof comment !== 'object') return false;
  const fields = comment as Record<string, unknown>;
  if (fields.deletedAt || fields.deleted_at) return false;
  if ([fields.isDeleted, fields.is_deleted, fields.deleted, fields.hidden, fields.isHidden].includes(true)) return false;
  return !HIDDEN_COMMENTS.has(String(fields.status ?? '').toLowerCase());
};
