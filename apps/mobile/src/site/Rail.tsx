import React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { copy } from '../copy';
import { formatDuration } from '../lib/format';
import { GUTTER, radius } from '../theme';
import { Avatar, Button, Picture, Skeleton, Txt } from '../ui';
import { channelHref, coverOf, faceOf, videoHref, type SiteChannel, type SiteVideo } from './content';

/** The name of a part of a page, and the way to all of it. */
export function PartTitle({ children, onAll }: { children: string; onAll?: () => void }) {
  return (
    <View style={styles.head}>
      <Txt size="heading" weight="semibold" accessibilityRole="header" numberOfLines={1} style={styles.grow}>{children}</Txt>
      {onAll && <Button variant="ghost" label={copy.common.all} accessibilityLabel={`${copy.common.all}, ${children}`} onPress={onAll} style={styles.all} />}
    </View>
  );
}

/** Side by side, and it goes on past the edge. */
export function Rail({ title, onAll, children }: { title: string; onAll?: () => void; children: React.ReactNode }) {
  return (
    <View>
      <PartTitle onAll={onAll}>{title}</PartTitle>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.rail}>{children}</ScrollView>
    </View>
  );
}

export function RailSkeleton({ round, title }: { round?: boolean; title: string }) {
  return <Rail title={title}>{[0, 1, 2, 3].map((index) => <Skeleton key={index} style={round ? styles.roundPlace : styles.place} />)}</Rail>;
}

/** A video among others of the same kind. */
export function VideoCard({ video }: { video: SiteVideo }) {
  const router = useRouter();
  const title = video.title || copy.untitled;
  const facts = [video.views_count ? copy.views(video.views_count) : '', video.duration ? formatDuration(video.duration) : ''].filter(Boolean);
  return (
    <Pressable accessibilityRole="link" accessibilityLabel={[title, ...facts].join(', ')} onPress={() => router.push(videoHref(video))} style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      <Picture src={coverOf(video)} style={styles.thumb} fallback={video.channel && <Avatar src={faceOf(video.channel)} name={video.channel.name} size={44} />} />
      <Txt weight="medium" numberOfLines={2} style={styles.title}>{title}</Txt>
      <View style={styles.facts}>{facts.map((one) => <Txt key={one} size="sm" tone="fg3" figures>{one}</Txt>)}</View>
    </Pressable>
  );
}

/** A channel is first the person behind it. */
export function Face({ channel }: { channel: SiteChannel }) {
  const router = useRouter();
  return (
    <Pressable accessibilityRole="link" accessibilityLabel={channel.name} onPress={() => router.push(channelHref(channel))} style={({ pressed }) => [styles.face, pressed && styles.pressed]}>
      <Avatar src={faceOf(channel)} name={channel.name} size={104} />
      <Txt weight="medium" center numberOfLines={1} style={styles.title}>{channel.name}</Txt>
      {channel.subscribers_count ? <Txt size="sm" tone="fg3" center figures numberOfLines={1}>{copy.subscribers(channel.subscribers_count)}</Txt> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  head: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 12, paddingLeft: GUTTER, paddingRight: 6, marginBottom: 6 },
  grow: { flex: 1 },
  all: { paddingHorizontal: 10 },
  rail: { gap: 14, paddingHorizontal: GUTTER },
  card: { width: 236 },
  thumb: { width: 236, aspectRatio: 16 / 9, borderRadius: radius.md },
  title: { marginTop: 10 },
  facts: { flexDirection: 'row', gap: 12, marginTop: 2 },
  face: { width: 116, alignItems: 'center' },
  place: { width: 236, height: 133, borderRadius: radius.md },
  roundPlace: { width: 104, height: 104, borderRadius: 52 },
  pressed: { opacity: 0.8 },
});
