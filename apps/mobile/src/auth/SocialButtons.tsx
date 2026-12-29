import React from 'react';
import { StyleSheet, View } from 'react-native';
import * as AppleAuthentication from 'expo-apple-authentication';
import { copy } from '../copy';
import { colors, hairline, radius } from '../theme';
import { Button, LoadError, Txt } from '../ui';
import { useAppleOffered, useSocial } from './social';

/** The accounts a person already has. The button of Apple is drawn by the phone, as Apple asks. */
export function SocialButtons({ signingUp }: { signingUp?: boolean }) {
  const apple = useAppleOffered();
  const { start, busy, error } = useSocial();
  const { SIGN_UP, CONTINUE } = AppleAuthentication.AppleAuthenticationButtonType;
  return (
    <View>
      <View style={styles.or}><View style={styles.line} /><Txt size="sm" tone="fg3">{copy.join.or}</Txt><View style={styles.line} /></View>
      <View style={styles.buttons}>
        {error && <LoadError>{error}</LoadError>}
        {apple && (
          <AppleAuthentication.AppleAuthenticationButton
            buttonType={signingUp ? SIGN_UP : CONTINUE}
            buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.WHITE}
            cornerRadius={radius.md}
            onPress={() => { if (!busy) void start('apple'); }}
            style={styles.apple}
          />
        )}
        <Button block label={copy.join.google} loading={busy === 'google'} disabled={busy === 'apple'} onPress={() => void start('google')} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  or: { flexDirection: 'row', alignItems: 'center', gap: 14, marginVertical: 22 },
  line: { flex: 1, height: hairline, backgroundColor: colors.lineStrong },
  buttons: { gap: 12 },
  apple: { height: 46, width: '100%' },
});
