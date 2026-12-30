import React, { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ResizeMode, Video, type AVPlaybackStatus } from 'expo-av';
import { copy } from '../copy';
import { STATUS_INTERVAL_MS, useViewTracking } from '../hooks/useViewTracking';
import { useSound } from '../site/playback';
import { colors, floatShadow, radius } from '../theme';
import { Button, drawer, IconButton, Picture, Txt } from '../ui';
import { WHEEL } from './Wheel';

const words = copy.watch;
/** In the corner, a video is a little less than half as wide. */
const SMALL = 0.46;

export const usePlayerHeight = () => Math.round((useWindowDimensions().width * 9) / 16);

export interface PlayerProps {
  id: string;
  url: string | null;
  cover?: string;
  /** How far the page went down, and from where its sheet touches the player. */
  scroll: Animated.Value;
  touches: number;
  /** The page hides the place of the player, and the video goes on: it goes on in the corner. */
  docked: boolean;
  onPlaying: (playing: boolean) => void;
  /** Reads the video again, then starts a new player. */
  onRetry: () => Promise<void>;
  onReturn: () => void;
}

/** The video, above the page. The page pushes it away when it is stopped. */
export function Player({ id, url, cover, scroll, touches, docked, onPlaying, onRetry, onReturn }: PlayerProps) {
  const { top, bottom } = useSafeAreaInsets();
  const { width, height: screen } = useWindowDimensions();
  const height = usePlayerHeight();
  const player = useRef<Video>(null);
  const focused = useIsFocused();
  const { onPlaybackStatusUpdate } = useViewTracking(id);
  const dock = useRef(new Animated.Value(0)).current;
  // A file that does not play is said, not left black.
  const [broken, setBroken] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const playable = url !== null && !broken;
  useSound();

  useEffect(() => { Animated.timing(dock, { toValue: docked ? 1 : 0, duration: 320, easing: drawer, useNativeDriver: true }).start(); }, [docked, dock]);
  // Under another page, nothing is heard.
  useEffect(() => { if (!focused) void player.current?.pauseAsync().catch(() => undefined); }, [focused]);

  const onStatus = (status: AVPlaybackStatus) => {
    onPlaybackStatusUpdate(status);
    if (!status.isLoaded && status.error) setBroken(true);
    onPlaying(status.isLoaded && status.isPlaying);
  };
  const stop = () => { void player.current?.pauseAsync().catch(() => undefined); };

  const pushed = scroll.interpolate({ inputRange: [touches, touches + top + height], outputRange: [0, -(top + height)], extrapolate: 'clamp' });
  const cornerX = width - 12 - (width * SMALL) / 2 - width / 2;
  const cornerY = screen - Math.max(bottom, 16) - WHEEL - 20 - (height * SMALL) / 2 - (top + height / 2);
  const away = Animated.subtract(1, dock);
  const transform = [
    { translateX: dock.interpolate({ inputRange: [0, 1], outputRange: [0, cornerX] }) },
    { translateY: Animated.add(Animated.multiply(pushed, away), dock.interpolate({ inputRange: [0, 1], outputRange: [0, cornerY] })) },
    { scale: dock.interpolate({ inputRange: [0, 1], outputRange: [1, SMALL] }) },
  ];

  return (
    <Animated.View style={[styles.player, docked && styles.docked, { top, width, height, transform }]}>
      {playable ? (
        <Video
          ref={player}
          source={{ uri: url }}
          style={styles.fill}
          videoStyle={styles.fill}
          useNativeControls={!docked}
          shouldPlay
          resizeMode={ResizeMode.CONTAIN}
          posterSource={cover ? { uri: cover } : undefined}
          usePoster={Boolean(cover)}
          progressUpdateIntervalMillis={STATUS_INTERVAL_MS}
          onPlaybackStatusUpdate={onStatus}
          onError={() => { setBroken(true); onPlaying(false); }}
        />
      ) : (
        <Picture src={cover} style={styles.fill} />
      )}
      {!playable && <View style={styles.message}><Txt weight="medium" center>{words.notPlayable}</Txt><Button label={copy.common.retry} loading={retrying} onPress={() => { setRetrying(true); void onRetry(); }} /></View>}
      {docked && (
        <>
          <Pressable accessibilityRole="button" accessibilityLabel={words.backToVideo} style={StyleSheet.absoluteFill} onPress={onReturn} />
          <IconButton floating icon="x" label={words.stop} onPress={stop} size={80} style={styles.stop} />
        </>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  player: { position: 'absolute', left: 0, zIndex: 20, backgroundColor: colors.black, overflow: 'hidden' },
  docked: { borderRadius: radius.sheet, overflow: 'visible', ...floatShadow },
  fill: { width: '100%', height: '100%' },
  message: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center', gap: 14, padding: 24, backgroundColor: colors.scrim },
  stop: { position: 'absolute', top: -16, right: -8 },
});
