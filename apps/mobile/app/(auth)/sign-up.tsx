import React, { useRef, useState } from 'react';
import type { TextInput } from 'react-native';
import { useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useSignUp } from '@clerk/clerk-expo';
import { AuthPage } from '../../src/auth/AuthPage';
import { SocialButtons } from '../../src/auth/SocialButtons';
import { useTry } from '../../src/auth/useTry';
import { PRIVACY_URL, TERMS_URL } from '../../src/config';
import { copy } from '../../src/copy';
import { Button, Field, LoadError, toast, Txt } from '../../src/ui';

const words = copy.join;

export default function SignUpScreen() {
  const { signUp, setActive, isLoaded } = useSignUp();
  const router = useRouter();
  const { busy, error, setError, attempt } = useTry();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [sent, setSent] = useState(false);
  const next = useRef<TextInput>(null);
  const ready = Boolean(email.trim()) && password.length >= 8;

  const send = () => signUp!.prepareEmailAddressVerification({ strategy: 'email_code' });
  const create = () => {
    if (!isLoaded || !ready || busy) return;
    void attempt(async () => {
      await signUp.create({ emailAddress: email.trim(), password });
      await send();
      setSent(true);
    });
  };
  const check = () => {
    if (!isLoaded || busy) return;
    void attempt(async () => {
      const { status, createdSessionId, missingFields } = await signUp.attemptEmailAddressVerification({ code: code.trim() });
      if (status === 'complete') await setActive({ session: createdSessionId });
      else if (!missingFields.includes('username')) return setError(words.another);
      router.replace('/(auth)/username');
    });
  };

  if (sent) {
    return (
      <AuthPage title={words.codeTitle} note={words.codeSent(email.trim())} onBack={() => { setSent(false); setCode(''); setError(null); }}>
        <Field label={words.code} value={code} onChangeText={setCode} autoFocus keyboardType="number-pad" autoComplete="one-time-code" textContentType="oneTimeCode" maxLength={6} />
        {error && <LoadError>{error}</LoadError>}
        <Button block variant="solid" label={words.verify} loading={busy} disabled={code.trim().length < 6} onPress={check} />
        <Button block variant="ghost" label={words.resend} disabled={busy} onPress={() => void attempt(async () => { await send(); toast(words.resent); })} />
      </AuthPage>
    );
  }
  const page = (href: string, label: string) => <Txt size="xs" weight="medium" accessibilityRole="link" onPress={() => void WebBrowser.openBrowserAsync(href)}>{label}</Txt>;
  return (
    <AuthPage title={words.signUp} other={{ ...words.toSignIn, href: '/(auth)/sign-in' }}>
      <Field label={words.email} value={email} onChangeText={setEmail} autoCapitalize="none" autoCorrect={false} autoComplete="email" textContentType="username" keyboardType="email-address" returnKeyType="next" submitBehavior="submit" onSubmitEditing={() => next.current?.focus()} />
      <Field ref={next} label={words.password} value={password} onChangeText={setPassword} placeholder={words.passwordInfo} secureTextEntry autoComplete="new-password" textContentType="newPassword" returnKeyType="go" onSubmitEditing={create} />
      {error && <LoadError>{error}</LoadError>}
      <Button block variant="solid" label={words.createAccount} loading={busy} disabled={!ready} onPress={create} />
      <Txt size="xs" tone="fg3" center>{words.agree}{page(TERMS_URL, words.terms)}{words.and}{page(PRIVACY_URL, words.privacy)}.</Txt>
      <SocialButtons signingUp />
    </AuthPage>
  );
}
