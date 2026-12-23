import {
  countryLabel,
  DURATION_BUCKET_ORDER,
  engagementGranularity,
  fillSeries,
  formatCalendarDate,
  formatClock,
  formatDateKey,
  formatDuration,
  formatWatchTime,
  growthGranularity,
  isVisibleComment,
  per100Views,
  readCount,
  sumCounts,
  viewCountingText,
  viewsByLocalHour,
  viewsByWeekday,
  weightedPercentWatched,
} from '../metrics';

describe('counts', () => {
  it('reads what the server sent, and never takes a missing count for 0', () => {
    expect([4, '4', 0].map(readCount)).toEqual([4, 4, 0]);
    expect([null, undefined, '', true, NaN, 'many'].map(readCount)).toEqual([null, null, null, null, null, null]);
  });

  it('adds the whole period instead of reading the last day', () => {
    expect(sumCounts([{ date: '2026-08-23', count: 5 }, { date: '2026-08-24', count: 0 }, { date: '2026-08-25', count: 3 }])).toBe(8);
    expect([sumCounts(), sumCounts(null), sumCounts([]), sumCounts([{ date: 'x', count: NaN }])]).toEqual([0, 0, 0, 0]);
  });

  it('gives a rate from 100 views only, and never caps it', () => {
    // 25 likes and comments on 19 views would read "131.6%".
    expect(per100Views(25, 19)).toBeNull();
    expect(per100Views(42, 0)).toBeNull();
    expect(per100Views(null, 500)).toBeNull();
    expect(per100Views(42, 200)).toBe('21');
    expect(per100Views(7, 300)).toBe('2.3');
    expect(per100Views(150, 100)).toBe('150');
  });
});

describe('the part of a video that is watched', () => {
  const group = (durationCategory: string, retentionRate: number, viewCount: number) => ({ durationCategory, retentionRate, viewCount });

  it('weighs every view the same', () => {
    // 1,000 views at 20% and 1 view at 100% is about 20%, not 60%.
    expect(weightedPercentWatched([group('short', 20, 1000), group('long', 100, 1)])).toBeCloseTo(20.08, 2);
    expect(weightedPercentWatched([group('short', 50, 10), group('long', 0, 0)])).toBe(50);
  });

  it('is unknown without views, and stays between 0 and 100', () => {
    expect([weightedPercentWatched([]), weightedPercentWatched(undefined), weightedPercentWatched([group('short', 50, 0)])]).toEqual([null, null, null]);
    expect(weightedPercentWatched([group('short', 480, 3)])).toBe(100);
  });

  it('keeps the groups of lengths in order', () => {
    expect(DURATION_BUCKET_ORDER).toEqual(['very_short', 'short', 'medium', 'long']);
  });
});

describe('lengths of time', () => {
  it('writes whole seconds, minutes and hours one way', () => {
    expect([0, -5, 37.3333, 89.6, 120, 3600, 3900].map(formatDuration)).toEqual(['0 s', '0 s', '37 s', '1 min 30 s', '2 min', '1 h', '1 h 5 min']);
    // Never "1 h 60 min".
    expect(formatDuration(3600 + 59 * 60 + 40)).toBe('2 h');
    expect([null, undefined, NaN].map(formatDuration)).toEqual(['—', '—', '—']);
  });

  it('speaks in minutes for a new channel and in hours after that', () => {
    expect(formatWatchTime(79, 0)).toBe('1 min 19 s');
    expect(formatWatchTime(5400, 1.5)).toBe('1.5 hours');
    expect(formatWatchTime(undefined, 2.3)).toBe('2.3 hours');
    expect(formatWatchTime(null, NaN)).toBe('0.0 hours');
  });
});

describe('dates', () => {
  const zone = process.env.TZ;
  afterEach(() => { process.env.TZ = zone; });

  it('prints the day it was given, even west of UTC', () => {
    process.env.TZ = 'America/Los_Angeles';
    expect(formatDateKey('2026-11-10')).toBe('Nov 10');
    expect(formatDateKey('2026-11-10', 'week')).toBe('Nov 10, 2026');
    expect(formatDateKey('2026-11-01', 'month')).toBe('Nov 2026');
    expect(formatCalendarDate('2026-11-14T00:00:00.000Z')).toBe('Nov 14, 2026');
  });

  it('leaves alone what is not a date', () => {
    expect(formatDateKey('2026-W45')).toBe('2026-W45');
    expect(formatDateKey(undefined)).toBe('');
    expect(formatCalendarDate('later')).toBeNull();
    expect(formatCalendarDate('2026-13-01')).toBeNull();
  });
});

