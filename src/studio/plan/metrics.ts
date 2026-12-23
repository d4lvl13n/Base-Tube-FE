import {
  isPerVideoMetricsV21,
  type AuditMetricKey,
  type ChannelAuditV2PerVideo,
  type MetricAvailability,
  type MetricDataset,
  type PerVideoMetricsV21,
} from '../../types/ctr';
import { plan as copy } from '../copy/plan';
import { formatCount, formatDay, formatTime, lowerFirst, upperFirst } from './format';

const words = copy.metrics;

export const formatMetricCount = (value: number | null | undefined): string =>
  typeof value === 'number' && Number.isFinite(value) ? formatCount(value) : words.none;

/** seconds → "6:42" */
export const formatMetricDuration = (seconds: number | null | undefined): string => formatTime(seconds) || words.none;

const daysIn = (start: string, end: string): number => {
  const days = (Date.parse(`${end}T00:00:00Z`) - Date.parse(`${start}T00:00:00Z`)) / 86_400_000;
  return Number.isFinite(days) ? Math.round(days) + 1 : 0;
};

/** "May 5 – Jun 1" for a period, "Lifetime" for lifetime totals. */
export const formatCoverage = (dataset: MetricDataset | undefined): string => {
  if (!dataset) return '';
  if (dataset.coverage.kind === 'lifetime') return words.lifetime;
  return words.range(formatDay(dataset.coverage.startDate), formatDay(dataset.coverage.endDate));
};

/** The views of a period are never called just "views": the period is part of their name. */
export const formatViewWindow = (dataset: MetricDataset | undefined): string => {
  if (!dataset) return words.windowUnknown;
  if (dataset.coverage.kind === 'lifetime') return words.windowLifetime;
  const days = daysIn(dataset.coverage.startDate, dataset.coverage.endDate);
  return days > 0 ? words.windowDays(days) : formatCoverage(dataset);
};

export interface Absence { label: string; hint?: string; tone: 'muted' | 'syncing' }

/** Why a number is missing, the only place that says it. `null`: the number is there. */
export const availabilityWording = (availability: MetricAvailability | undefined): Absence | null => {
  const { absent } = words;
  const muted = (label: string, hint?: string): Absence => ({ label, hint, tone: 'muted' });
  switch (availability?.state) {
    case 'ready': return null;
    case 'syncing': return { label: absent.syncing, hint: absent.syncingHint, tone: 'syncing' };
    case 'not_provided': return muted(absent.notInFile, absent.notInFileHint);
    case 'suppressed':
      if (availability.reason === 'low_impressions') return muted(absent.tooFew, absent.tooFewHint);
      if (availability.reason === 'no_valid_cohort') return muted(absent.noPeers, absent.noPeersHint);
      return muted(absent.otherPeriod, absent.otherPeriodHint);
    case 'unavailable':
      if (availability.reason === 'invalid_source_data') return muted(absent.unreadable, absent.unreadableHint);
      if (availability.reason === 'unsupported') return muted(absent.unsupported);
      return muted(absent.failed, absent.failedHint);
    default: return muted(absent.notReported);
  }
};

export interface Measure {
  key: string;
  label: string;
  /** The number, or null when it is missing: it is never replaced by a zero. */
  value: string | null;
  absence: Absence | null;
  info?: string;
  /** The number is there but hardly means anything yet. */
  weak?: boolean;
  /** Comes from a file while others come from YouTube: said next to the number. */
  fromFile?: boolean;
}

