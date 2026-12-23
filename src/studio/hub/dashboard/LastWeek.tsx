import React from 'react';
import { useQueries } from '@tanstack/react-query';
import { fillSeries, formatCalendarDate, formatDateKey, formatWatchTime, readCount, viewCountingText } from '../analytics/metrics';
import { useConfig } from '../../../contexts/ConfigContext';
import { analyticsQueries } from '../../../hooks/useAnalyticsData';
import type { CreatorWatchHours, GrowthSeries } from '../../../types/analytics';
import type { Channel } from '../../../types/channel';
import { hub } from '../../copy/hub';
import { Figure, Figures, LineChart, LoadError, Panel, Skeleton } from '../../ui';
import { PASSES_OPEN } from '../nav';

const words = hub.week;
const DAYS = 7;
const number = (value: number) => value.toLocaleString('en-US');
const watched = (time: CreatorWatchHours | undefined) => time && formatWatchTime(time.totalWatchSeconds, time.totalWatchHours);

/** A count the server did not send is missing, not 0. */
const read = (series: GrowthSeries | undefined) => ({ now: readCount(series?.total), before: readCount(series?.previousTotal) });
const weekBefore = (before: number | null) => (before === null ? undefined : words.weekBefore(before));

/** What happened on the channel in the last 7 days: the views day by day, then three figures. */
export function LastWeek({ channel }: { channel: Channel }) {
  const id = String(channel.id);
  const { viewConfig } = useConfig();
  const queries = useQueries({
    queries: [
      analyticsQueries.growth(id, '7d'),
      analyticsQueries.watchHours(id, '7d'),
      analyticsQueries.watchHours(id, 'all-time'),
      analyticsQueries.viewMetrics(id),
    ],
  });
  const [growth, week, always, allViews] = queries;
  const failed = queries.filter((query) => query.isError);

  const metrics = growth.data?.metrics;
  const views = read(metrics?.views);
  const subscribers = read(metrics?.subscribers);
  const interactions = read(metrics?.engagement);
  const totalViews = readCount(allViews.data?.totalViews);
  const accurateSince = formatCalendarDate(week.data?.watchTimeAccurateFrom ?? always.data?.watchTimeAccurateFrom);
  const time = watched(week.data);
  const totalTime = watched(always.data);

  const days = metrics?.views
    ? fillSeries(metrics.views.data.map(({ date, value }) => ({ date, count: value })), 'day', DAYS)
    : [];

  return (
    <section aria-labelledby="last-week">
      <h2 id="last-week" className="mb-3 text-title font-semibold">{words.title}</h2>
      {failed.length > 0 && (
        <LoadError className="mb-3" retrying={failed.some((query) => query.isFetching)} onRetry={() => failed.forEach((query) => void query.refetch())}>{words.failed}</LoadError>
      )}
      <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_17rem]">
        <Panel>
          <Figures>
            <Figure
              size="lg"
              label={words.views}
              info={(
                <div className="space-y-2">
                  <p>{viewCountingText(viewConfig.countingRules)}</p>
                  {PASSES_OPEN && <p>{words.passPlays}</p>}
                  <p>{words.partialDays}</p>
                </div>
              )}
              loading={growth.isPending}
              failed={views.now === null}
              value={number(views.now ?? 0)}
              detail={(
                <span className="flex flex-wrap gap-x-4">
                  {views.before !== null && <span>{words.weekBefore(views.before)}</span>}
                  {totalViews !== null && <span>{words.total(number(totalViews))}</span>}
                </span>
              )}
            />
          </Figures>
          {growth.isPending
            ? <Skeleton className="mt-6 h-60 w-full" />
            : <LineChart className="mt-6" name={words.chart} keyName={words.day} points={days.map(({ date, count }) => ({ key: date, label: formatDateKey(date), value: count }))} describe={words.viewsOn} />}
        </Panel>
        <Panel>
          <Figures className="grid gap-x-4 gap-y-6 sm:grid-cols-3 lg:grid-cols-1">
            <Figure
              label={words.subscribers}
              loading={growth.isPending}
              failed={subscribers.now === null}
              value={number(subscribers.now ?? 0)}
              detail={words.total(number(channel.subscribers_count ?? 0))}
            />
            <Figure
              label={words.watchTime}
              info={accurateSince && words.accurateSince(accurateSince)}
              loading={week.isPending}
              failed={!time}
              value={time}
              detail={totalTime && words.total(totalTime)}
            />
            <Figure
              label={words.interactions}
              info={words.ownReplies}
              loading={growth.isPending}
              failed={interactions.now === null}
              value={number(interactions.now ?? 0)}
              detail={weekBefore(interactions.before)}
            />
          </Figures>
        </Panel>
      </div>
    </section>
  );
}
