import React, { useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent, type GestureResponderEvent } from 'react-native';
import { colors, hairline, radius } from '../theme';
import { Skeleton } from './feedback';
import { Txt } from './Txt';

export interface FigureProps {
  label: string;
  /** Null when it could not be read: that is said, it is never 0. */
  value: string | null;
  /** One line that gives it a scale. */
  detail?: string | null;
  loading?: boolean;
  /** Read aloud in place of the dash. */
  missing: string;
  large?: boolean;
}

/** One number of the statistics: its name, its value, what to compare it with. */
export function Figure({ label, value, detail, loading, missing, large }: FigureProps) {
  return (
    <View accessible accessibilityLabel={loading ? label : [label, value ?? missing, detail].filter(Boolean).join(', ')} style={!large && styles.figure}>
      <Txt size="sm" weight="medium" tone="fg2">{label}</Txt>
      {loading
        ? <Skeleton style={{ width: large ? 110 : 64, height: large ? 36 : 28, marginTop: 2 }} />
        : <Txt size={large ? 'hero' : 'heading'} weight="semibold" tone={value === null ? 'fg3' : 'fg'} figures style={styles.value}>{value ?? '–'}</Txt>}
      {!loading && detail ? <Txt size="sm" tone="fg3" figures>{detail}</Txt> : null}
    </View>
  );
}

/** Several of them, two by two. */
export const Figures = ({ children }: { children: React.ReactNode }) => <View style={styles.figures}>{children}</View>;

/** The first round number from `max` up: the top of the axis. */
export function roundTop(max: number): number {
  if (!(max > 0)) return 1;
  const size = 10 ** Math.floor(Math.log10(max));
  return Math.max(1, [1, 2, 5, 10].map((unit) => unit * size).find((unit) => unit >= max) ?? max);
}

export interface ChartPoint { key: string; label: string; value: number }

/**
 * A count for each day or month, on one axis that starts at 0. A finger that slides on it reads the
 * values; so do the volume gestures of VoiceOver.
 */
export function BarChart({ name, points, describe }: { name: string; points: readonly ChartPoint[]; describe: (value: number) => string }) {
  const [width, setWidth] = useState(0);
  const [at, setAt] = useState<number | null>(null);
  const last = points.length - 1;
  if (last < 0) return null;
  const top = roundTop(Math.max(...points.map(({ value }) => value)));
  const shown = at === null ? undefined : points[Math.min(at, last)];
  const go = (index: number) => setAt(Math.max(0, Math.min(last, index)));
  const follow = ({ nativeEvent }: GestureResponderEvent) => { if (width) go(Math.floor((nativeEvent.locationX / width) * points.length)); };
  return (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={name}
      accessibilityValue={{ text: shown ? `${shown.label}, ${describe(shown.value)}` : undefined }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={({ nativeEvent }) => go((at ?? last + 1) + (nativeEvent.actionName === 'increment' ? 1 : -1))}
    >
      <View style={styles.reading}>
        <Txt size="sm" tone="fg2">{shown ? shown.label : name}</Txt>
        <Txt size="sm" weight="medium" figures>{shown ? describe(shown.value) : ''}</Txt>
      </View>
      <View style={styles.plot}>
        <View
          style={styles.bars}
          onLayout={({ nativeEvent }: LayoutChangeEvent) => setWidth(nativeEvent.layout.width)}
          onStartShouldSetResponder={() => true}
          onResponderGrant={follow}
          onResponderMove={follow}
        >
          <View pointerEvents="none" style={[styles.axis, styles.axisTop]} />
          <View pointerEvents="none" style={styles.axis} />
          {points.map((point, index) => (
            <View key={point.key} pointerEvents="none" style={[styles.slot, index === at && styles.read]}>
              <View style={[styles.bar, { height: `${(point.value / top) * 100}%` }, point.value > 0 && styles.some, at !== null && index !== at && styles.other]} />
            </View>
          ))}
        </View>
        <View style={styles.ticks}><Txt size="xs" tone="fg3" figures>{top.toLocaleString('en-US')}</Txt><Txt size="xs" tone="fg3" figures>0</Txt></View>
      </View>
      <View style={styles.ends}><Txt size="xs" tone="fg3" figures>{points[0].label}</Txt>{last > 0 && <Txt size="xs" tone="fg3" figures>{points[last].label}</Txt>}</View>
    </View>
  );
}

const TICKS = 44;
const styles = StyleSheet.create({
  figures: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 20 },
  figure: { width: '50%', paddingRight: 12 },
  value: { marginTop: 2 },
  reading: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, marginBottom: 14 },
  plot: { flexDirection: 'row', height: 140 },
  bars: { flex: 1, flexDirection: 'row', alignItems: 'flex-end' },
  axis: { position: 'absolute', left: 0, right: 0, bottom: 0, height: hairline, backgroundColor: colors.lineStrong },
  axisTop: { bottom: undefined, top: 0, backgroundColor: colors.line },
  slot: { flex: 1, height: '100%', justifyContent: 'flex-end', paddingHorizontal: 1.5 },
  read: { backgroundColor: colors.fillActive },
  bar: { alignSelf: 'center', width: '100%', maxWidth: 28, backgroundColor: colors.fg, borderTopLeftRadius: radius.sm / 4, borderTopRightRadius: radius.sm / 4 },
  some: { minHeight: 2 },
  other: { opacity: 0.4 },
  ticks: { width: TICKS, justifyContent: 'space-between', alignItems: 'flex-end', marginVertical: -8 },
  ends: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8, marginRight: TICKS },
});
