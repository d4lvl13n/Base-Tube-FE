import React, { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useQuery } from '@tanstack/react-query';
import { PASSES_OPEN } from '../../../src/config';
import { copy } from '../../../src/copy';
import { api } from '../../../src/lib/client';
import { useRefresh } from '../../../src/lib/useRefresh';
import { useBarTop } from '../../../src/site/bars';
import { coverOf, once, type SiteVideo } from '../../../src/site/content';
import { HomeStage, HomeStageSkeleton, usePictureHeight } from '../../../src/site/HomeStage';
import { PassTile } from '../../../src/site/PassTile';
import { GROUP, linesOf } from '../../../src/site/places';
import { Face, PartTitle, Rail, RailSkeleton, VideoCard } from '../../../src/site/Rail';
import { Rising } from '../../../src/site/Rising';
import { VideoLine, WallSkeleton } from '../../../src/site/Tile';
import { useWide } from '../../../src/site/Wall';
import { Button, EmptyState, LoadError } from '../../../src/ui';

const words = copy.home;
const FEATURED = 3;
const hasPicture = (video: SiteVideo) => Boolean(coverOf(video));

export default function HomeScreen() {
  const router = useRouter();
  const wide = useWide();
  const barTop = useBarTop();
  const { top } = useSafeAreaInsets();
  const pictureHeight = usePictureHeight();
  const [stageHeight, setStageHeight] = useState(pictureHeight + 150);
  const [covered, setCovered] = useState(false);

  const featured = useQuery({ queryKey: ['featured'], queryFn: () => api.videos.getFeatured(FEATURED) });
  const trending = useQuery({ queryKey: ['trending'], queryFn: () => api.videos.getTrending({ limit: GROUP + FEATURED, timeFrame: 'week' }) });
  const recommended = useQuery({ queryKey: ['recommended'], queryFn: () => api.videos.getRecommended(1, 12) });
  const channels = useQuery({ queryKey: ['channels', 'popular'], queryFn: () => api.channels.popular(1, 12) });
  const passes = useQuery({ queryKey: ['passes', 'rail'], queryFn: () => api.passes.discover({ limit: 8 }), retry: false, enabled: PASSES_OPEN });
  const read = useCallback(
    () => Promise.all([featured, trending, recommended, channels].map(({ refetch }) => refetch())),
    // The functions of a query stay the same from one drawing to the next.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [featured.refetch, trending.refetch, recommended.refetch, channels.refetch],
  );
  const { refreshing, onRefresh } = useRefresh(read);

  const stage = featured.data ?? [];
  const shown = stage.map(({ id }) => id);
  const watched = once<SiteVideo>(trending.data?.data.videos ?? [], shown).slice(0, GROUP);
  const next = once<SiteVideo>(recommended.data?.data ?? [], [...shown, ...watched.map(({ id }) => id)]);
  const people = channels.data?.data ?? [];
  const nothing = trending.isSuccess && recommended.isSuccess && !stage.length && !watched.length && !next.length;

  return (
    <Rising
      stageHeight={stageHeight}
      onCovered={setCovered}
      refreshing={refreshing}
      onRefresh={onRefresh}
      bottom={barTop + 24}
      stage={
        featured.isPending ? <HomeStageSkeleton />
          : stage.length ? <HomeStage videos={stage} covered={covered} onHeight={setStageHeight} />
            : featured.isError ? <LoadError retrying={featured.isFetching} onRetry={() => void featured.refetch()} style={{ margin: 16, marginTop: top + 16 }}>{words.featuredFailed}</LoadError>
              : null
      }
      header={(
        <View style={styles.parts}>
          {trending.isPending ? <View><PartTitle>{words.trending}</PartTitle><WallSkeleton wide={wide} lines={3} /></View> : trending.isError ? (
            <LoadError retrying={trending.isFetching} onRetry={() => void trending.refetch()} style={styles.error}>{copy.discover.failed}</LoadError>
          ) : watched.length > 0 && (
            <View>
              <PartTitle onAll={() => router.navigate('/discover')}>{words.trending}</PartTitle>
              {linesOf(watched, hasPicture, wide).map((line) => <VideoLine key={line.key} line={line} wide={wide} fact="views" />)}
            </View>
          )}
          {channels.isPending ? <RailSkeleton round title={words.channels} /> : people.length > 0 && (
            <Rail title={words.channels} onAll={() => router.push('/channels')}>{people.map((channel) => <Face key={channel.id} channel={channel} />)}</Rail>
          )}
          {PASSES_OPEN && Boolean(passes.data?.data?.length) && (
            <Rail title={words.passes} onAll={() => router.push('/passes')}>{passes.data!.data.map((pass) => <PassTile key={pass.id} pass={pass} inRail />)}</Rail>
          )}
          {recommended.isPending ? <RailSkeleton title={words.recommended} /> : next.length > 0 && (
            <Rail title={words.recommended}>{next.map((video) => <VideoCard key={video.id} video={video} />)}</Rail>
          )}
          {nothing && <EmptyState title={words.none} action={<Button label={copy.channels.title} onPress={() => router.push('/channels')} />} />}
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({ parts: { gap: 36 }, error: { marginHorizontal: 16 } });
