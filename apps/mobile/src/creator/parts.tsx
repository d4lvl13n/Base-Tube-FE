import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import type { AnalyticsPeriod, Channel, TopComment, VideoPerformance } from '@basetube/api';
import { copy } from '../copy';
import { formatDuration, timeAgo } from '../lib/format';
import { coverOf, videoHref } from '../site/content';
import { colors, radius } from '../theme';
import { Avatar, BarChart, Button, EmptyState, Figure, Figures, LoadError, Picture, Skeleton, Txt } from '../ui';
import { known, pointsOf, watched, written, type useStatistics } from './statistics';

const words = copy.myChannel;
type Numbers = ReturnType<typeof useStatistics>;

const Part = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <View><Txt size="title" weight="semibold" accessibilityRole="header" style={styles.partTitle}>{title}</Txt>{children}</View>
);

/** How the channel does: its views over the period, then three figures. */
export function Overview({ channel, numbers }: { channel: Channel; numbers: Numbers }) {
  const { growth, time, allTime } = numbers;
  const { metrics, period, granularity } = growth.data ?? {};
  const read = [growth, time, allTime];
  const failed = read.filter(({ isError }) => isError);
  const before = (previous?: number | null) => (known(previous) === null || !period || period === 'all' ? null : words.before(previous!, period === '7d' ? 7 : 30));
  const total = watched(allTime.data);
  const waiting = growth.isPending;
  return (
    <View style={[styles.gap, (growth.isPlaceholderData || time.isPlaceholderData) && styles.previous]}>
      {failed.length > 0 && <LoadError retrying={failed.some(({ isFetching }) => isFetching)} onRetry={() => failed.forEach(({ refetch }) => void refetch())}>{words.someFailed}</LoadError>}
      <View style={styles.panel}>
        <Figure large label={words.views} loading={waiting} value={written(known(metrics?.views?.total))} detail={before(metrics?.views?.previousTotal)} missing={words.missing} />
        {waiting ? <Skeleton style={styles.chart} /> : metrics?.views?.data?.length ? (
          <View style={styles.chartPlace}>
            <BarChart key={`${channel.id}-${period}`} name={granularity === 'month' ? words.perMonth : words.perDay} points={pointsOf(metrics.views, granularity ?? 'day')} describe={copy.exactViews} />
          </View>
        ) : null}
      </View>
      <View style={styles.panel}>
        <Figures>
          <Figure label={words.newSubscribers} loading={waiting} value={written(known(metrics?.subscribers?.total))} detail={before(metrics?.subscribers?.previousTotal)} missing={words.missing} />
          <Figure label={words.subscribers} value={written(known(channel.subscribers_count))} missing={words.missing} />
          <Figure label={words.watchTime} loading={time.isPending} value={watched(time.data)} detail={period !== 'all' && total ? words.total(total) : null} missing={words.missing} />
          <Figure label={words.reactions} loading={waiting} value={written(known(metrics?.engagement?.total))} detail={before(metrics?.engagement?.previousTotal)} missing={words.missing} />
        </Figures>
      </View>
    </View>
  );
}

const FIRST = 5;

export function BestVideos({ videos, period, onAllTime }: { videos: Numbers['videos']; period: AnalyticsPeriod; onAllTime: () => void }) {
  const [all, setAll] = useState(false);
  const seen = videos.data?.videos.filter(({ views }) => views > 0) ?? [];
  return (
    <Part title={words.videos}>
      {videos.isPending ? <View style={styles.list}>{[0, 1, 2].map((index) => <Skeleton key={index} style={styles.rowPlace} />)}</View>
        : !videos.data ? <LoadError retrying={videos.isFetching} onRetry={() => void videos.refetch()}>{words.videosFailed}</LoadError>
          : !seen.length ? <EmptyState style={styles.empty} title={period === 'all' ? words.noViewsYet : words.noViews} action={period !== 'all' && <Button label={words.allTime} onPress={onAllTime} />} />
            : (
              <View style={[styles.list, videos.isPlaceholderData && styles.previous]}>
                {seen.slice(0, all ? undefined : FIRST).map((video) => <VideoRow key={video.id} video={video} />)}
                {seen.length > FIRST && <Button block label={all ? copy.common.showLess : copy.common.showMore} onPress={() => setAll(!all)} />}
              </View>
            )}
    </Part>
  );
}

