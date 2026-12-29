import React from 'react';
import { useRouter } from 'expo-router';
import { copy } from '../copy';
import { Button, EmptyState } from '../ui';
import { SIGN_IN, SIGN_UP } from './session';

/** In place of what only a member has. */
export function SignInGate({ title }: { title: string }) {
  const router = useRouter();
  return (
    <EmptyState
      title={title}
      action={(
        <>
          <Button variant="solid" label={copy.join.signIn} onPress={() => router.push(SIGN_IN)} />
          <Button variant="ghost" label={copy.join.createAccount} onPress={() => router.push(SIGN_UP)} />
        </>
      )}
    />
  );
}
