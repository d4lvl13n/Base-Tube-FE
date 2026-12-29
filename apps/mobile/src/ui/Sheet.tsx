import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { copy } from '../copy';
import { colors, GUTTER, radius } from '../theme';
import { IconButton } from './Button';
import { Txt } from './Txt';

/** The curve of what comes from the bottom of a phone. */
export const drawer = Easing.bezier(0.32, 0.72, 0, 1);

/** A decision or a short form, from the bottom, under the thumb. */
export function Sheet({ open, title, onClose, children }: { open: boolean; title: string; onClose: () => void; children: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const shown = useRef(new Animated.Value(0)).current;
  const [mounted, setMounted] = useState(open);
  useEffect(() => {
    if (open) setMounted(true);
    Animated.timing(shown, { toValue: open ? 1 : 0, duration: open ? 320 : 220, easing: drawer, useNativeDriver: true }).start(({ finished }) => { if (finished && !open) setMounted(false); });
  }, [open, shown]);
  if (!mounted) return null;
  return (
    <Modal visible transparent animationType="none" statusBarTranslucent onRequestClose={onClose}>
      <Animated.View style={[StyleSheet.absoluteFill, styles.scrim, { opacity: shown }]}>
        <Pressable accessibilityRole="button" accessibilityLabel={copy.common.close} style={StyleSheet.absoluteFill} onPress={onClose} />
      </Animated.View>
      <KeyboardAvoidingView pointerEvents="box-none" behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.place}>
        <Animated.View accessibilityViewIsModal style={[styles.panel, { maxHeight: height * 0.88, transform: [{ translateY: shown.interpolate({ inputRange: [0, 1], outputRange: [height, 0] }) }] }]}>
          <View style={styles.head}>
            <Txt size="title" weight="semibold" accessibilityRole="header" style={styles.title}>{title}</Txt>
            <IconButton icon="x" label={copy.common.close} onPress={onClose} />
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: GUTTER, paddingBottom: Math.max(insets.bottom, 16) + 8 }}>{children}</ScrollView>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  scrim: { backgroundColor: colors.scrim },
  place: { flex: 1, justifyContent: 'flex-end' },
  panel: { borderTopLeftRadius: radius.sheet, borderTopRightRadius: radius.sheet, backgroundColor: colors.overlay, overflow: 'hidden' },
  head: { flexDirection: 'row', alignItems: 'center', paddingLeft: GUTTER, paddingRight: 8, paddingTop: 10, paddingBottom: 6 },
  title: { flex: 1 },
});
