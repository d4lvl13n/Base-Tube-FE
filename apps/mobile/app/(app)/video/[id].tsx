import React, { useCallback, useMemo, useRef, useState } from 'react';
import { Animated, Platform, Pressable, ScrollView, Share, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import type { Video } from '@basetube/api';
import { useWhenSignedIn } from '../../../src/auth/session';
import { videoWebUrl } from '../../../src/config';
import { copy } from '../../../src/copy';
import { api } from '../../../src/lib/client';
import { isMissing } from '../../../src/lib/errors';
import { plainText, shortDay, timeAgo } from '../../../src/lib/format';
import { haptics } from '../../../src/lib/haptics';
import { channelHref, channelKey, coverOf, faceOf, once, type SiteVideo } from '../../../src/site/content';
import { linesOf } from '../../../src/site/places';
import { ADDRESS_LIFE_MS, useKeptUrl } from '../../../src/site/playback';
import { PartTitle, Rail, VideoCard } from '../../../src/site/Rail';
import { Rising, type RisingHandle } from '../../../src/site/Rising';
import { SubscribeButton, useStanding } from '../../../src/site/SubscribeButton';
import { VideoLine } from '../../../src/site/Tile';
import { goOn, useWide, WallEnd } from '../../../src/site/Wall';
import { colors, GUTTER, radius } from '../../../src/theme';
import { Avatar, Button, EmptyState, FloatingBack, LoadError, Skeleton, Txt } from '../../../src/ui';
import { Comments, useComments } from '../../../src/watch/Comments';
import { Panel } from '../../../src/watch/Panel';
import { Player, usePlayerHeight } from '../../../src/watch/Player';
import { ReportSheet, type ReportTarget } from '../../../src/watch/ReportSheet';
import { useLike } from '../../../src/watch/useLike';
import { Wheel, type WheelAction } from '../../../src/watch/Wheel';

const words = copy.watch;
const hasPicture = (video: SiteVideo) => Boolean(coverOf(video));

export default function VideoScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { top } = useSafeAreaInsets();
  const playerHeight = usePlayerHeight();
  const video = useQuery({ queryKey: ['video', id], queryFn: () => api.videos.getById(id), enabled: Boolean(id) });
  const expired = video.isFetching && Date.now() - video.dataUpdatedAt > ADDRESS_LIFE_MS;
  if (video.data && !expired) return <Watch key={id} id={id} video={video.data} onReadAgain={video.refetch} />;
  return (
    <View style={styles.page}>
      {video.isPending || expired ? (
        <View accessible accessibilityLabel={copy.common.loading} style={{ paddingTop: top }}>
          <Skeleton style={{ height: playerHeight, borderRadius: 0 }} />
          <View style={styles.places}><Skeleton style={styles.placeTitle} /><Skeleton style={styles.placeChannel} /></View>
        </View>
      ) : (
        <View style={{ paddingTop: top + 72 }}>
          {isMissing(video.error)
            ? <EmptyState title={words.missing} action={<Button variant="solid" label={words.discover} onPress={() => router.navigate('/discover')} />} />
            : <LoadError retrying={video.isFetching} onRetry={() => void video.refetch()} style={{ marginHorizontal: GUTTER }}>{words.failed}</LoadError>}
        </View>
      )}
      <FloatingBack />
    </View>
  );
}

