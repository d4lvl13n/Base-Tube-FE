import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useUser } from '@clerk/clerk-expo';
import { useQuery } from '@tanstack/react-query';
import { SignInGate } from '../../../src/auth/SignInGate';
import { PASSES_OPEN } from '../../../src/config';
import { copy } from '../../../src/copy';
import { api } from '../../../src/lib/client';
import { AboutRows } from '../../../src/site/AboutRows';
import { Avatar, Page, Row, Rows, Txt } from '../../../src/ui';
import { useMyChannels } from '../../../src/creator/statistics';
import { useMe } from '../../../src/watch/Comments';

const words = copy.profile;
const short = (address: string) => `${address.slice(0, 6)}…${address.slice(-4)}`;

export default function ProfileScreen() {
  const { user } = useUser();
  if (!user) return <Page tab title={words.title}><SignInGate title={words.signedOut} /><AboutRows /></Page>;
  return <Mine />;
}

function Mine() {
  const { user } = useUser();
  const router = useRouter();
  const me = useMe().data;
  const owner = Boolean(useMyChannels().data?.length);
  const wallet = useQuery({ queryKey: ['my-wallet'], queryFn: () => api.profile.myWallet(), retry: false }).data;
  const email = user?.primaryEmailAddress?.emailAddress;
  const name = me?.name || user?.username || user?.fullName || email || words.unnamed;
  return (
    <Page tab title={words.title}>
      <View style={styles.who}>
        <Avatar src={me?.profile_image_url ?? (user?.hasImage ? user.imageUrl : null)} name={name} size={72} />
        <View style={styles.names}>
          <Txt size="heading" weight="semibold" numberOfLines={1}>{name}</Txt>
          {email && email !== name && <Txt tone="fg2" numberOfLines={1}>{email}</Txt>}
        </View>
      </View>
      <View style={styles.parts}>
        <Rows>
          {owner && <Row label={words.myChannel} onPress={() => router.push('/my-channel')} />}
          <Row label={words.edit} onPress={() => router.push('/edit-profile')} />
          {PASSES_OPEN && <Row label={words.passes} onPress={() => router.push('/library')} />}
          <Row label={words.channels} onPress={() => router.push('/channels')} />
          <Row label={words.settings} onPress={() => router.push('/settings')} />
        </Rows>
        {wallet?.walletAddress && <Rows><Row label={words.wallet} value={short(wallet.walletAddress)} /></Rows>}
      </View>
    </Page>
  );
}

const styles = StyleSheet.create({
  who: { flexDirection: 'row', alignItems: 'center', gap: 16, marginBottom: 28 },
  names: { flex: 1 },
  parts: { gap: 20 },
});