function VideoRow({ video }: { video: VideoPerformance }) {
  const router = useRouter();
  const title = video.title || copy.untitled;
  const facts = [copy.exactViews(video.views), video.likes > 0 && words.likes(video.likes), video.comments > 0 && words.commentCount(video.comments)].filter(Boolean) as string[];
  return (
    <Pressable accessibilityRole="link" accessibilityLabel={[title, ...facts].join(', ')} onPress={() => router.push(videoHref(video))} style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      <Picture src={coverOf(video)} style={styles.thumb} />
      <View style={styles.fill}>
        <Txt weight="medium" numberOfLines={2}>{title}</Txt>
        <View style={styles.facts}>
          {facts.map((fact) => <Txt key={fact} size="sm" tone="fg2" figures>{fact}</Txt>)}
          {video.duration ? <Txt size="sm" tone="fg3" figures>{formatDuration(video.duration)}</Txt> : null}
        </View>
      </View>
    </Pressable>
  );
}

/** The comments people liked most. Each opens its video, where it is answered. None is no news: nothing is said. */
export function BestComments({ comments }: { comments: Numbers['comments'] }) {
  if (comments.isError) return <Part title={words.comments}><LoadError retrying={comments.isFetching} onRetry={() => void comments.refetch()}>{words.commentsFailed}</LoadError></Part>;
  if (!comments.data?.length) return null;
  return (
    <Part title={words.comments}>
      <View style={[styles.list, comments.isPlaceholderData && styles.previous]}>{comments.data.map((comment) => <CommentRow key={comment.id} comment={comment} />)}</View>
    </Part>
  );
}

function CommentRow({ comment }: { comment: TopComment }) {
  const router = useRouter();
  const name = comment.username || words.someone;
  const title = comment.videoTitle || copy.untitled;
  return (
    <Pressable accessibilityRole="link" accessibilityLabel={`${name}, ${comment.comment}, ${title}`} onPress={() => router.push(videoHref({ id: comment.videoId }))} style={({ pressed }) => [styles.row, styles.comment, pressed && styles.pressed]}>
      <Avatar src={comment.avatar} name={name} size={32} />
      <View style={styles.fill}>
        <View style={styles.who}><Txt size="sm" weight="medium" numberOfLines={1} style={styles.shrink}>{name}</Txt><Txt size="xs" tone="fg3">{timeAgo(comment.date)}</Txt></View>
        <Txt numberOfLines={3}>{comment.comment}</Txt>
        <View style={styles.facts}>
          {comment.likes > 0 && <Txt size="sm" tone="fg2" figures>{words.likes(comment.likes)}</Txt>}
          <Txt size="sm" tone="fg3" numberOfLines={1} style={styles.shrink}>{title}</Txt>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  gap: { gap: 12 },
  previous: { opacity: 0.5 },
  panel: { padding: 16, borderRadius: radius.md, backgroundColor: colors.raised },
  chartPlace: { marginTop: 18 },
  chart: { marginTop: 18, height: 196 },
  partTitle: { marginBottom: 12 },
  list: { gap: 14 },
  empty: { paddingVertical: 24 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  rowPlace: { height: 63, borderRadius: radius.sm },
  comment: { alignItems: 'flex-start' },
  thumb: { width: 112, aspectRatio: 16 / 9, borderRadius: radius.sm },
  fill: { flex: 1 },
  shrink: { flexShrink: 1 },
  facts: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 12, marginTop: 2 },
  who: { flexDirection: 'row', alignItems: 'baseline', gap: 10, marginBottom: 2 },
  pressed: { opacity: 0.7 },
});
