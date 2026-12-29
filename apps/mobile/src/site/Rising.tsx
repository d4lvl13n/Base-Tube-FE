import React, { useCallback, useImperativeHandle, useRef, useState } from 'react';
import { Animated, FlatList, RefreshControl, StyleSheet, useWindowDimensions, View, type LayoutChangeEvent, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import { colors, GUTTER, radius } from '../theme';

/** From this much of the stage hidden, it is no longer what the person looks at. */
const COVERED_FROM = 0.55;

export interface RisingHandle { toTop: () => void }

export interface RisingProps<T> {
  /** What stays in place while the rest rises over it. */
  stage: React.ReactNode;
  stageHeight: number;
  /** How far the page went down, for what follows it. */
  scroll?: Animated.Value;
  /** Each move, for a decision that is not a movement. */
  onMove?: (y: number) => void;
  onCovered?: (covered: boolean) => void;
  /** At the top of the sheet. */
  header?: React.ReactNode;
  /** The lines of a wall, from edge to edge of the sheet. */
  data?: readonly T[];
  keyOf?: (line: T) => string;
  renderLine?: (line: T, index: number) => React.ReactElement;
  footer?: React.ReactNode;
  onEnd?: () => void;
  refreshing?: boolean;
  onRefresh?: () => void;
  /** Free under the last line: the menu floats there. */
  bottom?: number;
}

const List = Animated.FlatList as unknown as typeof FlatList;

/** A page that opens on a picture. The others rise over it as the page goes down. */
function RisingInner<T>({ stage, stageHeight, scroll, onMove, onCovered, header, data = [], keyOf, renderLine, footer, onEnd, refreshing = false, onRefresh, bottom = 40 }: RisingProps<T>, ref: React.ForwardedRef<RisingHandle>) {
  const { height } = useWindowDimensions();
  const own = useRef(new Animated.Value(0)).current;
  const y = scroll ?? own;
  const list = useRef<FlatList<T>>(null);
  const covered = useRef(false);
  const [filled, setFilled] = useState(0);
  useImperativeHandle(ref, () => ({ toTop: () => list.current?.scrollToOffset({ offset: 0, animated: true }) }), []);

  // The latest functions, without a new listener: the native side keeps the one it was given.
  const latest = useRef({ onMove, onCovered, stageHeight });
  latest.current = { onMove, onCovered, stageHeight };
  const onScroll = useRef(Animated.event([{ nativeEvent: { contentOffset: { y } } }], {
    useNativeDriver: true,
    listener: ({ nativeEvent }: NativeSyntheticEvent<NativeScrollEvent>) => {
      const now = nativeEvent.contentOffset.y;
      latest.current.onMove?.(now);
      const next = now > latest.current.stageHeight * COVERED_FROM;
      if (next !== covered.current) { covered.current = next; latest.current.onCovered?.(next); }
    },
  })).current;

  const range = { inputRange: [0, stageHeight], extrapolate: 'clamp' as const };
  // The sheet is always long enough to hide the stage behind it.
  const onHeader = useCallback(({ nativeEvent }: LayoutChangeEvent) => setFilled(nativeEvent.layout.height), []);
  const missing = Math.max(0, height - filled);

  return (
    <List
      ref={list}
      data={data as T[]}
      keyExtractor={(line: T, index: number) => keyOf?.(line) ?? String(index)}
      renderItem={({ item, index }: { item: T; index: number }) => <View style={styles.line}>{renderLine?.(item, index)}</View>}
      onScroll={onScroll}
      scrollEventThrottle={16}
      showsVerticalScrollIndicator={false}
      removeClippedSubviews={false}
      keyboardShouldPersistTaps="handled"
      onEndReached={onEnd}
      onEndReachedThreshold={0.8}
      style={styles.list}
      refreshControl={onRefresh && <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.fg2} progressViewOffset={60} />}
      ListHeaderComponent={(
        <View>
          <Animated.View style={{ height: stageHeight + radius.sheet, backgroundColor: colors.well, transform: [{ translateY: y.interpolate({ ...range, outputRange: [0, stageHeight] }) }] }}>
            {stage}
            <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.dim, { opacity: y.interpolate({ ...range, outputRange: [0, 0.75] }) }]} />
          </Animated.View>
          <View onLayout={onHeader} style={styles.sheet}>{header}</View>
        </View>
      )}
      ListFooterComponent={<View style={[styles.footer, { paddingBottom: bottom, minHeight: data.length > 4 ? undefined : missing }]}>{footer}</View>}
    />
  );
}

export const Rising = React.forwardRef(RisingInner) as <T>(props: RisingProps<T> & { ref?: React.Ref<RisingHandle> }) => React.ReactElement;

const styles = StyleSheet.create({
  list: { flex: 1, backgroundColor: colors.surface },
  dim: { backgroundColor: colors.black },
  sheet: { marginTop: -radius.sheet, paddingTop: 26, borderTopLeftRadius: radius.sheet, borderTopRightRadius: radius.sheet, backgroundColor: colors.surface },
  line: { backgroundColor: colors.surface },
  footer: { backgroundColor: colors.surface, paddingHorizontal: GUTTER },
});