describe('a series over time', () => {
  // Thursday, November 12, 2026, 15:00 UTC.
  const NOW = Date.UTC(2026, 10, 12, 15, 0, 0);

  it('covers the 8 days a period of 7 days touches, with 0 for the days left out', () => {
    const days = fillSeries([{ date: '2026-11-10', count: 3 }], 'day', 7, NOW);
    expect(days).toHaveLength(8);
    expect(days[0]).toEqual({ date: '2026-11-05', count: 0 });
    expect(days[7]).toEqual({ date: '2026-11-12', count: 0 });
    expect(days.find(({ date }) => date === '2026-11-10')?.count).toBe(3);
    expect(fillSeries(days, 'day', 7, NOW)).toEqual(days);
  });

  it('runs from the first week to this one for all time', () => {
    expect(fillSeries([{ date: '2026-10-19', count: 2 }, { date: '2026-11-02', count: 1 }], 'week', null, NOW)).toEqual([
      { date: '2026-10-19', count: 2 },
      { date: '2026-10-26', count: 0 },
      { date: '2026-11-02', count: 1 },
      { date: '2026-11-09', count: 0 },
    ]);
  });

  it('adds two rows of the same month', () => {
    expect(fillSeries([{ date: '2026-09-01', count: 1 }, { date: '2026-09-15', count: 2 }], 'month', null, NOW)).toEqual([
      { date: '2026-09-01', count: 3 },
      { date: '2026-10-01', count: 0 },
      { date: '2026-11-01', count: 0 },
    ]);
  });

  it('keeps a date after today, and drops a row without one', () => {
    expect(fillSeries([{ date: '2026-11-13', count: 1 }], 'day', 7, NOW).pop()).toEqual({ date: '2026-11-13', count: 1 });
    expect(fillSeries([{ date: 'Point 1', count: 4 }], 'week', null, NOW)).toEqual([]);
    expect(fillSeries(null, 'month', null, NOW)).toEqual([]);
  });

  it('is counted the way the server says it is', () => {
    expect(growthGranularity({ granularity: 'month' }, '7d')).toBe('month');
    expect(growthGranularity({}, 'all')).toBe('month');
    expect(growthGranularity(undefined, '30d')).toBe('day');
    expect(engagementGranularity('week', '7d')).toBe('week');
    expect(engagementGranularity('daily', 'all')).toBe('day');
    expect(engagementGranularity(undefined, 'all')).toBe('week');
    expect(engagementGranularity(null, '30d')).toBe('day');
  });
});

describe('when people watch', () => {
  it('puts the days from Monday to Sunday: the server starts at 1, Sunday', () => {
    expect(viewsByWeekday([{ dayOfWeek: 1, viewCount: 7 }, { dayOfWeek: 2, viewCount: 4 }, { dayOfWeek: 0, viewCount: 9 }])).toEqual([4, 0, 0, 0, 0, 0, 7]);
    expect(viewsByWeekday(undefined)).toEqual([0, 0, 0, 0, 0, 0, 0]);
  });

  it('moves the UTC hours to the clock of the creator', () => {
    const at = (offset: number) => viewsByLocalHour([{ hour: 23, viewCount: 5 }], offset);
    const found = (offset: number) => at(offset).filter(({ count }) => count).map(({ minute }) => formatClock(minute));
    expect(at(0)).toHaveLength(24);
    expect(at(60)[0]).toEqual({ minute: 0, count: 5 });
    expect(found(-480)).toEqual(['3 PM']);
    expect(found(330)).toEqual(['4:30 AM']);
    expect([0, 12 * 60, 13 * 60 + 5].map(formatClock)).toEqual(['12 AM', '12 PM', '1:05 PM']);
  });
});

describe('words', () => {
  it('says the rule of the server, and that own views count when it does not', () => {
    const complete = 'A view counts after 30 seconds of playback. Your own views count like any other viewer’s.';
    expect(viewCountingText({ summary: complete })).toBe(complete);
    expect(viewCountingText({ summary: 'A view counts after 30 seconds.' })).toBe('A view counts after 30 seconds. Your own views count like any viewer’s.');
    expect(viewCountingText(undefined)).toMatch(/^A view counts once .*Your own views count like any viewer’s\.$/);
  });

  it('names a country the server could not find "Unknown"', () => {
    expect(countryLabel({ country: 'Unknown', countryCode: 'ZZ' })).toBe('Unknown');
    expect(countryLabel({ country: 'France', countryCode: 'FR' })).toBe('France');
    expect(countryLabel({ country: '', countryCode: 'fr' })).toBe('FR');
  });

  it('never brings back a deleted or hidden comment', () => {
    expect([{ id: 1 }, { status: 'approved' }, { status: 'flagged' }].every(isVisibleComment)).toBe(true);
    expect([null, { status: 'hidden' }, { status: 'removed' }, { status: 'DELETED' }, { deletedAt: '2026-11-01T00:00:00Z' }, { is_deleted: true }, { hidden: true }].some(isVisibleComment)).toBe(false);
  });
});
