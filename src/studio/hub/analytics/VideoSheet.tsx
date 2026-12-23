import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { VideoPerformanceItem } from '../../../types/analytics';
import { hub } from '../../copy/hub';
import { hubAnalytics } from '../../copy/hubAnalytics';
import { shortDay } from '../../time';
import { ButtonLink, Figure, Figures, LoadError, Row, Rows, Sheet, Skeleton, Thumb } from '../../ui';
import { useVideoListAddress, type VideoPeriod } from './address';
import { formatCalendarDate, formatDuration, formatWatchTime, per100Views, weightedPercentWatched } from './metrics';
import { count, Facts } from './parts';
import { statistics } from './queries';
import { useVideoNumbers } from './useVideoNumbers';

const words = hubAnalytics.video;

export interface VideoSheetProps {
  channelId: string;
  /** The video from the address, or null. */
  videoId: string | null;
  period: VideoPeriod;
  onClose: () => void;
}

/** One video's statistics, beside the page. */
export function VideoSheet({ channelId, videoId, period, onClose }: VideoSheetProps) {
  // The video stays in the sheet while it slides out.
  const [id, setId] = useState(videoId);
  if (videoId !== null && videoId !== id) setId(videoId);
  const { sort, order } = useVideoListAddress();
  const is = (video: { id: number }) => String(video.id) === id;
  // The server gives a video's figures only in the list of all of them.
  const { videos, reading, data, isError, isFetching, accurateFrom, refetch, fetchNextPage } =
    useVideoNumbers(channelId, { period, sort, order, enabled: videoId !== null, readAll: (read) => !read.some(is) });
  const video = videos.find(is);
  const loading = !video && !isError && (isFetching || reading || !data);

  return (
    <Sheet
      open={videoId !== null}
      onOpenChange={(open) => { if (!open) onClose(); }}
      title={video ? video.title || hubAnalytics.untitled : loading ? words.loading : isError ? words.one : words.gone}
      description={video && hubAnalytics.lastDays[period]}
      footer={video && (
        <>
          <ButtonLink to={`/creator-hub/videos?highlight=${video.id}`}>{words.manage}</ButtonLink>
          <ButtonLink to={`/video/${video.id}`}>{words.watch}</ButtonLink>
        </>
      )}
    >
      {video ? <VideoNumbers video={video} channelId={channelId} period={period} accurateFrom={accurateFrom} />
        : loading ? <VideoSkeleton />
        : isError && <LoadError retrying={isFetching} onRetry={() => void (data ? fetchNextPage() : refetch())}>{words.failed}</LoadError>}
    </Sheet>
  );
}

function VideoNumbers({ video, channelId, period, accurateFrom }: { video: VideoPerformanceItem; channelId: string; period: VideoPeriod; accurateFrom?: string }) {
  const patterns = useQuery(statistics.patterns(channelId, period));
  const { views } = video;
  // An average needs a view: without one, only the counts are drawn.
  const seen = views > 0;
  const channelPart = weightedPercentWatched(patterns.data?.retentionByDuration);
  const rate = (part: number) => {
    const per100 = per100Views(part, views);
    return per100 && hubAnalytics.per100Views(per100);
  };
  const accurateSince = formatCalendarDate(accurateFrom);
  return (
    <div className="space-y-8">
      <Thumb src={video.thumbnail_url} alt="" eager />
      <Figures className="grid grid-cols-2 gap-x-4 gap-y-6">
        <Figure size="lg" className="col-span-2" label={words.views} value={count(views)} />
        <Figure label={words.likes} value={count(video.likes)} detail={<Facts items={[rate(video.likes)]} />} />
        <Figure label={words.comments} info={hub.week.ownReplies} value={count(video.comments)} detail={<Facts items={[rate(video.comments)]} />} />
        {seen && (
          <>
            <Figure
              label={words.time}
              info={accurateSince && hub.week.accurateSince(accurateSince)}
              value={formatDuration(video.average_watch_duration_seconds)}
              detail={video.duration > 0 && words.ofLength(formatDuration(video.duration))}
            />
            <Figure
              label={words.part}
              info={words.partInfo}
              value={hubAnalytics.part(video.average_percentage_viewed)}
              detail={channelPart !== null && !patterns.isPlaceholderData && words.channelPart(hubAnalytics.part(channelPart))}
            />
            <Figure label={words.finished} value={count(video.completed_views)} detail={hubAnalytics.ofViews(views)} />
            <Figure label={words.totalTime} value={formatWatchTime(video.watch_seconds_total, 0)} />
          </>
        )}
      </Figures>
      <Rows>
        <Row label={words.added}>{shortDay(video.createdAt)}</Row>
        {!seen && video.duration > 0 && <Row label={words.length}>{formatDuration(video.duration)}</Row>}
      </Rows>
    </div>
  );
}

/** The same shape as the statistics it holds the place of. */
const VideoSkeleton = () => (
  <div aria-hidden="true" className="space-y-8">
    <Skeleton className="aspect-video w-full rounded-lg" />
    <Skeleton className="h-8 w-32" />
    <div className="grid grid-cols-2 gap-x-4 gap-y-10">
      {Array.from({ length: 6 }, (_, index) => <Skeleton key={index} className="h-5 w-20" />)}
    </div>
  </div>
);
