import type { ChannelAuditV2PerVideo, ChannelPackagingAuditV2 } from '../../types/ctr';
import type { PublicStatGroup } from '../../types/publicChannelAudit';
import { plan as copy } from '../copy/plan';
import { formatCount, formatPace, lowerFirst, sentences } from './format';

export type PlanVideo = ChannelAuditV2PerVideo;
export type FindVideo = (id?: string | null) => PlanVideo | undefined;

/**
 * Same rule as the backend (PublicChannelStatistics): a gap is reported only when it is
 * large in absolute terms. 50 views against 15 is chance, not a breakout.
 */
const VIEW_GAP = 500;
const PACE_GAP = 50;
const viewGap = (high: number, low: number, ratio = 3) => high - low >= VIEW_GAP && high >= ratio * Math.max(low, 1);
const paceGap = (high: number, low: number, ratio = 2) => high - low >= PACE_GAP && high >= ratio * Math.max(low, 0.1);

/** Any video of the audit, including the listed ones whose thumbnail was not inspected. */
export function videoFinder(audit: ChannelPackagingAuditV2): FindVideo {
  const inspected = new Map((audit.perVideo ?? []).map((video) => [video.videoId, video]));
  const shorts = audit.publicResearch?.shorts?.statistics.videos ?? [];
  const shortIds = new Set(shorts.map((video) => video.videoId));
  const listed = new Map([...(audit.publicResearch?.statistics?.videos ?? []), ...shorts].map((video) => [video.videoId, video]));
  return (id) => {
    if (!id) return undefined;
    const video = inspected.get(id);
    if (video) return video;
    const stat = listed.get(id);
    if (!stat) return undefined;
    const short = shortIds.has(id);
    return {
      videoId: id, title: stat.title, views: stat.views, publishedAt: stat.publishedAt, viewsPerMonth: stat.viewsPerMonth,
      ...pictureOf(id, short), observed: [], hypothesis: '', experimentId: null,
    };
  };
}

/** A Short's 16:9 thumbnails are mostly black bars; frame0 is its vertical cover. */
export const pictureOf = (id: string, short: boolean) => ({
  thumbnailUrl: `https://i.ytimg.com/vi/${encodeURIComponent(id)}/${short ? 'frame0' : 'mqdefault'}.jpg`,
  videoUrl: short ? `https://www.youtube.com/shorts/${encodeURIComponent(id)}` : `https://www.youtube.com/watch?v=${encodeURIComponent(id)}`,
});

export interface Breakout {
  usual?: PlanVideo;
  best: PlanVideo;
  /** How many times the usual views; null when it says nothing. */
  times: number | null;
  /** Compared by views a month (fresh audits) or by total views (older ones). */
  byPace: boolean;
}

export interface PlanNumbersModel {
  /** What the numbers say, the most useful sentence first. */
  statement: string[];
  /** The usual video next to the best one; null when the gap is not real. */
  breakout: Breakout | null;
  /** The video the comparison of thumbnails is about. */
  usual?: PlanVideo;
  best?: PlanVideo;
  usualExampleId?: string;
  shorts?: PublicStatGroup;
  long?: PublicStatGroup;
  /** Formats of the long videos, the fastest first. */
  formats: PublicStatGroup[];
  sampleSize: number;
}

/**
 * Fresh audits compare videos by views a month since publication, so a video online for
 * three years does not win on age alone. Older audits only have raw views.
 */
