import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { colors, hairline, radius } from '../theme';
import { Txt } from './Txt';

/** Facts and ways to go further, one under the other. */
export function Rows({ title, children }: { title?: string; children: React.ReactNode }) {
  const rows = React.Children.toArray(children);
  return (
    <View>
      {title && <Txt size="sm" weight="medium" tone="fg2" accessibilityRole="header" style={styles.title}>{title}</Txt>}
      <View style={styles.panel}>
        {rows.map((row, index) => <View key={index} style={index > 0 && styles.line}>{row}</View>)}
      </View>
    </View>
  );
}

export interface RowProps {
  label: string;
  value?: string | null;
  onPress?: () => void;
  /** It leaves the app. */
  leaves?: boolean;
  danger?: boolean;
}

/** The whole line is pressed, and a mark says so before. */
export function Row({ label, value, onPress, leaves, danger }: RowProps) {
  return (
    <Pressable
      accessibilityRole={leaves ? 'link' : onPress ? 'button' : 'text'}
      accessibilityLabel={value ? `${label}, ${value}` : label}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <Txt tone={danger ? 'danger' : 'fg'} weight="medium" style={styles.label}>{label}</Txt>
      {value ? <Txt tone="fg2" numberOfLines={1} selectable={!onPress} style={styles.value}>{value}</Txt> : null}
      {onPress && !danger && <Feather name={leaves ? 'arrow-up-right' : 'chevron-right'} size={18} color={colors.fg3} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  title: { marginBottom: 8 },
  panel: { borderRadius: radius.md, backgroundColor: colors.raised, overflow: 'hidden' },
  line: { borderTopWidth: hairline, borderTopColor: colors.line },
  row: { minHeight: 50, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14 },
  pressed: { backgroundColor: colors.fillPressed },
  label: { flexGrow: 1 },
  value: { flexShrink: 1, textAlign: 'right' },
});
