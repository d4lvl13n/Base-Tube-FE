import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { hub } from '../../copy/hub';
import { hubAnalytics } from '../../copy/hubAnalytics';
import { BarList, Button, ButtonLink, EmptyState, Figure, Figures, LineChart, Panel, Skeleton } from '../../ui';
import { ADD_VIDEOS } from '../nav';
import type { Period } from './address';
import { DURATION_BUCKET_ORDER, formatCalendarDate, formatClock, formatDuration, readCount, viewsByLocalHour, viewsByWeekday, weightedPercentWatched } from './metrics';
import { count, FailedRequests, Previous, TitleWithInfo } from './parts';
import { Places } from './Places';
import { statistics } from './queries';

const words = hubAnalytics.audience;

export interface AudienceViewProps {
  channelId: string;
  period: Period;
  onPeriod: (period: Period) => void;
}

/** Who watches: for how long, when, and from where. */
export function AudienceView({ channelId, period, onPeriod }: AudienceViewProps) {
  const patterns = useQuery(statistics.patterns(channelId, period));
  const ever = useQuery(statistics.allViews(channelId));
  const watched = patterns.data;
  const views = readCount(watched?.durationStats?.totalViews);

  if (views === 0 && !patterns.isPlaceholderData) {
    return period === 'all'
      ? <EmptyState title={hubAnalytics.noViewsYet} action={<ButtonLink variant="primary" to={ADD_VIDEOS}>{hub.addVideos}</ButtonLink>} />
      : <EmptyState title={hubAnalytics.noViews} action={<Button onClick={() => onPeriod('all')}>{hubAnalytics.showAllTime}</Button>} />;
  }

  const part = weightedPercentWatched(watched?.retentionByDuration);
  const accurateSince = formatCalendarDate(watched?.watchTimeAccurateFrom);
  const finished = readCount(ever.data?.completedViews);
  const allViews = readCount(ever.data?.totalViews);
  const lengths = DURATION_BUCKET_ORDER.flatMap((name) => watched?.retentionByDuration?.find((row) => row.durationCategory === name && row.viewCount > 0) ?? []);

  return (
    <>
      <FailedRequests className="mb-3" requests={[patterns, ever]} />
      <Previous shown={patterns.isPlaceholderData} className="space-y-3">
        <Panel>
          <Figures className="grid grid-cols-2 gap-x-4 gap-y-6 lg:grid-cols-3">
            <Figure
              label={words.time}
              info={accurateSince && hub.week.accurateSince(accurateSince)}
              loading={patterns.isPending}
              failed={views === null}
              value={formatDuration(watched?.durationStats?.averageWatchDuration)}
              detail={hubAnalytics.viewCount(views ?? 0)}
            />
            {/* Views without a length of video give no average: that is not a failure. */}
            {(part !== null || !watched) && (
              <Figure
                label={words.part}
                info={words.partInfo}
                loading={patterns.isPending}
                failed={!watched}
                value={hubAnalytics.part(part ?? 0)}
              />
            )}
            <Figure
              label={words.finished}
              loading={ever.isPending}
              failed={finished === null}
              value={count(finished ?? 0)}
              detail={allViews !== null && words.finishedOf(allViews)}
            />
          </Figures>
          {lengths.length > 0 && (
            <div className="mt-8">
              <h2 className="mb-4 text-ui font-medium">{words.byLength}</h2>
              <BarList
                label={words.byLength}
                max={100}
                rows={lengths.map((row) => ({
                  key: row.durationCategory,
                  label: words.lengths[row.durationCategory as keyof typeof words.lengths],
                  value: row.retentionRate,
                  text: words.lengthRow(hubAnalytics.part(row.retentionRate), row.viewCount),
                }))}
              />
            </div>
          )}
        </Panel>
        {(watched || patterns.isPending) && (
          <div className="grid gap-3 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
            <Panel title={<TitleWithInfo title={words.hours}>{words.hoursInfo}</TitleWithInfo>}>
              {watched ? (
                <LineChart
                  className="h-72"
                  name={words.hours}
                  keyName={words.hour}
                  points={viewsByLocalHour(watched.hourlyPatterns).map(({ minute, count: value }) => ({ key: String(minute), label: formatClock(minute), value }))}
                  describe={hubAnalytics.viewCount}
                />
              ) : <Skeleton className="h-72 w-full" />}
            </Panel>
            <Panel title={<TitleWithInfo title={words.days}>{words.daysInfo}</TitleWithInfo>}>
              {watched ? (
                <BarList
                  label={words.days}
                  rows={viewsByWeekday(watched.weekdayPatterns).map((value, day) => ({ key: String(day), label: words.weekdays[day], value, text: hubAnalytics.viewCount(value) }))}
                />
              ) : <Skeleton className="h-72 w-full" />}
            </Panel>
          </div>
        )}
      </Previous>
      <Places channelId={channelId} period={period} />
    </>
  );
}
