import React, { useRef, useState } from 'react';
import { StyleSheet, type TextInput } from 'react-native';
import { Link } from 'expo-router';
import { useSignIn } from '@clerk/clerk-expo';
import { AuthPage } from '../../src/auth/AuthPage';
import { useFinish } from '../../src/auth/finish';
import { SocialButtons } from '../../src/auth/SocialButtons';
import { useTry } from '../../src/auth/useTry';
import { copy } from '../../src/copy';
import { colors, fonts } from '../../src/theme';
import { Button, Field, LoadError } from '../../src/ui';

const words = copy.join;

export default function SignInScreen() {
  const { signIn, setActive, isLoaded } = useSignIn();
  const finish = useFinish();
  const { busy, error, setError, attempt } = useTry();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const next = useRef<TextInput>(null);
  const ready = Boolean(email.trim() && password);
  const submit = () => {
    if (!isLoaded || !ready || busy) return;
    void attempt(async () => {
      const { status, createdSessionId } = await signIn.create({ identifier: email.trim(), password });
      if (status !== 'complete') return setError(words.another);
      await setActive({ session: createdSessionId });
      finish();
    });
  };
  return (
    <AuthPage title={words.signIn} other={{ ...words.toSignUp, href: '/(auth)/sign-up' }}>
      <Field label={words.email} value={email} onChangeText={setEmail} autoCapitalize="none" autoCorrect={false} autoComplete="email" textContentType="username" keyboardType="email-address" returnKeyType="next" submitBehavior="submit" onSubmitEditing={() => next.current?.focus()} />
      <Field ref={next} label={words.password} value={password} onChangeText={setPassword} secureTextEntry autoComplete="current-password" textContentType="password" returnKeyType="go" onSubmitEditing={submit} />
      <Link href="/(auth)/reset-password" style={styles.forgot}>{words.forgot}</Link>
      {error && <LoadError>{error}</LoadError>}
      <Button block variant="solid" label={words.signIn} loading={busy} disabled={!ready} onPress={submit} />
      <SocialButtons />
    </AuthPage>
  );
}

const styles = StyleSheet.create({ forgot: { alignSelf: 'flex-start', paddingVertical: 8, color: colors.fg2, fontFamily: fonts.medium, fontSize: 14 } });
