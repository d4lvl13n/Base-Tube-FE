import { cleanFact, formatCount, formatDay, formatPace, formatTime, sentences } from '../format';
import { readNumbers, videoFinder } from '../readNumbers';
import { planParts, readPlan } from '../readPlan';

const video = (videoId: string, views: number, viewsPerMonth?: number) => ({ videoId, title: `Video ${videoId}`, thumbnailUrl: `/${videoId}.jpg`, videoUrl: '', views, viewsPerMonth, observed: [], hypothesis: '', experimentId: null });
const group = (key: string, label: string, medianViewsPerMonth: number | null, count = 4) => ({ key, label, count, datedCount: count, videoIds: [], medianViews: 100, medianViewsPerMonth, minViews: 1, maxViews: 2, bestVideoId: null });
const numbersOf = (audit: any) => readNumbers(audit, videoFinder(audit));

describe('numbers and words', () => {
  it('writes counts, monthly averages and moments the way YouTube does', () => {
    expect([7, 1000, 8100, 445_000, 999_600, 1_284_000].map(formatCount)).toEqual(['7', '1K', '8.1K', '445K', '1M', '1.3M']);
    expect([1.96, 19.7, 140.6, 2592, 44_600].map(formatPace)).toEqual(['2', '19.7', '141', '2,592', '44.6K']);
    expect([3.4, 65, 3661].map(formatTime)).toEqual(['0:03', '1:05', '1:01:01']);
    expect(formatPace(null)).toBe('');
  });

  it('reads a day as written, in every time zone', () => {
    expect(formatDay('2026-07-01T23:30:00Z')).toBe('Jul 1');
    expect(formatDay('not a day')).toBe('');
  });

  it('takes machine prefixes off an observation', () => {
    expect(cleanFact('Confirmed visible text: “GO”; “NOW”. Other text is omitted.')).toBe('“GO”, “NOW”');
  });

  it('does not cut a sentence inside a quoted title', () => {
    expect(sentences('The leader, “Is it over? Insight”, has 8 views. It slows down.')).toEqual(['The leader, “Is it over? Insight”, has 8 views.', 'It slows down.']);
  });
});

describe('the breakout', () => {
  const audit = (best: number, usual: number, median: number) => ({
    perVideo: [video('best', 9000, best), video('usual', 500, usual)],
    reviewQueue: { basis: 'views_per_month', medianViews: 500, medianViewsPerMonth: median, standoutVideoId: 'best', usualVideoId: 'usual' },
  });

  it('needs a gap that is real in views, not only as a ratio', () => {
    expect(numbersOf(audit(60, 15, 15)).breakout).toBeNull();
    expect(numbersOf(audit(100, 60, 55)).breakout).toBeNull();
    expect(numbersOf(audit(300, 50, 50)).breakout).toMatchObject({ times: 6, byPace: true, best: { videoId: 'best' }, usual: { videoId: 'usual' } });
  });

  it('compares total views in an older audit, against the video closest to the median', () => {
    const { breakout } = numbersOf({ perVideo: [video('a', 30_000), video('b', 61_000), video('c', 10_000)], reviewQueue: { medianViews: 29_000 } });
    expect(breakout).toMatchObject({ times: 2, byPace: false, best: { videoId: 'b' }, usual: { videoId: 'a' } });
  });
});

describe('the first sentence', () => {
  const withFormats = (formats: unknown[]) => ({ perVideo: [video('a', 5000)], publicResearch: { statistics: { videos: [video('a', 5000)], formats, medianViews: 100, medianViewsPerMonth: 40, sample: {} } } });

  it('compares the best and the weakest format, never a group of one video or an unnamed one', () => {
    const formats = [group('solo', 'Solo', 900, 1), group('unknown', 'Unclassified', 800), group('rants', 'Rants', 120), group('news', 'News', null), group('reviews', 'Reviews', 18)];
    expect(numbersOf(withFormats(formats)).statement).toEqual(['Your rants get 120 views a month. Your reviews get 18.']);
  });

  it('says nothing about formats that are close', () => {
    expect(numbersOf({ ...withFormats([group('a', 'A', 60), group('b', 'B', 40)]), positioning: 'Food videos.', headline: 'Food videos.' }).statement).toEqual(['Food videos.']);
  });
});

describe('the parts of the report', () => {
  const empty = { perVideo: [], swipeFile: { examples: [] } } as any;

  it('are all closed for an audit with nothing to show', () => {
    expect(planParts(empty)).toEqual({ next: false, videos: false, numbers: false, peers: false });
  });

  it('open for what they would draw', () => {
    expect(planParts({ ...empty, publicReview: { creatorPlan: { diagnosis: '', families: [], test: '', ideas: [{ title: 'Idea', thumbnailBrief: '', rationale: '' }] } } }).next).toBe(true);
    expect(planParts({ ...empty, channelUnderstanding: { videos: [{ videoId: 'a', title: 'A', roles: [] }], findings: [], limitations: [] } }).videos).toBe(true);
    expect(planParts({ ...empty, channelUnderstanding: { videos: [], findings: [], limitations: [], formats: [group('rants', 'Rants', 120)] } }).numbers).toBe(true);
    expect(planParts({ ...empty, swipeFile: { examples: [{ title: 'Other', views: 3 }] } }).peers).toBe(true);
  });

  it('drop the readings made from thumbnails alone once the videos were watched', () => {
    const audit: any = {
      perVideo: [video('a', 900), video('b', 9000)], reviewQueue: { medianViews: 900 }, swipeFile: { examples: [] },
      comparativeSummary: { standoutVideoId: 'b', contrasts: [{ dimension: 'Layout / text', exampleVideoId: 'a', exampleFact: 'Three panels', standoutFact: 'A map' }] },
      publicReview: { findings: [{ headline: 'A computed finding', detail: '', videoIds: [], action: 'For the next video, film a map.' }] },
    };
    const before = readPlan(audit);
    expect(before.contrasts).toEqual([{ key: 'Layout / text', dimension: 'Layout & text', usual: 'Three panels', best: 'A map', why: undefined }]);
    expect(before.numberFindings).toMatchObject([{ headline: 'A computed finding', action: 'Film a map.' }]);
    const after = readPlan({ ...audit, channelUnderstanding: { videos: [], limitations: [], findings: [{ headline: 'Seen', videoIds: ['a'], evidence: [] }] } });
    expect(after.contrasts).toEqual([]);
    expect(after.numberFindings).toEqual([]);
  });
});