/** What a creator acts on (was it shown, was it clicked, was it watched), then the rest. */
export function readMeasures(metrics: PerVideoMetricsV21): { main: Measure[]; more: Measure[] } {
  const datasets = metrics.datasets ?? [];
  const datasetOf = (key: AuditMetricKey) => {
    const availability = metrics.availability?.[key];
    return availability && 'datasetId' in availability ? datasets.find((dataset) => dataset.id === availability.datasetId) : undefined;
  };
  const mixed = new Set(datasets.map((dataset) => dataset.trust)).size > 1;
  const measure = <T,>(key: AuditMetricKey, label: string, raw: T | null | undefined, show: (value: T) => string): Measure => {
    const availability = metrics.availability?.[key];
    const ready = availability?.state === 'ready' && raw !== null && raw !== undefined && raw !== '';
    return {
      key, label, value: ready ? show(raw) : null,
      absence: ready ? null : availabilityWording(availability) ?? availabilityWording(undefined),
      fromFile: ready && mixed && datasetOf(key)?.trust === 'self_reported',
    };
  };
  const percent = (value: number) => `${value.toFixed(1)}%`;
  const plain = (key: string, label: string, value: string, info?: string): Measure => ({ key, label, value, absence: null, info });
  // Without a rate there is nothing to judge: the reason is the one of the rate.
  const ctr = measure('ctr', words.ctr, metrics.ctr, percent);
  const weakest = metrics.evidenceStrength === 'insufficient' || !words.evidenceLevels[metrics.evidenceStrength];

  return {
    main: [
      measure('impressions', words.impressions, metrics.impressions, formatMetricCount),
      { ...ctr, weak: weakest },
      measure('averageViewPercentage', words.held, metrics.averageViewPercentage, percent),
    ],
    more: [
      measure('baselineDelta', words.baseline, metrics.baselineDelta, String),
      { ...plain('evidence', words.evidence, words.evidenceLevels[weakest ? 'insufficient' : metrics.evidenceStrength], words.evidenceInfo), ...(ctr.value === null ? { value: null, absence: ctr.absence } : {}) },
      measure('averageViewDuration', words.duration, metrics.averageViewDuration, formatMetricDuration),
      measure('subscribersGainedPerThousandViews', words.subsPerThousand, metrics.subscribersGainedPerThousandViews, (value) => value.toFixed(1)),
      measure('subscribersGained', words.subs, metrics.subscribersGained, formatMetricCount),
      measure('analyticsViews', words.views(formatViewWindow(datasetOf('analyticsViews'))), metrics.analyticsViews, formatMetricCount),
      measure('traffic', words.traffic, metrics.traffic, (traffic) => words.trafficShare(traffic.dominant, Math.round(traffic.sharePercent), traffic.basis)),
      ...datasets.map((dataset) => plain(`source-${dataset.id}`, words.sources[dataset.trust], sourceText(dataset))),
    ],
  };
}

/** Which days a source covers and how fresh it is. */
const sourceText = (dataset: MetricDataset): string => {
  const fresh = dataset.trust === 'self_reported'
    ? words.importedOn(formatDay(dataset.asOf))
    : dataset.coverage.kind === 'lifetime' ? words.until(formatDay(dataset.coverage.endDate ?? dataset.asOf)) : null;
  return [formatCoverage(dataset), fresh].filter(Boolean).join(', ');
};

export type MeasuredVideo = ChannelAuditV2PerVideo & { metrics: PerVideoMetricsV21 };

/** The videos that carry private measures, the most shown first. */
export const measuredVideos = (videos: ChannelAuditV2PerVideo[]): MeasuredVideo[] =>
  videos
    .filter((video): video is MeasuredVideo => isPerVideoMetricsV21(video.metrics))
    .sort((a, b) => (b.metrics.impressions ?? -1) - (a.metrics.impressions ?? -1));

export const hasVideoMetrics = (videos: ChannelAuditV2PerVideo[]): boolean => videos.some((video) => isPerVideoMetricsV21(video.metrics));

export interface TableSources {
  info: string;
  /** The period, when it is the same for every number. */
  period: string;
  /** What is true of a whole column is said once, in its header: it comes from a file, or it is missing. */
  notes: Record<string, string>;
}

/** Where the numbers of a table come from. */
export function readSources(videos: MeasuredVideo[]): TableSources {
  const datasets = videos.flatMap((video) => video.metrics.datasets ?? []);
  const trust = new Set(datasets.map((dataset) => dataset.trust));
  const periods = Array.from(new Set(datasets.map(formatCoverage)));
  const rows = videos.map((video) => readMeasures(video.metrics).main);
  const notes: Record<string, string> = {};
  const filed: string[] = [];
  (rows[0] ?? []).forEach(({ key, label, absence }, index) => {
    const column = rows.map((row) => row[index]);
    const ready = column.filter((measure) => measure.value !== null);
    if (!ready.length && absence && column.every((measure) => measure.absence?.label === absence.label)) notes[key] = absence.label;
    if (ready.length && ready.every((measure) => measure.fromFile)) { notes[key] = words.fromFile; filed.push(lowerFirst(label)); }
  });
  return {
    info: trust.size > 1 ? words.infoMixed(upperFirst(filed.join(', ')) || words.someNumbers) : trust.has('self_reported') ? words.infoFile : words.infoYouTube,
    period: periods.length === 1 ? periods[0] : '',
    notes,
  };
}

/** The same notes as lines, for a phone: `Impressions, click-through rate: arrives within 48 hours`. */
export function columnNotes(columns: Measure[], notes: Record<string, string>): string[] {
  return Array.from(new Set(Object.values(notes))).map((note) => {
    const names = columns.filter(({ key }) => notes[key] === note).map(({ label }) => lowerFirst(label));
    return words.columnNote(upperFirst(names.join(', ')), lowerFirst(note));
  });
}
