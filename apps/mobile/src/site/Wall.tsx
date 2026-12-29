import React from 'react';
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRefresh } from '../lib/useRefresh';
import { colors, GUTTER } from '../theme';
import { LoadError, StatusShade } from '../ui';
import { linesOf, type Line } from './places';

export const useWide = () => useWindowDimensions().width >= 700;

/** What a wall reads of a list that comes page by page. */
export interface Pages {
  isPending: boolean;
  isError: boolean;
  isFetching: boolean;
  isFetchingNextPage: boolean;
  isFetchNextPageError: boolean;
  hasNextPage: boolean;
  fetchNextPage: () => Promise<unknown>;
  refetch: () => Promise<unknown>;
}

/** The next page is asked before the end is reached. A refusal is said there, and waits for the person. */
export const goOn = (pages: Pages) => () => { if (pages.hasNextPage && !pages.isFetchingNextPage && !pages.isFetchNextPageError) void pages.fetchNextPage(); };

/** Under the last line: more is coming, or it did not come. */
export function WallEnd({ pages, failed }: { pages: Pages; failed: string }) {
  if (pages.isFetchNextPageError) return <LoadError retrying={pages.isFetchingNextPage} onRetry={() => void pages.fetchNextPage()} style={styles.end}>{failed}</LoadError>;
  return pages.isFetchingNextPage ? <ActivityIndicator color={colors.fg2} style={styles.end} /> : null;
}

export interface WallProps<T> {
  items: readonly T[];
  pages: Pages;
  hasPicture: (item: T) => boolean;
  renderLine: (line: Line<T>, index: number) => React.ReactElement;
  /** One picture on each line. */
  single?: boolean;
  /** Before the first line. Without it, the pictures begin at the top of the screen. */
  header?: React.ReactElement | null;
  skeleton: React.ReactElement;
  empty: React.ReactElement;
  failed: string;
  moreFailed: string;
  /** Free under the last line: what floats there. */
  bottom: number;
}

/** Pictures side by side from edge to edge, down to the last one. */
export function Wall<T extends { id: number | string }>({ items, pages, hasPicture, renderLine, single, header, skeleton, empty, failed, moreFailed, bottom }: WallProps<T>) {
  const { top } = useSafeAreaInsets();
  const wide = useWide();
  const { refreshing, onRefresh } = useRefresh(pages.refetch);
  const lines = React.useMemo<Line<T>[]>(() => (single ? items.map((item) => ({ key: String(item.id), items: [item] })) : linesOf(items, hasPicture, wide)), [items, hasPicture, single, wide]);
  const none = pages.isPending ? skeleton : pages.isError
    ? <LoadError retrying={pages.isFetching} onRetry={() => void pages.refetch()} style={[styles.error, !header && { marginTop: top + 16 }]}>{failed}</LoadError>
    : <View style={!header && { paddingTop: top + 80 }}>{empty}</View>;
  return (
    <View style={styles.page}>
      <FlatList
        data={lines}
        keyExtractor={(line) => line.key}
        renderItem={({ item, index }) => renderLine(item, index)}
        ListHeaderComponent={header}
        ListEmptyComponent={none}
        ListFooterComponent={lines.length ? <WallEnd pages={pages} failed={moreFailed} /> : null}
        contentContainerStyle={{ paddingBottom: bottom }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        onEndReached={goOn(pages)}
        onEndReachedThreshold={1}
        initialNumToRender={5}
        windowSize={9}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.fg2} progressViewOffset={top} />}
      />
      {!header && <StatusShade height={top} />}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.surface },
  end: { margin: GUTTER, marginVertical: 24 },
  error: { margin: GUTTER },
});