/** The video stays on top, its words under it, everything one can do in the wheel, and the others rise. */
function Watch({ id, video, onReadAgain }: { id: string; video: Video; onReadAgain: () => Promise<unknown> }) {
  const router = useRouter();
  const wide = useWide();
  const { top, bottom } = useSafeAreaInsets();
  const { height: screen } = useWindowDimensions();
  const playerEnd = top + usePlayerHeight();
  const page = useRef<RisingHandle>(null);
  const scroll = useRef(new Animated.Value(0)).current;
  const [wordsHeight, setWordsHeight] = useState(260);
  const [playing, setPlaying] = useState(false);
  const [gone, setGone] = useState(false);
  const [panel, setPanel] = useState<'comments' | 'details' | null>(null);
  const [report, setReport] = useState<ReportTarget | null>(null);
  const closePanel = useCallback(() => setPanel(null), []);
  const closeReport = useCallback(() => setReport(null), []);
  const whenSignedIn = useWhenSignedIn();
  const { liked, toggle } = useLike(id);
  // Each try starts from a new address and a new player.
  const [attempt, setAttempt] = useState(0);
  const url = useKeptUrl(`${id}/${attempt}`, video);
  const retry = async () => { await onReadAgain(); setAttempt((n) => n + 1); };
  const comments = useComments(id).data?.pages[0].totalComments ?? video.comment_count ?? 0;

  const { channel } = video;
  const title = video.title || copy.untitled;
  const about = plainText(video.description);
  const mine = useStanding(channel).owner;

  // The next videos always show at the bottom of the screen.
  const stageHeight = Math.min(playerEnd + wordsHeight, screen - 84);
  const touches = stageHeight - playerEnd;

  const same = useQuery({ queryKey: ['channel-siblings', channel?.id], queryFn: () => api.channels.getVideos(channel!.id, 1, 13), enabled: Boolean(channel) });
  const trending = useInfiniteQuery({
    queryKey: ['discovery', 'trending'],
    queryFn: ({ pageParam }) => api.discovery.getFeed({ page: pageParam, limit: 20, sort: 'trending', timeFrame: 'all' }),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.pagination?.hasMore ? (last.pagination.page ?? 1) + 1 : undefined),
  });
  const siblings = useMemo(() => once<SiteVideo>(same.data?.data ?? [], [id]).slice(0, 12), [same.data, id]);
  const lines = useMemo(() => linesOf(once<SiteVideo>(trending.data?.pages.flatMap(({ data }) => data ?? []) ?? [], [id, ...siblings.map((one) => one.id)]), hasPicture, wide), [trending.data, siblings, id, wide]);

  const share = async () => {
    haptics.selection();
    const address = videoWebUrl(id);
    // An iPhone shows the page behind the address; Android only reads the message.
    const done = await Share.share(Platform.OS === 'ios' ? { url: address, message: title } : { message: `${title}\n${address}`, title }).catch(() => null);
    if (done?.action === Share.sharedAction) void api.engagement.share(id, 'other').catch(() => undefined);
  };
  const askReport = (target: ReportTarget) => whenSignedIn(() => setReport(target));
  const actions: WheelAction[] = [
    { key: 'like', label: liked ? words.wheel.liked : words.wheel.like, icon: 'heart', count: video.likes_count, on: liked, stays: true, run: toggle },
    { key: 'comments', label: words.wheel.comments, icon: 'message-circle', count: comments, run: () => setPanel('comments') },
    { key: 'details', label: words.wheel.details, icon: 'info', run: () => setPanel('details') },
    { key: 'share', label: words.wheel.share, icon: 'share-2', run: () => void share() },
    ...(mine ? [] : [{ key: 'report', label: words.wheel.report, icon: 'flag' as const, run: () => askReport({ kind: 'video', id }) }]),
  ];
  const openPanel = panel !== null;
  const lastPanel = useRef<'comments' | 'details'>('comments');
  if (panel) lastPanel.current = panel;

  return (
    <View style={styles.page}>
      <Rising
        ref={page}
        scroll={scroll}
        onMove={(y) => { const next = y > touches + playerEnd * 0.5; if (next !== gone) setGone(next); }}
        stageHeight={stageHeight}
        stage={(
          <View style={{ paddingTop: playerEnd }}>
            <View onLayout={({ nativeEvent }) => setWordsHeight(Math.ceil(nativeEvent.layout.height))} style={styles.words}>
              <Txt size="display" weight="semibold" accessibilityRole="header" numberOfLines={4}>{title}</Txt>
              {channel && (
                <View style={styles.channel}>
                  <Pressable accessibilityRole="link" accessibilityLabel={channel.name} onPress={() => router.push(channelHref(channel))} style={({ pressed }) => [styles.who, pressed && { opacity: 0.7 }]}>
                    <Avatar src={faceOf(channel)} name={channel.name} size={44} />
                    <View style={styles.fill}>
                      <Txt weight="medium" numberOfLines={1}>{channel.name}</Txt>
                      {channel.subscribers_count > 0 && <Txt size="sm" tone="fg3" figures>{copy.subscribers(channel.subscribers_count)}</Txt>}
                    </View>
                  </Pressable>
                  <SubscribeButton key={channelKey(channel)} channel={channel} />
                </View>
              )}
              <View style={styles.facts}>
                {video.views_count > 0 && <Txt size="sm" tone="fg2" figures>{copy.exactViews(video.views_count)}</Txt>}
                <Txt size="sm" tone="fg2">{timeAgo(video.createdAt)}</Txt>
              </View>
              {about !== '' && <Txt tone="fg2" numberOfLines={3} accessibilityRole="button" accessibilityHint={copy.common.showMore} onPress={() => setPanel('details')} style={styles.about}>{about}</Txt>}
            </View>
          </View>
        )}
        header={(
          <View style={styles.parts}>
            {siblings.length > 0 && channel && <Rail title={words.sameChannel(channel.name)} onAll={() => router.push(channelHref(channel))}>{siblings.map((one) => <VideoCard key={one.id} video={one} />)}</Rail>}
            {lines.length > 0 && <PartTitle>{words.others}</PartTitle>}
            {trending.isError && !lines.length && <LoadError retrying={trending.isFetching} onRetry={() => void trending.refetch()} style={{ marginHorizontal: GUTTER }}>{copy.discover.failed}</LoadError>}
          </View>
        )}
        data={lines}
        keyOf={(line) => line.key}
        renderLine={(line) => <VideoLine line={line} wide={wide} fact="views" />}
        footer={<WallEnd pages={trending} failed={copy.discover.moreFailed} />}
        onEnd={goOn(trending)}
        bottom={bottom + 110}
      />
      <Player key={attempt} id={id} url={url} onRetry={retry} cover={coverOf(video)} scroll={scroll} touches={touches} docked={gone && playing && !openPanel} onPlaying={setPlaying} onReturn={() => page.current?.toTop()} />
      {/* The clock stays on black while the page goes by. */}
      <View pointerEvents="none" style={[styles.status, { height: top }]} />
      <FloatingBack low />
      <Wheel actions={actions} />
      <Panel open={openPanel} top={gone ? top + 8 : playerEnd} title={lastPanel.current === 'comments' ? copy.comments.title(comments) : words.about} onClose={closePanel}>
        {lastPanel.current === 'comments' ? <Comments videoId={id} onReport={askReport} /> : (
          <ScrollView contentContainerStyle={{ padding: GUTTER, paddingTop: 4, paddingBottom: bottom + 24 }}>
            <Txt size="title" weight="semibold">{title}</Txt>
            <View style={styles.facts}>
              {video.views_count > 0 && <Txt size="sm" tone="fg2" figures>{copy.exactViews(video.views_count)}</Txt>}
              <Txt size="sm" tone="fg2">{shortDay(video.createdAt)}</Txt>
            </View>
            {about !== '' && <Txt selectable tone="fg2" style={styles.about}>{about}</Txt>}
          </ScrollView>
        )}
      </Panel>
      <ReportSheet target={report} onClose={closeReport} />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.surface },
  fill: { flex: 1 },
  places: { padding: GUTTER, gap: 16 },
  placeTitle: { height: 60 },
  placeChannel: { height: 44, width: '60%', borderRadius: radius.md },
  words: { paddingHorizontal: GUTTER, paddingTop: 18, paddingBottom: 22 },
  channel: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 16 },
  who: { flex: 1, minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 12 },
  facts: { flexDirection: 'row', gap: 14, marginTop: 14 },
  about: { marginTop: 8 },
  parts: { gap: 32 },
  status: { position: 'absolute', top: 0, left: 0, right: 0, zIndex: 21, backgroundColor: colors.black },
});
