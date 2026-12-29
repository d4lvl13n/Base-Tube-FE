import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { SignInGate } from '../../src/auth/SignInGate';
import { useMember } from '../../src/auth/session';
import { copy } from '../../src/copy';
import { api } from '../../src/lib/client';
import { passesOnly } from '../../src/passes/PassesOnly';
import { PassTile } from '../../src/site/PassTile';
import { colors } from '../../src/theme';
import { Button, EmptyState, LoadError, Page, Row, Rows } from '../../src/ui';

const words = copy.passes;

function LibraryScreen() {
  const router = useRouter();
  const member = useMember();
  const owned = useQuery({ queryKey: ['passes', 'owned'], queryFn: () => api.passes.owned(), enabled: member });
  const waiting = useQuery({ queryKey: ['purchases', 'pending'], queryFn: () => api.purchases.pending(), retry: false, enabled: member }).data ?? [];
  if (!member) return <Page title={words.mine}><SignInGate title={words.signedOut} /></Page>;
  return (
    <Page title={words.mine}>
      <View style={{ gap: 14 }}>
        {waiting.length > 0 && <Rows title={words.waiting}>{waiting.map((one) => <Row key={one.purchaseId} label={one.passTitle || words.untitled} />)}</Rows>}
        {owned.isPending ? <ActivityIndicator color={colors.fg2} />
          : owned.isError ? <LoadError retrying={owned.isFetching} onRetry={() => void owned.refetch()}>{words.failed}</LoadError>
            : owned.data.length ? owned.data.map((pass) => <PassTile key={pass.id} pass={{ ...pass, has_access: true }} />)
              : <EmptyState title={words.noneMine} action={<Button variant="solid" label={words.find} onPress={() => router.push('/passes')} />} />}
      </View>
    </Page>
  );
}

export default passesOnly(LibraryScreen);
