import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { copy } from '../copy';
import { formatDuration, timeAgo } from '../lib/format';
import { colors, GUTTER } from '../theme';
import { Avatar, Picture, Shade, Skeleton, Txt } from '../ui';
import { bannerOf, channelHref, coverOf, faceOf, ownFaceOf, publishedOn, videoHref, type SiteChannel, type SiteVideo } from './content';
import type { Line } from './places';

/** Between two pictures of a wall. */
export const GAP = 3;

/** What the order is made of is worth reading: how many watched, or how old. */
export type VideoFact = 'views' | 'age';

export interface VideoTileProps {
  video: SiteVideo;
  fact: VideoFact;
  /** Alone on its line. */
  large: boolean;
  aspect: number;
  withChannel: boolean;
}

/** A picture of the wall, with its words on it. */
function VideoTile({ video, fact, large, aspect, withChannel }: VideoTileProps) {
  const router = useRouter();
  const { channel, duration, views_count: views } = video;
  const title = video.title || copy.untitled;
  const said = fact === 'views' ? (views ? copy.views(views) : '') : timeAgo(publishedOn(video));
  const facts = [said, duration ? formatDuration(duration) : ''].filter(Boolean);
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={[title, withChannel && channel?.name, ...facts].filter(Boolean).join(', ')}
      onPress={() => router.push(videoHref(video))}
      style={({ pressed }) => [styles.tile, { aspectRatio: aspect }, pressed && styles.pressed]}
    >
      <Picture
        src={coverOf(video)}
        style={StyleSheet.absoluteFill}
        // On the channel's own page, its face on every video would say nothing.
        fallback={withChannel && channel ? <View style={styles.face}><Avatar src={faceOf(channel)} name={channel.name} size={large ? 56 : 36} /></View> : undefined}
      />
      <Shade of="tile" height={large ? '70%' : '85%'} />
      <View style={large ? styles.wordsLarge : styles.words}>
        <Txt size={large ? 'heading' : 'ui'} weight={large ? 'semibold' : 'medium'} numberOfLines={2}>{title}</Txt>
        <View style={styles.facts}>
          {withChannel && channel && large && <Txt size="sm" tone="fg2" numberOfLines={1} style={styles.name}>{channel.name}</Txt>}
          {facts.map((one) => <Txt key={one} size={large ? 'sm' : 'xs'} tone="fg2" figures numberOfLines={1}>{one}</Txt>)}
        </View>
      </View>
    </Pressable>
  );
}

const aspectOf = (count: number, wide: boolean) => (count === 2 && !wide ? 1.18 : 16 / 9);

/** One line of a wall, from edge to edge. */
export const VideoLine = React.memo(function VideoLine({ line, wide, fact, withChannel = true }: { line: Line<SiteVideo>; wide: boolean; fact: VideoFact; withChannel?: boolean }) {
  return (
    <View style={styles.line}>
      {line.items.map((video) => <VideoTile key={video.id} video={video} fact={fact} large={line.items.length === 1} aspect={aspectOf(line.items.length, wide)} withChannel={withChannel} />)}
    </View>
  );
});

/** The same places, before the pictures are known. */
export function WallSkeleton({ wide, lines = 5 }: { wide: boolean; lines?: number }) {
  return (
    <View accessible accessibilityLabel={copy.common.loading}>
      {Array.from({ length: lines }, (_, index) => {
        const count = wide ? 2 + (index % 2) : index % 3 === 0 ? 1 : 2;
        return <View key={index} style={styles.line}>{Array.from({ length: count }, (_none, at) => <Skeleton key={at} style={[styles.place, { aspectRatio: aspectOf(count, wide) }]} />)}</View>;
      })}
    </View>
  );
}

/**
 * What stands behind a channel's name: its wide image. Without one, the face of its owner, out of
 * focus and as large as the place.
 */
export function ChannelGround({ channel, picture }: { channel: SiteChannel; picture?: string }) {
  const banner = bannerOf(channel) ?? picture;
  const face = ownFaceOf(channel);
  const ground = <Picture src={face} blur style={[StyleSheet.absoluteFill, styles.ground]} />;
  return banner ? <Picture src={banner} fallback={ground} style={StyleSheet.absoluteFill} /> : ground;
}

export type ChannelFact = 'subscribers' | 'joined';
export const channelFacts = ({ subscribers_count: subscribers = 0, videos_count: videos = 0, createdAt }: SiteChannel, fact: ChannelFact = 'subscribers'): string[] => {
  if (fact === 'joined') return createdAt ? [copy.joined(timeAgo(createdAt))] : [];
  return [subscribers > 0 && copy.subscribers(subscribers), videos > 0 && copy.videos(videos)].filter(Boolean) as string[];
};

/** One channel on its own picture. */
export const ChannelTile = React.memo(function ChannelTile({ channel, fact, large }: { channel: SiteChannel; fact: ChannelFact; large: boolean }) {
  const router = useRouter();
  const facts = channelFacts(channel, fact);
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={[channel.name, ...facts].join(', ')}
      onPress={() => router.push(channelHref(channel))}
      style={({ pressed }) => [styles.tile, styles.channel, { aspectRatio: large ? 1.25 : 2 }, pressed && styles.pressed]}
    >
      <ChannelGround channel={channel} />
      <Shade of={large ? 'stage' : 'tile'} height={large ? '70%' : '90%'} />
      <View style={styles.channelWords}>
        <Avatar src={ownFaceOf(channel)} name={channel.name} size={large ? 72 : 52} />
        <View style={styles.name}>
          <Txt size={large ? 'display' : 'heading'} weight="semibold" numberOfLines={1}>{channel.name}</Txt>
          {facts.length > 0 && <View style={styles.facts}>{facts.map((one) => <Txt key={one} size="sm" tone="fg2" figures>{one}</Txt>)}</View>}
        </View>
      </View>
    </Pressable>
  );
});

export function ChannelWallSkeleton() {
  return <View accessible accessibilityLabel={copy.common.loading} style={styles.channelPlaces}>{[1.25, 2, 2, 2].map((aspectRatio, index) => <Skeleton key={index} style={[styles.place, { aspectRatio }]} />)}</View>;
}

const styles = StyleSheet.create({
  line: { flexDirection: 'row', gap: GAP, marginBottom: GAP, backgroundColor: colors.surface },
  tile: { flex: 1, overflow: 'hidden', backgroundColor: colors.well },
  channel: { flex: 0, width: '100%', marginBottom: GAP },
  pressed: { opacity: 0.8 },
  place: { flexGrow: 1, flexBasis: 0, borderRadius: 0 },
  channelPlaces: { gap: GAP },
  face: { position: 'absolute', top: 12, left: 12 },
  words: { position: 'absolute', left: 10, right: 10, bottom: 10 },
  wordsLarge: { position: 'absolute', left: GUTTER, right: GUTTER, bottom: 14 },
  facts: { flexDirection: 'row', alignItems: 'center', columnGap: 12, marginTop: 3 },
  name: { flex: 1 },
  ground: { backgroundColor: colors.raised },
  channelWords: { position: 'absolute', left: GUTTER, right: GUTTER, bottom: 16, flexDirection: 'row', alignItems: 'center', gap: 14 },
});
