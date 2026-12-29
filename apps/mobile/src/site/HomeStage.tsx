import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useIsFocused } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ResizeMode, Video, type AVPlaybackStatus } from 'expo-av';
import { useQuery } from '@tanstack/react-query';
import { copy } from '../copy';
import { api } from '../lib/client';
import { colors, GUTTER, radius } from '../theme';
import { Avatar, Button, IconButton, Picture, Shade, Skeleton, StatusShade, Txt } from '../ui';
import { channelHref, coverOf, faceOf, videoHref, type SiteVideo } from './content';
import { useKeptUrl } from './playback';

const words = copy.home;
/** The picture is looked at first; then it comes to life. */
const ALIVE_AFTER_MS = 1800;
const ALIVE_FOR_MS = 30_000;

/** From the top of the screen to the end of the picture. */
export function usePictureHeight() {
  const { width, height } = useWindowDimensions();
  const { top } = useSafeAreaInsets();
  return Math.round(Math.min(top + width * 0.82, height * 0.56));
}

/** The page opens on one video; the other featured ones wait under it. */
export function HomeStage({ videos, covered, onHeight }: { videos: readonly SiteVideo[]; covered: boolean; onHeight: (height: number) => void }) {
  const router = useRouter();
  const { top } = useSafeAreaInsets();
  const pictureHeight = usePictureHeight();
  const [at, setAt] = useState(0);
  const video = videos[at] ?? videos[0];
  const { channel } = video;
  return (
    <View onLayout={({ nativeEvent }) => onHeight(Math.ceil(nativeEvent.layout.height))}>
      <View style={{ height: pictureHeight }}>
        <Moving key={video.id} video={video} still={covered} buttonTop={top + 6} />
        <StatusShade height={top} />
        <Shade of="end" height="55%" />
      </View>
      <View pointerEvents="box-none" style={styles.words}>
        <Txt size="stage" weight="semibold" accessibilityRole="header" numberOfLines={3}>{video.title || copy.untitled}</Txt>
        <View style={styles.actions}>
          <Button variant="solid" icon="play" label={words.watch} accessibilityLabel={`${words.watch}, ${video.title || copy.untitled}`} onPress={() => router.push(videoHref(video))} />
          {channel && (
            <Pressable accessibilityRole="link" accessibilityLabel={channel.name} onPress={() => router.push(channelHref(channel))} style={({ pressed }) => [styles.channel, pressed && styles.pressed]}>
              <Avatar src={faceOf(channel)} name={channel.name} size={36} />
              <Txt weight="medium" numberOfLines={1} style={styles.name}>{channel.name}</Txt>
            </Pressable>
          )}
        </View>
        {videos.length > 1 && (
          <View accessibilityLabel={words.featured} style={styles.others}>
            {videos.map((other, index) => (
              <Pressable
                key={other.id}
                accessibilityRole="button"
                accessibilityState={{ selected: index === at }}
                accessibilityLabel={words.show(other.title || copy.untitled)}
                onPress={() => setAt(index)}
                style={[styles.other, index === at ? styles.here : styles.waiting]}
              >
                <Picture src={coverOf(other)} style={styles.thumb} fallback={other.channel && <Avatar src={faceOf(other.channel)} name={other.channel.name} />} />
              </Pressable>
            ))}
          </View>
        )}
      </View>
    </View>
  );
}

/**
 * Its image at once, then its first seconds without sound, once: it is a picture that moves, not a
 * viewing, so nothing is counted. The image comes back at the end.
 */
function Moving({ video, still, buttonTop }: { video: SiteVideo; still: boolean; buttonTop: number }) {
  const focused = useIsFocused();
  const [alive, setAlive] = useState(false);
  const [moving, setMoving] = useState(false);
  const [held, setHeld] = useState(false);
  const shown = useRef(new Animated.Value(0)).current;
  const { channel } = video;
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let gone = false;
    void AccessibilityInfo.isReduceMotionEnabled().then((calm) => { if (!calm && !gone) timer = setTimeout(() => setAlive(true), ALIVE_AFTER_MS); });
    return () => { gone = true; clearTimeout(timer); };
  }, []);
  // The lists do not say where a video's file is.
  const { data } = useQuery({ queryKey: ['video', String(video.id)], queryFn: () => api.videos.getById(video.id), enabled: alive && focused && !still });
  const source = useKeptUrl(String(video.id), data);
  const fade = (toValue: number) => Animated.timing(shown, { toValue, duration: 600, useNativeDriver: true }).start();
  const end = () => { setMoving(false); setHeld(true); fade(0); };
  const onStatus = (status: AVPlaybackStatus) => {
    if (!status.isLoaded) return;
    if (status.isPlaying && status.positionMillis > 0 && !moving) { setMoving(true); fade(1); }
    if (status.didJustFinish || status.positionMillis >= ALIVE_FOR_MS) end();
  };
  return (
    <View style={StyleSheet.absoluteFill}>
      <Picture src={coverOf(video)} style={StyleSheet.absoluteFill} fallback={channel && <Avatar src={faceOf(channel)} name={channel.name} size={88} />} />
      {alive && source && (
        <Animated.View pointerEvents="none" accessible={false} style={[StyleSheet.absoluteFill, { opacity: shown }]}>
          <Video source={{ uri: source }} isMuted shouldPlay={focused && !still && !held} resizeMode={ResizeMode.COVER} onPlaybackStatusUpdate={held ? undefined : onStatus} onError={end} style={StyleSheet.absoluteFill} videoStyle={styles.fill} />
        </Animated.View>
      )}
      {moving && <IconButton floating size={40} icon={held ? 'play' : 'pause'} label={held ? words.resume : words.pause} onPress={() => setHeld(!held)} style={[styles.hold, { top: buttonTop }]} />}
    </View>
  );
}

export function HomeStageSkeleton() {
  const height = usePictureHeight();
  return (
    <View accessible accessibilityLabel={copy.common.loading}>
      <Skeleton style={{ height, borderRadius: 0 }} />
      <View style={styles.places}><Skeleton style={styles.placeTitle} /><Skeleton style={styles.placeButton} /></View>
    </View>
  );
}

const styles = StyleSheet.create({
  words: { marginTop: -72, paddingHorizontal: GUTTER, paddingBottom: 24 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 16, marginTop: 16 },
  channel: { flex: 1, minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 10 },
  name: { flexShrink: 1 },
  pressed: { opacity: 0.7 },
  others: { flexDirection: 'row', gap: 10, marginTop: 24 },
  other: { flex: 1, maxWidth: 160, padding: 2, borderRadius: radius.md, borderWidth: 2 },
  here: { borderColor: colors.fg },
  waiting: { borderColor: colors.well, opacity: 0.6 },
  thumb: { width: '100%', aspectRatio: 16 / 9, borderRadius: radius.sm },
  fill: { width: '100%', height: '100%' },
  hold: { position: 'absolute', right: 12, zIndex: 5 },
  places: { padding: GUTTER, gap: 14 },
  placeTitle: { height: 72 },
  placeButton: { width: 116, height: 44, borderRadius: radius.md },
});
