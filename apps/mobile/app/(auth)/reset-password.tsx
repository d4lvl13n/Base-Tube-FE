import React, { useState } from 'react';
import { useRouter } from 'expo-router';
import { useSignIn } from '@clerk/clerk-expo';
import { AuthPage } from '../../src/auth/AuthPage';
import { useFinish } from '../../src/auth/finish';
import { useTry } from '../../src/auth/useTry';
import { copy } from '../../src/copy';
import { Button, Field, LoadError } from '../../src/ui';

const words = copy.join;

export default function ResetPasswordScreen() {
  const { signIn, setActive, isLoaded } = useSignIn();
  const router = useRouter();
  const finish = useFinish();
  const { busy, error, setError, attempt } = useTry();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [sent, setSent] = useState(false);

  const send = () => {
    if (!isLoaded || !email.trim() || busy) return;
    void attempt(async () => {
      await signIn.create({ strategy: 'reset_password_email_code', identifier: email.trim() });
      setSent(true);
    });
  };
  const save = () => {
    if (!isLoaded || busy) return;
    void attempt(async () => {
      const { status, createdSessionId } = await signIn.attemptFirstFactor({ strategy: 'reset_password_email_code', code: code.trim(), password });
      if (status !== 'complete') return setError(words.another);
      await setActive({ session: createdSessionId });
      finish();
    });
  };

  if (sent) {
    return (
      <AuthPage title={words.newPasswordTitle} note={words.codeSent(email.trim())} onBack={() => { setSent(false); setCode(''); setError(null); }}>
        <Field label={words.code} value={code} onChangeText={setCode} autoFocus keyboardType="number-pad" autoComplete="one-time-code" textContentType="oneTimeCode" maxLength={6} />
        <Field label={words.newPassword} value={password} onChangeText={setPassword} placeholder={words.passwordInfo} secureTextEntry autoComplete="new-password" textContentType="newPassword" returnKeyType="go" onSubmitEditing={save} />
        {error && <LoadError>{error}</LoadError>}
        <Button block variant="solid" label={words.savePassword} loading={busy} disabled={code.trim().length < 6 || password.length < 8} onPress={save} />
      </AuthPage>
    );
  }
  return (
    <AuthPage title={words.resetTitle} onBack={() => { if (router.canGoBack()) router.back(); else router.replace('/(auth)/sign-in'); }}>
      <Field label={words.email} value={email} onChangeText={setEmail} autoFocus autoCapitalize="none" autoCorrect={false} autoComplete="email" textContentType="username" keyboardType="email-address" returnKeyType="go" onSubmitEditing={send} />
      {error && <LoadError>{error}</LoadError>}
      <Button block variant="solid" label={words.sendCode} loading={busy} disabled={!email.trim()} onPress={send} />
    </AuthPage>
  );
}
