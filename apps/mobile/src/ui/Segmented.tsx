import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { haptics } from '../lib/haptics';
import { colors, floatShadow, radius } from '../theme';
import { Txt } from './Txt';

export interface SegmentedProps<T extends string> {
  /** What is chosen, read aloud. */
  label: string;
  value: T;
  options: ReadonlyArray<{ value: T; label: string }>;
  onChange: (value: T) => void;
}

/** What changes a page: two to four short options, floating at the bottom. */
export function Segmented<T extends string>({ label, value, options, onChange }: SegmentedProps<T>) {
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={styles.bar}>
      {options.map((option) => {
        const on = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="radio"
            accessibilityState={{ checked: on }}
            accessibilityLabel={option.label}
            onPress={() => { if (!on) { haptics.selection(); onChange(option.value); } }}
            style={({ pressed }) => [styles.option, on && styles.on, pressed && styles.pressed]}
          >
            <Txt size="sm" weight="medium" tone={on ? 'fg' : 'fg2'} numberOfLines={1}>{option.label}</Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', padding: 4, borderRadius: radius.md, backgroundColor: colors.overlay, ...floatShadow },
  option: { minHeight: 40, minWidth: 64, paddingHorizontal: 14, borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center' },
  on: { backgroundColor: colors.fillActive },
  pressed: { opacity: 0.7 },
});
