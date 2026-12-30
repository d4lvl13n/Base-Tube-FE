import React from 'react';
import { KeyboardAvoidingView, Platform, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { copy } from '../copy';
import { colors, GUTTER } from '../theme';
import { IconButton } from './Button';
import { StatusShade } from './Picture';
import { Txt } from './Txt';

/** Back to where the person was, or home when they came from outside. */
export function useLeave() {
  const router = useRouter();
  return () => { if (router.canGoBack()) router.back(); else router.replace('/'); };
}

export interface PageProps {
  title: string;
  /** In the bar at the bottom: nothing to go back to. */
  tab?: boolean;
  /** Pulled down, it is read again. */
  refresh?: { refreshing: boolean; onRefresh: () => void };
  /** What changes the page, at the bottom of the screen (`FloatingBar`). */
  floating?: React.ReactNode;
  children: React.ReactNode;
}

/** A page of words, forms and lists. The pages of pictures have no frame. */
export function Page({ title, tab, refresh, floating, children }: PageProps) {
  const insets = useSafeAreaInsets();
  const leave = useLeave();
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.page}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        contentContainerStyle={[styles.body, { paddingTop: insets.top + 8, paddingBottom: insets.bottom + (tab || floating ? 110 : 40) }]}
        refreshControl={refresh && <RefreshControl {...refresh} tintColor={colors.fg2} progressViewOffset={insets.top} />}
      >
        {!tab && <IconButton icon="arrow-left" label={copy.common.back} onPress={leave} style={styles.back} />}
        <Txt size="display" weight="semibold" accessibilityRole="header" style={tab ? styles.tabTitle : styles.title}>{title}</Txt>
        {children}
      </ScrollView>
      <StatusShade height={insets.top} />
      {floating}
    </KeyboardAvoidingView>
  );
}

/** The way back, on a picture. Where the top belongs to a player, it waits at the bottom. */
export function FloatingBack({ low }: { low?: boolean }) {
  const insets = useSafeAreaInsets();
  const leave = useLeave();
  return <View pointerEvents="box-none" style={[styles.floating, low ? { bottom: Math.max(insets.bottom, 16) + 9 } : { top: insets.top + 6 }]}><IconButton floating size={low ? 48 : 40} icon="arrow-left" label={copy.common.back} onPress={leave} /></View>;
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.surface },
  body: { flexGrow: 1, width: '100%', maxWidth: 640, alignSelf: 'center', paddingHorizontal: GUTTER },
  back: { marginLeft: -10 },
  title: { marginTop: 8, marginBottom: 24 },
  tabTitle: { marginTop: 12, marginBottom: 24 },
  floating: { position: 'absolute', left: 12, zIndex: 30 },
});
