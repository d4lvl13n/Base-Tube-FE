import React from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { Link } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { copy } from '../copy';
import { colors, fonts, GUTTER } from '../theme';
import { IconButton, Txt } from '../ui';
import { useFinish } from './finish';

export interface AuthPageProps {
  title: string;
  /** What must be read before the fields: where the code went. */
  note?: string;
  /** The person can leave without finishing. */
  closable?: boolean;
  onBack?: () => void;
  /** The other way in. */
  other?: { question: string; link: string; href: '/(auth)/sign-in' | '/(auth)/sign-up' };
  children: React.ReactNode;
}

/** An account form: a title, its fields, one filled button. */
export function AuthPage({ title, note, closable = true, onBack, other, children }: AuthPageProps) {
  const { top, bottom } = useSafeAreaInsets();
  const finish = useFinish();
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.page}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.body, { paddingTop: top + 8, paddingBottom: bottom + 24 }]}>
        <View style={styles.bar}>
          {onBack && <IconButton icon="arrow-left" label={copy.common.back} onPress={onBack} style={styles.back} />}
          {closable && <IconButton icon="x" label={copy.common.close} onPress={finish} style={styles.close} />}
        </View>
        <Txt size="hero" weight="semibold" accessibilityRole="header">{title}</Txt>
        {note && <Txt tone="fg2" style={styles.note}>{note}</Txt>}
        <View style={styles.form}>{children}</View>
        {other && (
          <View style={styles.other}>
            <Txt tone="fg2">{other.question}</Txt>
            <Link replace href={other.href} style={styles.link}>{other.link}</Link>
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.surface },
  body: { flexGrow: 1, width: '100%', maxWidth: 480, alignSelf: 'center', paddingHorizontal: GUTTER + 4 },
  bar: { height: 44, flexDirection: 'row', marginBottom: 20 },
  back: { marginLeft: -10 },
  close: { marginLeft: 'auto', marginRight: -10 },
  note: { marginTop: 8 },
  form: { marginTop: 28, gap: 16 },
  other: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', columnGap: 6, marginTop: 28 },
  link: { paddingVertical: 12, color: colors.fg, fontFamily: fonts.medium, fontSize: 14, textDecorationLine: 'underline' },
});
