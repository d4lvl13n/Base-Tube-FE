import React from 'react';
import { useQuery } from '@tanstack/react-query';
import type { SocialMetrics } from '../../../types/analytics';
import { hub } from '../../copy/hub';
import { hubAnalytics } from '../../copy/hubAnalytics';
import { Figure, Figures, Panel } from '../../ui';
import { daysOf, type Period } from './address';
import { engagementGranularity, formatDuration, per100Views, readCount, sumCounts } from './metrics';
import { MostShared } from './MostShared';
import { count, Facts, FailedRequests, Previous } from './parts';
import { statistics } from './queries';
import { SeriesChart } from './SeriesChart';
import { TopComments } from './TopComments';

const words = hubAnalytics.reactions;

export interface ReactionsViewProps {
  channelId: string;
  period: Period;
  onOpenVideo: (id: string) => void;
}

/** How people react: likes, comments and shares, then the videos and the comments behind them. */
export function ReactionsView({ channelId, period, onOpenVideo }: ReactionsViewProps) {
  const growth = useQuery(statistics.growth(channelId, period));
  const trends = useQuery(statistics.reactions(channelId, period));
  const replies = useQuery(statistics.replies(channelId));

  // While another period loads, the figures on screen are still those of the last one.
  const days = daysOf(growth.data?.period ?? period);
  const together = readCount(growth.data?.metrics?.engagement?.total);
  const before = readCount(growth.data?.metrics?.engagement?.previousTotal);
  const rate = per100Views(together, readCount(growth.data?.metrics?.views?.total));

  const { likeGrowth, commentGrowth, shareGrowth } = trends.data ?? {};
  const shown = trends.data?.period ?? period;
  const granularity = engagementGranularity(trends.data?.granularity, shown);
  const waiting = { loading: trends.isPending, failed: !trends.data };

  return (
    <>
      <FailedRequests className="mb-3" requests={[growth, trends, replies]} />
      <Panel>
        <Previous shown={growth.isPlaceholderData || trends.isPlaceholderData}>
          <Figures className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 xl:grid-cols-5">
            <Figure
              label={words.together}
              info={hub.week.ownReplies}
              loading={growth.isPending}
              failed={together === null}
              value={count(together ?? 0)}
              detail={<Facts items={[days !== null && before !== null && hubAnalytics.before(before, days), rate && hubAnalytics.per100Views(rate)]} />}
            />
            <Figure label={words.likes} {...waiting} value={count(sumCounts(likeGrowth))} />
            <Figure label={words.comments} {...waiting} value={count(sumCounts(commentGrowth))} />
            <Figure label={words.shares} info={words.sharesInfo} {...waiting} value={count(sumCounts(shareGrowth))} />
            <Answered loading={replies.isPending} replies={replies.data?.interactions} />
          </Figures>
          <SeriesChart
            loading={trends.isPending}
            granularity={granularity}
            days={daysOf(shown)}
            series={{ likes: likeGrowth, comments: commentGrowth, shares: shareGrowth }}
          />
        </Previous>
      </Panel>
      <div className="mt-3 grid items-start gap-3 empty:hidden lg:grid-cols-2">
        <TopComments channelId={channelId} period={period} />
        <MostShared channelId={channelId} period={period} onOpenVideo={onOpenVideo} />
      </div>
    </>
  );
}

/** Comments from other people that got an answer. Always counted over the server's own 30 days. */
function Answered({ loading, replies }: { loading: boolean; replies: SocialMetrics['interactions'] | undefined }) {
  const others = readCount(replies?.commentsFromOthers);
  const answered = readCount(replies?.commentsAnswered) ?? 0;
  const hours = readCount(replies?.averageResponseTime);
  return (
    <Figure
      label={words.answered}
      info={words.answeredInfo(readCount(replies?.windowDays) ?? 30)}
      loading={loading}
      failed={others === null}
      value={others ? words.answeredOf(answered, others) : <span className="text-ui font-normal text-st-fg-2">{words.noneToAnswer}</span>}
      detail={Boolean(others) && answered > 0 && hours !== null && words.firstReply(writeHours(hours))}
    />
  );
}

/** "45 min", "2.5 h". */
const writeHours = (hours: number) => (hours < 1 ? formatDuration(hours * 3600) : words.hours((Math.round(hours * 10) / 10).toLocaleString('en-US')));
