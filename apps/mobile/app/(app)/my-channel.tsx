import React, { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import type { AnalyticsPeriod, Channel } from '@basetube/api';
import { SignInGate } from '../../src/auth/SignInGate';
import { useMember } from '../../src/auth/session';
import { copy } from '../../src/copy';
import { BestComments, BestVideos, Overview } from '../../src/creator/parts';
import { useMyChannels, useStatistics } from '../../src/creator/statistics';
import { useRefresh } from '../../src/lib/useRefresh';
import { FloatingBar } from '../../src/site/bars';
import { channelHref, faceOf } from '../../src/site/content';
import { channelFacts } from '../../src/site/Tile';
import { Avatar, Button, EmptyState, LoadError, Page, Row, Rows, Segmented, Sheet, Skeleton, Txt } from '../../src/ui';

const words = copy.myChannel;
const PERIODS = (['7d', '30d', 'all'] as const).map((value) => ({ value, label: words.periods[value] }));

/** What only the owner of a channel sees: how it does. Changing it stays on the website. */
export default function MyChannelScreen() {
  const member = useMember();
  const mine = useMyChannels();
  const [chosen, setChosen] = useState<number | null>(null);
  const channel = mine.data?.find(({ id }) => id === chosen) ?? mine.data?.[0];
  if (channel) return <Mine channel={channel} channels={mine.data!} onChoose={setChosen} />;
  return (
    <Page title={words.title}>
      {!member ? <SignInGate title={words.signedOut} />
        : mine.isPending ? <Skeleton style={{ height: 56 }} />
          : mine.isError ? <LoadError retrying={mine.isFetching} onRetry={() => void mine.refetch()}>{words.failed}</LoadError>
            : <EmptyState title={words.none} body={words.noneBody} />}
    </Page>
  );
}

function Mine({ channel, channels, onChoose }: { channel: Channel; channels: Channel[]; onChoose: (id: number) => void }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [period, setPeriod] = useState<AnalyticsPeriod>('7d');
  const [choosing, setChoosing] = useState(false);
  const close = useCallback(() => setChoosing(false), []);
  const numbers = useStatistics(channel.id, period);
  const refresh = useRefresh(useCallback(() => Promise.all([['my-channels'], ['statistics', channel.id]].map((queryKey) => queryClient.invalidateQueries({ queryKey }))), [channel.id, queryClient]));
  return (
    <Page
      title={words.title}
      refresh={refresh}
      floating={<FloatingBar><Segmented label={words.period} value={period} options={PERIODS} onChange={setPeriod} /></FloatingBar>}
    >
      <View style={styles.parts}>
        <View>
          <View style={styles.who}>
            <Avatar src={faceOf(channel)} name={channel.name} size={56} />
            <View style={styles.names}>
              <Txt size="heading" weight="semibold" numberOfLines={1}>{channel.name}</Txt>
              <Txt tone="fg2" figures>{channelFacts(channel).join('  ')}</Txt>
            </View>
          </View>
          <View style={styles.actions}>
            <Button label={words.see} onPress={() => router.push(channelHref(channel))} />
            {channels.length > 1 && <Button variant="ghost" label={words.change} onPress={() => setChoosing(true)} />}
          </View>
        </View>
        <Overview channel={channel} numbers={numbers} />
        <BestVideos key={`${channel.id}-${period}`} videos={numbers.videos} period={period} onAllTime={() => setPeriod('all')} />
        <BestComments comments={numbers.comments} />
      </View>
      <Sheet open={choosing} title={words.change} onClose={close}>
        <Rows>{channels.map((one) => <Row key={one.id} label={one.name} value={copy.videos(one.videos_count ?? 0)} onPress={() => { onChoose(one.id); close(); }} />)}</Rows>
      </Sheet>
    </Page>
  );
}

const styles = StyleSheet.create({
  parts: { gap: 28 },
  who: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  names: { flex: 1 },
  actions: { flexDirection: 'row', gap: 8, marginTop: 16 },
});
