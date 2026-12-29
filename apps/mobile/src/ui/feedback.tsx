import React, { useEffect, useRef, useSyncExternalStore } from 'react';
import { AccessibilityInfo, Animated, Easing, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { copy } from '../copy';
import { colors, floatShadow, radius } from '../theme';
import { Button } from './Button';
import { Txt } from './Txt';

const breath = new Animated.Value(1);
let breathing = 0;
let loop: Animated.CompositeAnimation | null = null;

/** The place of what is loading, in its final shape. They all breathe together. */
export function Skeleton({ style }: { style?: StyleProp<ViewStyle> }) {
  useEffect(() => {
    if (breathing++ === 0) {
      const to = (toValue: number) => Animated.timing(breath, { toValue, duration: 900, easing: Easing.inOut(Easing.ease), useNativeDriver: true });
      loop = Animated.loop(Animated.sequence([to(0.55), to(1)]));
      loop.start();
    }
    return () => { if (--breathing === 0) loop?.stop(); };
  }, []);
  return <Animated.View accessible={false} style={[styles.skeleton, { opacity: breath }, style]} />;
}

/** Something could not be read: what, and the way to try again. */
export function LoadError({ children, onRetry, retrying, style }: { children: string; onRetry?: () => void; retrying?: boolean; style?: StyleProp<ViewStyle> }) {
  return (
    <View accessibilityRole="alert" style={[styles.error, style]}>
      <Txt style={styles.grow}>{children}</Txt>
      {onRetry && <Button label={copy.common.retry} onPress={onRetry} loading={retrying} />}
    </View>
  );
}

/** Nothing here yet, and the button that changes it. */
export function EmptyState({ title, body, action, style }: { title: string; body?: string; action?: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.empty, style]}>
      <Txt size="title" weight="semibold" center accessibilityRole="header">{title}</Txt>
      {body && <Txt tone="fg2" center style={styles.emptyBody}>{body}</Txt>}
      {action && <View style={styles.emptyAction}>{action}</View>}
    </View>
  );
}

/** News said once, over the page: what was done, or what was not. */
interface News { id: number; text: string }
let news: News | null = null;
const listeners = new Set<() => void>();
const tell = (next: News | null) => { news = next; listeners.forEach((listener) => listener()); };
const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
export function toast(text: string): void {
  tell({ id: Date.now(), text });
  AccessibilityInfo.announceForAccessibility(text);
}

const STAYS_MS = 4000;

export function ToastHost() {
  const insets = useSafeAreaInsets();
  const current = useSyncExternalStore(subscribe, () => news, () => null);
  const shown = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!current) return;
    const go = (toValue: number) => Animated.timing(shown, { toValue, duration: 200, easing: Easing.out(Easing.cubic), useNativeDriver: true });
    shown.setValue(0);
    go(1).start();
    const timer = setTimeout(() => go(0).start(({ finished }) => { if (finished) tell(null); }), STAYS_MS);
    return () => clearTimeout(timer);
  }, [current, shown]);
  if (!current) return null;
  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.toast, { top: insets.top + 8, opacity: shown, transform: [{ translateY: shown.interpolate({ inputRange: [0, 1], outputRange: [-12, 0] }) }] }]}
    >
      <Txt weight="medium">{current.text}</Txt>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  skeleton: { backgroundColor: colors.fillPressed, borderRadius: 6 },
  error: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: radius.md, backgroundColor: colors.dangerFill },
  grow: { flex: 1 },
  empty: { alignItems: 'center', paddingHorizontal: 24, paddingVertical: 56 },
  emptyBody: { marginTop: 6 },
  emptyAction: { marginTop: 20, alignItems: 'center', gap: 10 },
  toast: { position: 'absolute', left: 16, right: 16, zIndex: 100, paddingHorizontal: 16, paddingVertical: 14, borderRadius: radius.md, backgroundColor: colors.overlay, ...floatShadow },
});
