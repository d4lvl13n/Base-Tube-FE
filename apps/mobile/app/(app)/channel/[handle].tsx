import React, { useCallback, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useInfiniteQuery } from '@tanstack/react-query';
import type { Channel } from '@basetube/api';
import { copy } from '../../../src/copy';
import { api } from '../../../src/lib/client';
import { isMissing } from '../../../src/lib/errors';
import { plainText } from '../../../src/lib/format';
import { useRefresh } from '../../../src/lib/useRefresh';
import { coverOf, once, ownFaceOf, type SiteVideo } from '../../../src/site/content';
import { linesOf } from '../../../src/site/places';
import { PartTitle } from '../../../src/site/Rail';
import { Rising } from '../../../src/site/Rising';
import { SubscribeButton } from '../../../src/site/SubscribeButton';
import { channelFacts, ChannelGround, VideoLine } from '../../../src/site/Tile';
import { goOn, useWide, WallEnd } from '../../../src/site/Wall';
import { colors, GUTTER } from '../../../src/theme';
import { Avatar, Button, EmptyState, FloatingBack, LoadError, Shade, Sheet, Skeleton, StatusShade, Txt } from '../../../src/ui';

const words = copy.channel;
const LIMIT = 20;
const hasPicture = (video: SiteVideo) => Boolean(coverOf(video));

/** These two answers count their pages instead of saying whether there are more. */
const hasMore = (paging?: { page: number; totalPages: number }) => Boolean(paging && paging.page < paging.totalPages);

interface ChannelPage { channel?: Channel; videos: SiteVideo[]; more: boolean }

export default function ChannelScreen() {
  const { handle } = useLocalSearchParams<{ handle: string }>();
  const router = useRouter();
  const wide = useWide();
  const { top, bottom } = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const stageHeight = Math.round(height * 0.58);

  // The first answer holds the channel and its first videos.
  const pages = useInfiniteQuery({
    queryKey: ['channel', handle],
    queryFn: async ({ pageParam: { page, id } }): Promise<ChannelPage> => {
      if (page === 1) {
        const { data } = await api.channels.overview(handle, LIMIT);
        return { channel: data.channel, videos: data.videos ?? [], more: hasMore(data.pagination) };
      }
      const { data, pagination } = await api.channels.getVideos(id, page, LIMIT);
      return { videos: data ?? [], more: hasMore(pagination) };
    },
    initialPageParam: { page: 1, id: 0 },
    getNextPageParam: (last, all) => (last.more ? { page: all.length + 1, id: all[0].channel!.id } : undefined),
    enabled: Boolean(handle),
  });
  const { refreshing, onRefresh } = useRefresh(pages.refetch as () => Promise<unknown>);
  const channel = pages.data?.pages[0].channel;
  const videos = useMemo(() => once(pages.data?.pages.flatMap((page) => page.videos) ?? []), [pages.data]);
  const lines = useMemo(() => linesOf(videos, hasPicture, wide), [videos, wide]);
  const cover = videos.map(coverOf).find(Boolean);

  if (!channel) {
    return (
      <View style={styles.page}>
        {pages.isPending ? <Skeleton style={{ height: stageHeight, borderRadius: 0 }} /> : (
          <View style={{ paddingTop: top + 72 }}>
            {isMissing(pages.error)
              ? <EmptyState title={words.missing} action={<Button variant="solid" label={words.toChannels} onPress={() => router.replace('/channels')} />} />
              : <LoadError retrying={pages.isFetching} onRetry={() => void pages.refetch()} style={{ marginHorizontal: GUTTER }}>{words.failed}</LoadError>}
          </View>
        )}
        <FloatingBack />
      </View>
    );
  }

  return (
    <View style={styles.page}>
      <Rising
        stageHeight={stageHeight}
        refreshing={refreshing}
        onRefresh={onRefresh}
        stage={<ChannelStage channel={channel} cover={cover} top={top} />}
        header={videos.length > 0 ? <PartTitle>{words.videos}</PartTitle> : <EmptyState title={words.none} />}
        data={lines}
        keyOf={(line) => line.key}
        renderLine={(line) => <VideoLine line={line} wide={wide} fact="views" withChannel={false} />}
        footer={<WallEnd pages={pages} failed={words.moreFailed} />}
        onEnd={goOn(pages)}
        bottom={bottom + 24}
      />
      <FloatingBack />
    </View>
  );
}

/** The channel says who it is on its own picture. */
function ChannelStage({ channel, cover, top }: { channel: Channel; cover?: string; top: number }) {
  const [reading, setReading] = useState(false);
  const close = useCallback(() => setReading(false), []);
  const about = plainText(channel.description);
  return (
    <View style={StyleSheet.absoluteFill}>
      <ChannelGround channel={channel} picture={cover} />
      <Shade height="85%" />
      <StatusShade height={top} />
      <View style={styles.words}>
        <Avatar src={ownFaceOf(channel)} name={channel.name} size={76} />
        <Txt size="stage" weight="semibold" accessibilityRole="header" numberOfLines={2} style={styles.name}>{channel.name}</Txt>
        <View style={styles.facts}>{channelFacts(channel).map((fact) => <Txt key={fact} tone="fg2" figures>{fact}</Txt>)}</View>
        {about !== '' && <Txt tone="fg2" numberOfLines={2} onPress={() => setReading(true)} accessibilityRole="button" style={styles.about}>{about}</Txt>}
        <SubscribeButton channel={channel} style={styles.subscribe} />
      </View>
      <Sheet open={reading} title={channel.name} onClose={close}><Txt selectable>{about}</Txt></Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.surface },
  words: { position: 'absolute', left: GUTTER, right: GUTTER, bottom: 48, alignItems: 'flex-start' },
  name: { marginTop: 14 },
  facts: { flexDirection: 'row', gap: 14, marginTop: 6 },
  about: { marginTop: 10 },
  subscribe: { marginTop: 18 },
});
