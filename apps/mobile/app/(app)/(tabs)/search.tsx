import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { keepPreviousData, useInfiniteQuery, useQuery } from '@tanstack/react-query';
import type { SearchSort } from '@basetube/api';
import { copy } from '../../../src/copy';
import { api } from '../../../src/lib/client';
import { FloatingBar, useBarTop } from '../../../src/site/bars';
import { channelHref, coverOf, once, type SiteVideo } from '../../../src/site/content';
import { VideoLine, WallSkeleton } from '../../../src/site/Tile';
import { useWide, Wall } from '../../../src/site/Wall';
import { colors, fonts, GUTTER, radius, TOUCH, type } from '../../../src/theme';
import { Avatar, Button, EmptyState, IconButton, Segmented, Txt } from '../../../src/ui';

const words = copy.search;
type Order = Extract<SearchSort, keyof typeof words.orders>;
const ORDERS = (Object.keys(words.orders) as Order[]).map((value) => ({ value, label: words.orders[value] }));
const LIMIT = 20;
const hasPicture = (video: SiteVideo) => Boolean(coverOf(video));

function useSettled<T>(value: T, ms: number): T {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), ms);
    return () => clearTimeout(timer);
  }, [value, ms]);
  return settled;
}

/** The words are the title of the page, and the pictures answer as they are written. */
export default function SearchScreen() {
  const router = useRouter();
  const wide = useWide();
  const barTop = useBarTop();
  const { top } = useSafeAreaInsets();
  const input = useRef<TextInput>(null);
  const [text, setText] = useState('');
  const [order, setOrder] = useState<Order>('relevance');
  const query = useSettled(text.trim(), 300);

  // Without words, the newest videos.
  const pages = useInfiniteQuery({
    queryKey: ['search', query, order],
    queryFn: ({ pageParam, signal }) => api.search.query({ query, page: pageParam, limit: LIMIT, sort: query ? order : 'newest' }, { signal }),
    initialPageParam: 1,
    getNextPageParam: (last, all) => (last.hasMore ?? (last.data?.length ?? 0) === LIMIT ? all.length + 1 : undefined),
    placeholderData: keepPreviousData,
  });
  const suggested = useQuery({ queryKey: ['suggest', query], queryFn: ({ signal }) => api.search.suggest(query, { signal }), enabled: query.length > 1, retry: false, placeholderData: keepPreviousData });
  const videos = useMemo(() => once<SiteVideo>(pages.data?.pages.flatMap(({ data }) => data ?? []) ?? []), [pages.data]);
  const channels = query.length > 1 ? suggested.data?.data?.channels ?? [] : [];

  const header = (
    <View style={{ paddingTop: top + 12 }}>
      <View style={styles.title}>
        <TextInput
          ref={input}
          value={text}
          onChangeText={setText}
          accessibilityLabel={words.label}
          placeholder={words.short}
          placeholderTextColor={colors.fg3}
          selectionColor={colors.accent}
          keyboardAppearance="dark"
          returnKeyType="search"
          autoCapitalize="none"
          autoCorrect={false}
          maxFontSizeMultiplier={1.15}
          style={styles.input}
        />
        {text !== '' && <IconButton icon="x" label={copy.common.clear} onPress={() => { setText(''); input.current?.focus(); }} />}
      </View>
      {channels.length > 0 && (
        <ScrollView horizontal keyboardShouldPersistTaps="handled" showsHorizontalScrollIndicator={false} accessibilityLabel={words.channels} contentContainerStyle={styles.channels}>
          {channels.map((channel) => (
            <Pressable key={channel.id} accessibilityRole="link" accessibilityLabel={channel.name} onPress={() => router.push(channelHref(channel))} style={({ pressed }) => [styles.channel, pressed && { opacity: 0.7 }]}>
              <Avatar name={channel.name} size={28} />
              <Txt weight="medium" numberOfLines={1} style={styles.name}>{channel.name}</Txt>
            </Pressable>
          ))}
        </ScrollView>
      )}
    </View>
  );

  return (
    <View style={{ flex: 1 }}>
      <Wall
        items={videos}
        pages={pages}
        hasPicture={hasPicture}
        renderLine={(line) => <VideoLine line={line} wide={wide} fact={query && order !== 'newest' ? 'views' : 'age'} />}
        header={header}
        skeleton={<WallSkeleton wide={wide} />}
        empty={<EmptyState title={query ? words.none(query) : copy.discover.none} action={query ? <Button label={copy.channels.title} onPress={() => router.push('/channels')} /> : undefined} />}
        failed={words.failed}
        moreFailed={words.moreFailed}
        bottom={barTop + 80}
      />
      {query !== '' && videos.length > 1 && <FloatingBar tab><Segmented label={words.order} value={order} options={ORDERS} onChange={setOrder} /></FloatingBar>}
    </View>
  );
}

const styles = StyleSheet.create({
  title: { minHeight: 64, flexDirection: 'row', alignItems: 'center', paddingLeft: GUTTER, paddingRight: 8, marginBottom: 8 },
  input: { flex: 1, height: 60, padding: 0, color: colors.fg, fontFamily: fonts.semibold, fontSize: type.stage.fontSize, letterSpacing: type.stage.letterSpacing },
  channels: { gap: 8, paddingHorizontal: GUTTER, paddingBottom: 14 },
  channel: { height: TOUCH, maxWidth: 220, flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 8, paddingRight: 14, borderRadius: radius.round, backgroundColor: colors.raised },
  name: { flexShrink: 1 },
});
