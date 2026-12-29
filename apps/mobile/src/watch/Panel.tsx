import React, { useEffect, useRef, useState } from 'react';
import { Animated, BackHandler, KeyboardAvoidingView, Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import { colors, GUTTER, radius } from '../theme';
import { copy } from '../copy';
import { drawer, IconButton, Txt } from '../ui';

/** The comments and the details go under the player: the video goes on. */
export function Panel({ open, top, title, onClose, children }: { open: boolean; /** The end of the player. */ top: number; title: string; onClose: () => void; children: React.ReactNode }) {
  const { height } = useWindowDimensions();
  const shown = useRef(new Animated.Value(0)).current;
  const [mounted, setMounted] = useState(open);
  useEffect(() => {
    if (open) setMounted(true);
    Animated.timing(shown, { toValue: open ? 1 : 0, duration: open ? 320 : 220, easing: drawer, useNativeDriver: true }).start(({ finished }) => { if (finished && !open) setMounted(false); });
    if (!open) return;
    const back = BackHandler.addEventListener('hardwareBackPress', () => { onClose(); return true; });
    return () => back.remove();
  }, [open, onClose, shown]);
  if (!mounted) return null;
  return (
    <Animated.View accessibilityViewIsModal style={[styles.panel, { top, transform: [{ translateY: shown.interpolate({ inputRange: [0, 1], outputRange: [height - top, 0] }) }] }]}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={top} style={styles.fill}>
        <View style={styles.head}>
          <Txt size="title" weight="semibold" accessibilityRole="header" style={styles.fill}>{title}</Txt>
          <IconButton icon="x" label={copy.common.close} onPress={onClose} />
        </View>
        {children}
      </KeyboardAvoidingView>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  panel: { position: 'absolute', left: 0, right: 0, bottom: 0, zIndex: 45, backgroundColor: colors.raised, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, overflow: 'hidden' },
  fill: { flex: 1 },
  head: { flexDirection: 'row', alignItems: 'center', height: 56, paddingLeft: GUTTER, paddingRight: 8 },
});
