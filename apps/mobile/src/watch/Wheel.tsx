import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { copy } from '../copy';
import { haptics } from '../lib/haptics';
import { colors, floatShadow } from '../theme';
import { Txt, type IconName } from '../ui';

const words = copy.watch.wheel;
/** From the round button to the actions: far enough apart for a name under each. */
const RADIUS = 184;
export const WHEEL = 58;
const PLACE = 76;

export interface WheelAction {
  key: string;
  label: string;
  icon: IconName;
  /** How many, after the name. */
  count?: number;
  on?: boolean;
  run: () => void;
  /** The wheel stays: a like is often followed by something else. */
  stays?: boolean;
}

/** One round button that holds everything a person can do with the video, on an arc around it. */
export function Wheel({ actions }: { actions: readonly WheelAction[] }) {
  const { bottom } = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  const [drawn, setDrawn] = useState(false);
  const out = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (open) setDrawn(true);
    Animated.timing(out, { toValue: open ? 1 : 0, duration: open ? 240 : 160, easing: Easing.bezier(0.23, 1, 0.32, 1), useNativeDriver: true }).start(({ finished }) => { if (finished && !open) setDrawn(false); });
  }, [open, out]);
  /** From the left of the button to right above it. */
  const at = (index: number) => {
    const angle = Math.PI - (index / (actions.length - 1)) * (Math.PI / 2);
    return { x: Math.cos(angle) * RADIUS, y: -Math.sin(angle) * RADIUS };
  };
  const travel = (to: number) => out.interpolate({ inputRange: [0, 1], outputRange: [to * 0.6, to] });
  return (
    <View pointerEvents="box-none" style={styles.layer}>
      {drawn && (
        <Animated.View style={[StyleSheet.absoluteFill, styles.dim, { opacity: out }]}>
          <Pressable accessibilityRole="button" accessibilityLabel={words.close} style={StyleSheet.absoluteFill} onPress={() => setOpen(false)} />
        </Animated.View>
      )}
      <View pointerEvents="box-none" style={[styles.place, { bottom: Math.max(bottom, 16) + 4 }]}>
        {drawn && actions.map(({ key, label, icon, count, on, run, stays }, index) => {
          const { x, y } = at(index);
          return (
            <Animated.View key={key} style={[styles.action, { opacity: out, transform: [{ translateX: travel(x) }, { translateY: travel(y) }] }]}>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: Boolean(on) }}
                accessibilityLabel={count ? `${label}, ${count}` : label}
                onPress={() => { run(); if (!stays) setOpen(false); }}
                style={({ pressed }) => [styles.press, pressed && styles.pressed]}
              >
                <View style={[styles.round, on && styles.on]}><Feather name={icon} size={21} color={on ? colors.shell : colors.fg} /></View>
                <Txt size="xs" weight="medium" center figures numberOfLines={1}>{count ? `${label} ${count.toLocaleString('en-US')}` : label}</Txt>
              </Pressable>
            </Animated.View>
          );
        })}
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ expanded: open }}
          accessibilityLabel={open ? words.close : words.open}
          onPress={() => { haptics.selection(); setOpen(!open); }}
          style={({ pressed }) => [styles.button, pressed && styles.pressed]}
        >
          <Feather name={open ? 'x' : 'command'} size={24} color={colors.accentInk} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  /** Over the way back and the video in the corner, which are dimmed with the page. */
  layer: { ...StyleSheet.absoluteFillObject, zIndex: 40 },
  dim: { backgroundColor: colors.dim },
  place: { position: 'absolute', right: 18, width: WHEEL, height: WHEEL },
  button: { width: WHEEL, height: WHEEL, borderRadius: WHEEL / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.accent, ...floatShadow },
  action: { position: 'absolute', left: (WHEEL - PLACE) / 2, top: 0, width: PLACE },
  press: { alignItems: 'center', gap: 6 },
  round: { width: 50, height: 50, borderRadius: 25, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.overlay, ...floatShadow },
  on: { backgroundColor: colors.fg },
  pressed: { opacity: 0.8, transform: [{ scale: 0.95 }] },
});
