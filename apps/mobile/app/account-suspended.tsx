import React, { useCallback, useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '@clerk/clerk-expo';
import { SUPPORT_EMAIL } from '../src/config';
import { copy } from '../src/copy';
import { markAccountScreenDismissed, useAccountStatus } from '../src/lib/accountStatus';
import { writeToSupport } from '../src/site/AboutRows';
import { colors, GUTTER } from '../src/theme';
import { Button, Txt, useLeave } from '../src/ui';

const words = copy.suspended;

/**
 * Shown by `AccountGate` (app/_layout.tsx) when the server refuses the signed-in account. It is not a
 * dead end: public pages still answer. Leaving it any way counts as read, so it cannot come back by
 * itself; a refused action brings it back. It closes when the account is restored.
 */
export default function AccountSuspendedScreen() {
  const { top, bottom } = useSafeAreaInsets();
  const { signOut } = useAuth();
  const { restriction } = useAccountStatus();
  const leave = useLeave();
  const kind = restriction === 'banned' ? 'banned' : 'suspended';
  useEffect(() => () => markAccountScreenDismissed(), []);
  // Restored, or signed out: nothing to say any more.
  const over = restriction === null;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (over) leave(); }, [over]);
  const write = useCallback(() => void writeToSupport(words.subject[kind]), [kind]);
  return (
    <View style={[styles.page, { paddingTop: top + 40, paddingBottom: Math.max(bottom, 16) + 8 }]}>
      <View style={styles.words}>
        <Txt size="hero" weight="semibold" accessibilityRole="header">{words.titles[kind]}</Txt>
        <Txt size="title" tone="fg2" style={styles.body}>{words.bodies[kind]}</Txt>
        <Txt tone="fg2" selectable style={styles.body}>{SUPPORT_EMAIL}</Txt>
      </View>
      <View style={styles.actions}>
        <Button block variant="solid" label={words.keep} onPress={leave} />
        <Button block label={words.contact} onPress={write} />
        <Button block variant="ghost" label={words.signOut} onPress={() => void signOut()} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, paddingHorizontal: GUTTER + 4, backgroundColor: colors.surface },
  words: { flex: 1, justifyContent: 'center' },
  body: { marginTop: 14 },
  actions: { gap: 10 },
});
