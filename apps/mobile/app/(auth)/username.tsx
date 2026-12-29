import React, { useState } from 'react';
import { useSignUp, useUser } from '@clerk/clerk-expo';
import { AuthPage } from '../../src/auth/AuthPage';
import { useFinish } from '../../src/auth/finish';
import { useTry } from '../../src/auth/useTry';
import { copy } from '../../src/copy';
import { Button, Field, LoadError } from '../../src/ui';

const words = copy.join;

/**
 * The name others see. Where an account can exist without one, it can wait; where it cannot, the
 * account is only created with it.
 */
export default function UsernameScreen() {
  const { user } = useUser();
  const { signUp, setActive } = useSignUp();
  const finish = useFinish();
  const { busy, error, setError, attempt } = useTry();
  const [username, setUsername] = useState(user?.username ?? '');
  const submit = () => {
    const name = username.trim();
    if (!name || busy) return;
    void attempt(async () => {
      if (user) await user.update({ username: name });
      else {
        const done = await signUp!.update({ username: name });
        if (done.status !== 'complete') return setError(words.another);
        await setActive!({ session: done.createdSessionId });
      }
      finish();
    });
  };
  return (
    <AuthPage title={words.usernameTitle} closable={false}>
      <Field label={words.username} value={username} onChangeText={setUsername} autoFocus autoCapitalize="none" autoCorrect={false} autoComplete="username-new" returnKeyType="go" onSubmitEditing={submit} />
      {error && <LoadError>{error}</LoadError>}
      <Button block variant="solid" label={words.saveUsername} loading={busy} disabled={!username.trim()} onPress={submit} />
      <Button block variant="ghost" label={user ? words.skip : copy.common.cancel} disabled={busy} onPress={finish} />
    </AuthPage>
  );
}
