import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { useConfig } from '../../../contexts/ConfigContext';
import type { CreatorWatchHours, GrowthSeries } from '../../../types/analytics';
import type { Channel } from '../../../types/channel';
import { hub } from '../../copy/hub';
import { hubAnalytics } from '../../copy/hubAnalytics';
import { Figure, Figures, Panel } from '../../ui';
import { PASSES_OPEN } from '../nav';
import { daysOf, type Period } from './address';
import { formatCalendarDate, formatWatchTime, growthGranularity, readCount, viewCountingText } from './metrics';
import { count, Facts, FailedRequests, Previous } from './parts';
import { statistics } from './queries';
import { SeriesChart } from './SeriesChart';

const words = hubAnalytics.overview;
const watched = (time: CreatorWatchHours | undefined) => time && formatWatchTime(time.totalWatchSeconds, time.totalWatchHours);
const points = (series: GrowthSeries | undefined) => series?.data.map(({ date, value }) => ({ date, count: value }));

/** Is the channel growing: four figures, and one of them over time. */
export function OverviewView({ channel, period }: { channel: Channel; period: Period }) {
  const id = String(channel.id);
  const { viewConfig } = useConfig();
  const growth = useQuery(statistics.growth(id, period));
  const time = useQuery(statistics.watchTime(id, period));
  const allTime = useQuery(statistics.watchTime(id, 'all'));
  const allViews = useQuery(statistics.allViews(id));
  const patterns = useQuery(statistics.patterns(id, period));

  // While another period loads, the figures on screen are still those of the last one.
  const shown = growth.data?.period ?? period;
  const days = daysOf(shown);
  const metrics = growth.data?.metrics;
  const views = readCount(metrics?.views?.total);
  const subscribers = readCount(metrics?.subscribers?.total);
  const viewers = readCount(patterns.data?.durationStats?.uniqueViewers);
  const ever = allViews.data;
  const [signedIn, signedOut] = [readCount(ever?.signedInViewers), readCount(ever?.signedOutNetworks)];
  const total = (value: string | undefined) => days !== null && value && hubAnalytics.total(value);
  const totalCount = (value: number | undefined) => {
    const known = readCount(value);
    return known === null ? undefined : total(count(known));
  };
  const before = (series: GrowthSeries | undefined) => {
    const previous = readCount(series?.previousTotal);
    return days !== null && previous !== null && hubAnalytics.before(previous, days);
  };
  const accurateSince = formatCalendarDate(time.data?.watchTimeAccurateFrom);

  return (
    <>
      <FailedRequests className="mb-3" requests={[growth, time, allTime, allViews, patterns]} />
      <Panel>
        <Previous shown={[growth, time, patterns].some((query) => query.isPlaceholderData)}>
          <Figures className="grid grid-cols-2 gap-x-4 gap-y-6 lg:grid-cols-4">
            <Figure
              label={words.views}
              info={(
                <div className="space-y-2">
                  <p>{viewCountingText(viewConfig.countingRules)}</p>
                  {PASSES_OPEN && <p>{hub.week.passPlays}</p>}
                </div>
              )}
              loading={growth.isPending}
              failed={views === null}
              value={count(views ?? 0)}
              detail={<Facts items={[before(metrics?.views), totalCount(ever?.totalViews)]} />}
            />
            {days === null
              ? <Figure label={words.subscribers} value={count(channel.subscribers_count ?? 0)} />
              : (
                <Figure
                  label={words.newSubscribers}
                  loading={growth.isPending}
                  failed={subscribers === null}
                  value={count(subscribers ?? 0)}
                  detail={<Facts items={[before(metrics?.subscribers), totalCount(channel.subscribers_count ?? 0)]} />}
                />
              )}
            <Figure
              label={words.watchTime}
              info={accurateSince && hub.week.accurateSince(accurateSince)}
              loading={time.isPending}
              failed={!time.data}
              value={watched(time.data)}
              detail={<Facts items={[total(watched(allTime.data))]} />}
            />
            <Figure
              label={words.viewers}
              info={patterns.data?.uniqueViewersRule && (
                <div className="space-y-2">
                  <p>{patterns.data.uniqueViewersRule}</p>
                  {signedIn !== null && signedOut !== null && <p>{words.viewerKinds(signedIn, signedOut)}</p>}
                </div>
              )}
              loading={patterns.isPending}
              failed={viewers === null}
              value={count(viewers ?? 0)}
              detail={<Facts items={[totalCount(ever?.uniqueViewers)]} />}
            />
          </Figures>
          <SeriesChart
            loading={growth.isPending}
            granularity={growthGranularity(metrics, shown)}
            days={days}
            series={{ views: points(metrics?.views), subscribers: points(metrics?.subscribers) }}
          />
        </Previous>
      </Panel>
    </>
  );
}
