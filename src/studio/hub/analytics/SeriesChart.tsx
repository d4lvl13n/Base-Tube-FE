import React from 'react';
import { hub } from '../../copy/hub';
import { hubAnalytics } from '../../copy/hubAnalytics';
import { LineChart, Segmented, Skeleton } from '../../ui';
import { useUrlState } from '../../useUrlState';
import { fillSeries, formatDateKey, type SeriesGranularity, type TrendPoint } from './metrics';
import { TitleWithInfo } from './parts';

const words = hubAnalytics.chart;
export type SeriesName = keyof typeof words.names;

/** Over a year of weeks, the day under the axis no longer says which year it is. */
const YEAR_OF_WEEKS = 52;
/** Where the points begin and end, when a person could wonder. */
const ABOUT: Record<SeriesGranularity, string | null> = { day: hub.week.partialDays, week: words.weeks, month: null };

export interface SeriesChartProps<T extends SeriesName> {
  /** The series to choose from, one shown at a time. */
  series: Readonly<Record<T, readonly TrendPoint[] | undefined>>;
  granularity: SeriesGranularity;
  /** The length of the period, or null for all time. */
  days: number | null;
  loading: boolean;
}

/** One count over time, and the choice of which one. Nothing is drawn for what could not be read. */
export function SeriesChart<T extends SeriesName>({ series, granularity, days, loading }: SeriesChartProps<T>) {
  const names = Object.keys(series) as T[];
  const [name, setName] = useUrlState<T>('chart', names[0], names);
  const points = fillSeries(series[name], granularity, days);
  if (!loading && !points.length) return null;

  const title = words.names[name][granularity];
  const under = granularity === 'week' ? (points.length > YEAR_OF_WEEKS ? 'month' : 'day') : granularity;
  return (
    <div className="mt-8">
      <div className="mb-4 flex min-h-8 flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <h2 className="text-ui font-medium"><TitleWithInfo title={title}>{ABOUT[granularity]}</TitleWithInfo></h2>
        <Segmented size="sm" label={words.choose} value={name} onChange={setName} options={names.map((value) => ({ value, label: words.names[value].choice }))} />
      </div>
      {loading
        ? <Skeleton className="h-60 w-full" />
        : (
          <LineChart
            // The point being read belongs to one series.
            key={`${name} ${granularity}`}
            name={title}
            keyName={words.keys[granularity]}
            points={points.map(({ date, count }) => ({ key: date, label: formatDateKey(date, granularity), tick: formatDateKey(date, under), value: count }))}
            describe={words.values[name]}
          />
        )}
    </div>
  );
}
