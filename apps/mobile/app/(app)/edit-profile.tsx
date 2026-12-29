import React, { useState } from 'react';
import { View } from 'react-native';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import type { UserProfile } from '@basetube/api';
import { SignInGate } from '../../src/auth/SignInGate';
import { useMember } from '../../src/auth/session';
import { copy } from '../../src/copy';
import { api } from '../../src/lib/client';
import { ME_QUERY_KEY } from '../../src/lib/query';
import { Button, Field, LoadError, Page, Skeleton, toast, useLeave } from '../../src/ui';
import { useMe } from '../../src/watch/Comments';

const words = copy.profile;

export default function EditProfileScreen() {
  const member = useMember();
  const me = useMe();
  return (
    <Page title={words.edit}>
      {!member ? <SignInGate title={words.signedOut} />
        : me.data ? <Form me={me.data} />
          : me.isError ? <LoadError retrying={me.isFetching} onRetry={() => void me.refetch()}>{words.failed}</LoadError>
            : <View style={{ gap: 20 }}><Skeleton style={{ height: 70 }} /><Skeleton style={{ height: 130 }} /></View>}
    </Page>
  );
}

function Form({ me }: { me: UserProfile }) {
  const queryClient = useQueryClient();
  const leave = useLeave();
  const [name, setName] = useState(me.name ?? '');
  const [bio, setBio] = useState(me.description ?? me.bio ?? '');
  const save = useMutation({
    mutationFn: () => api.profile.updateProfile({ name: name.trim(), description: bio.trim() }),
    onSuccess: () => { void queryClient.invalidateQueries({ queryKey: ME_QUERY_KEY }); toast(words.saved); leave(); },
  });
  return (
    <View style={{ gap: 18 }}>
      <Field label={words.name} value={name} onChangeText={setName} autoCapitalize="words" autoComplete="name" />
      <Field label={words.bio} value={bio} onChangeText={setBio} multiline />
      {save.isError && <LoadError>{words.saveFailed}</LoadError>}
      <Button block variant="solid" label={words.save} loading={save.isPending} disabled={!name.trim()} onPress={() => save.mutate()} />
    </View>
  );
}
