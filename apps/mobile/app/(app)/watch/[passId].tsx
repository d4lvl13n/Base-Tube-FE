import React, { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ResizeMode, Video } from 'expo-av';
import * as WebBrowser from 'expo-web-browser';
import { useMutation, useQuery } from '@tanstack/react-query';
import type { PassVideo } from '@basetube/api';
import { copy } from '../../../src/copy';
import { api } from '../../../src/lib/client';
import { codeOf } from '../../../src/lib/errors';
import { passesOnly } from '../../../src/passes/PassesOnly';
import { PassVideoRow } from '../../../src/passes/PassVideoRow';
import { passHref } from '../../../src/site/PassTile';
import { useSound } from '../../../src/site/playback';
import { colors, GUTTER } from '../../../src/theme';
import { Button, EmptyState, LoadError, FloatingBack, Page, Skeleton, Txt } from '../../../src/ui';

const words = copy.passes;

function WatchPassScreen() {
  const { passId } = useLocalSearchParams<{ passId: string }>();
  const router = useRouter();
  const { top, bottom } = useSafeAreaInsets();
  const [playing, setPlaying] = useState<{ id: string; url: string } | null>(null);
  const { data: pass, isPending, isFetching, refetch } = useQuery({ queryKey: ['pass', passId], queryFn: () => api.passes.getById(passId), enabled: Boolean(passId) });
  useSound();
  const play = useMutation({
    mutationFn: async (video: PassVideo) => {
      const { platform, playback_url: file, embed_url: page } = await api.passes.getVideoPlaybackUrl(video.id, video.storage_tier ?? 'external');
      if (platform === 'hosted' && file) setPlaying({ id: video.id, url: file });
      else await WebBrowser.openBrowserAsync(page || file);
    },
  });
  if (!pass) return <Page title={words.title}>{isPending ? <Skeleton style={{ height: 200 }} /> : <LoadError retrying={isFetching} onRetry={() => void refetch()}>{words.one}</LoadError>}</Page>;
  if (!pass.has_access) return <Page title={pass.title || words.untitled}><EmptyState title={words.locked} action={<Button variant="solid" label={words.see} onPress={() => router.replace(passHref(pass))} />} /></Page>;
  return (
    <View style={[styles.page, { paddingTop: top }]}>
      <View style={styles.player}>
        {playing ? <Video key={playing.id} source={{ uri: playing.url }} style={styles.fill} videoStyle={styles.fill} useNativeControls shouldPlay resizeMode={ResizeMode.CONTAIN} /> : <Txt tone="fg2">{words.choose}</Txt>}
      </View>
      <ScrollView contentContainerStyle={{ padding: GUTTER, paddingBottom: bottom + 90 }}>
        <Txt size="display" weight="semibold" accessibilityRole="header" style={styles.title}>{pass.title || words.untitled}</Txt>
        {play.isError && <LoadError style={styles.title}>{codeOf(play.error) === 'PLAY_TOKEN_RATE_LIMIT_EXCEEDED' ? words.tooMany : words.playFailed}</LoadError>}
        {(pass.videos ?? []).map((video) => <PassVideoRow key={video.id} video={{ ...video, has_access: true }} on={video.id === playing?.id} loading={play.isPending && play.variables?.id === video.id} onPress={() => play.mutate(video)} />)}
      </ScrollView>
      <FloatingBack low />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.surface },
  player: { width: '100%', aspectRatio: 16 / 9, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.black },
  fill: { width: '100%', height: '100%' },
  title: { marginBottom: 14 },
});

export default passesOnly(WatchPassScreen);