export function readNumbers(audit: ChannelPackagingAuditV2, find: FindVideo): PlanNumbersModel {
  const videos = audit.perVideo ?? [];
  const stats = audit.publicResearch?.statistics;
  const shorts = audit.publicResearch?.shorts?.statistics;
  const queue = audit.reviewQueue;
  const plan = audit.publicReview?.creatorPlan;
  const median = queue?.medianViews ?? 0;

  const medianPace = queue?.medianViewsPerMonth ?? stats?.medianViewsPerMonth ?? null;
  const byPace = typeof medianPace === 'number' && medianPace > 0 && (queue?.basis === 'views_per_month' || Boolean(stats));
  const summary = audit.comparativeSummary;
  const best = (byPace ? find(queue?.standoutVideoId ?? stats?.standoutVideoId) : undefined)
    || find(summary?.standoutVideoId)
    || [...videos].sort((a, b) => b.views - a.views)[0];

  // The usual video: a compared example that also belongs to a recurring style, so the pair shows
  // the channel's real habit. Without a comparison, the video whose views sit closest to the median.
  const habits = new Set((plan?.families ?? []).flatMap((family) => family.evidence.map((item) => item.videoId)));
  const contrasts = summary?.contrasts ?? [];
  const usualExampleId = contrasts.find((contrast) => habits.has(contrast.exampleVideoId))?.exampleVideoId ?? contrasts[0]?.exampleVideoId;
  const closest = videos
    .filter((video) => video.videoId !== best?.videoId && video.thumbnailUrl)
    .sort((a, b) => Math.abs(a.views - median) - Math.abs(b.views - median))[0];
  const usual = (byPace ? find(queue?.usualVideoId ?? stats?.usualVideoId) : undefined) || find(usualExampleId) || (median > 0 ? closest : undefined);

  const pace = best?.viewsPerMonth;
  const ratio = byPace
    ? (typeof pace === 'number' ? Math.round(pace / (medianPace as number)) : null)
    : best && median > 0 ? Math.round(best.views / median) : null;
  // Shown only when the gap is real in views, not only as a ratio.
  const real = Boolean(best) && (byPace ? typeof pace === 'number' && paceGap(pace, medianPace as number) : viewGap(best!.views, median, 2));

  const listed = stats?.videos ?? videos;
  return {
    statement: readStatement(audit, listed.map((video) => video.views)),
    breakout: best && real ? { usual, best, times: ratio && ratio >= 2 ? ratio : null, byPace } : null,
    usual, best, usualExampleId,
    shorts: shorts && asGroup(shorts), long: stats && asGroup(stats),
    formats: readFormats(audit),
    sampleSize: (stats?.videos?.length ?? audit.channel?.videosAnalyzed ?? videos.length) + (shorts?.videos?.length ?? 0),
  };
}

type Statistics = NonNullable<NonNullable<ChannelPackagingAuditV2['publicResearch']>['statistics']>;
const asGroup = (stats: Statistics): PublicStatGroup => {
  const views = (stats.videos ?? []).map((video) => video.views);
  return {
    key: '', label: '', count: views.length, datedCount: stats.sample?.datedCount ?? views.length, videoIds: (stats.videos ?? []).map((video) => video.videoId),
    medianViews: stats.medianViews, medianViewsPerMonth: stats.medianViewsPerMonth, minViews: Math.min(...views, Infinity), maxViews: Math.max(...views, 0), bestVideoId: stats.standoutVideoId,
  };
};

/** The channel's own formats when the audit grouped them, keyword formats otherwise. */
function readFormats(audit: ChannelPackagingAuditV2): PublicStatGroup[] {
  const own = audit.channelUnderstanding?.formats;
  return [...(own?.length ? own : audit.publicResearch?.statistics?.formats ?? [])]
    .filter((format) => format.count > 0)
    .sort((a, b) => (b.medianViewsPerMonth ?? -1) - (a.medianViewsPerMonth ?? -1));
}

const UNNAMED = ['unknown', 'other', 'other uploads'];

/** Shorts and long videos are different products: a clear gap between them is said first. */
function readStatement(audit: ChannelPackagingAuditV2, views: number[]): string[] {
  const words = copy.statement;
  const stats = audit.publicResearch?.statistics;
  const shortsPace = audit.publicResearch?.shorts?.statistics.medianViewsPerMonth ?? null;
  const longPace = stats?.medianViewsPerMonth ?? null;
  const shortsLine = shortsPace && longPace && (paceGap(shortsPace, longPace) || paceGap(longPace, shortsPace))
    ? words.pair(words.shorts, formatPace(shortsPace), words.long, formatPace(longPace))
    : null;

  // The best and the weakest format; a group of one video says nothing about a format.
  const comparable = readFormats(audit).filter((format) => format.count >= 2 && typeof format.medianViewsPerMonth === 'number' && !UNNAMED.includes(format.key));
  const best = comparable[0];
  const weak = comparable[comparable.length - 1];
  const formatLine = best && weak && best !== weak && paceGap(best.medianViewsPerMonth as number, weak.medianViewsPerMonth as number)
    ? words.pair(lowerFirst(best.label), formatPace(best.medianViewsPerMonth), lowerFirst(weak.label), formatPace(weak.medianViewsPerMonth))
    : null;

  const median = stats?.medianViews ?? audit.reviewQueue?.medianViews ?? 0;
  const fewLine = views.length > 0 && Math.max(...views) - median < VIEW_GAP
    ? words.tooFew(formatCount(Math.min(...views)), formatCount(Math.max(...views)))
    : null;

  const plan = audit.publicReview?.creatorPlan;
  const lines = shortsLine || formatLine || fewLine
    ? [shortsLine, formatLine || fewLine]
    : plan
      ? sentences(plan.diagnosis)
      // The positioning can end with two periods, and the server can send it again as the headline.
      : [...sentences(audit.positioning ?? ''), audit.headline?.trim()].map((line) => line?.replace(/\.{2,}(?=\s|$)/g, '.'));
  return Array.from(new Set(lines.filter((line): line is string => Boolean(line))));
}
