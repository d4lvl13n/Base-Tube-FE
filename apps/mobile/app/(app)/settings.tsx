import React from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth, useUser } from '@clerk/clerk-expo';
import { copy } from '../../src/copy';
import { AboutRows } from '../../src/site/AboutRows';
import { Page, Row, Rows, toast } from '../../src/ui';

const words = copy.settings;

export default function SettingsScreen() {
  const { user } = useUser();
  const { signOut } = useAuth();
  const router = useRouter();
  const leave = () => signOut().then(() => router.dismissTo('/profile'), () => toast(copy.common.failed));
  return (
    <Page title={words.title}>
      <View style={{ gap: 28 }}>
        {user && (
          <Rows title={words.account}>
            <Row label={words.email} value={user.primaryEmailAddress?.emailAddress} />
            <Row label={words.username} value={user.username} onPress={() => router.push('/(auth)/username')} />
          </Rows>
        )}
        <AboutRows />
        {user && (
          <Rows>
            <Row label={words.signOut} onPress={() => void leave()} />
            <Row danger label={words.remove} onPress={() => router.push('/delete-account')} />
          </Rows>
        )}
      </View>
    </Page>
  );
}
