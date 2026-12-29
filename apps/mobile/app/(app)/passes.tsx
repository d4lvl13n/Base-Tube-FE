import React, { useMemo } from 'react';
import { ActivityIndicator, FlatList, View } from 'react-native';
import { useInfiniteQuery } from '@tanstack/react-query';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { copy } from '../../src/copy';
import { api } from '../../src/lib/client';
import { passesOnly } from '../../src/passes/PassesOnly';
import { once } from '../../src/site/content';
import { PassTile } from '../../src/site/PassTile';
import { goOn, WallEnd } from '../../src/site/Wall';
import { colors, GUTTER } from '../../src/theme';
import { EmptyState, FloatingBack, LoadError, Txt } from '../../src/ui';

const words = copy.passes;

function PassesScreen() {
  const { top, bottom } = useSafeAreaInsets();
  const pages = useInfiniteQuery({
    queryKey: ['passes', 'discover'],
    queryFn: ({ pageParam }) => api.passes.discover({ limit: 12, offset: pageParam }),
    initialPageParam: 0,
    getNextPageParam: (last, all) => {
      const loaded = all.reduce((sum, page) => sum + (page.data?.length ?? 0), 0);
      return last.pagination && loaded < last.pagination.total ? loaded : undefined;
    },
  });
  const passes = useMemo(() => once(pages.data?.pages.flatMap(({ data }) => data ?? []) ?? []), [pages.data]);
  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      <FlatList
        data={passes}
        keyExtractor={({ id }) => id}
        renderItem={({ item }) => <PassTile pass={item} />}
        contentContainerStyle={{ gap: 14, paddingHorizontal: GUTTER, paddingTop: top + 64, paddingBottom: bottom + 32 }}
        ListHeaderComponent={<Txt size="display" weight="semibold" accessibilityRole="header">{words.title}</Txt>}
        ListEmptyComponent={pages.isPending ? <ActivityIndicator color={colors.fg2} /> : pages.isError ? <LoadError retrying={pages.isFetching} onRetry={() => void pages.refetch()}>{words.failed}</LoadError> : <EmptyState title={words.none} />}
        ListFooterComponent={<WallEnd pages={pages} failed={words.moreFailed} />}
        onEndReached={goOn(pages)}
      />
      <FloatingBack />
    </View>
  );
}

export default passesOnly(PassesScreen);
