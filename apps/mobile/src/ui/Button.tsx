import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { colors, floatShadow, hairline, radius, TOUCH } from '../theme';
import { Txt } from './Txt';

export type IconName = React.ComponentProps<typeof Feather>['name'];
/** `primary` makes or buys something, `solid` does not: one of them per view. The others are `secondary` or `ghost`. */
export type ButtonVariant = 'primary' | 'solid' | 'secondary' | 'ghost' | 'danger';

const GROUND: Record<ButtonVariant, ViewStyle> = {
  primary: { backgroundColor: colors.accent },
  solid: { backgroundColor: colors.fg },
  secondary: { backgroundColor: colors.fill, borderWidth: hairline, borderColor: colors.lineStrong },
  ghost: {},
  danger: { backgroundColor: colors.dangerFill, borderWidth: hairline, borderColor: colors.dangerLine },
};
const INK = { primary: 'accentInk', solid: 'shell', secondary: 'fg', ghost: 'fg2', danger: 'danger' } as const;
const INK_COLOR = { primary: colors.accentInk, solid: colors.shell, secondary: colors.fg, ghost: colors.fg2, danger: colors.dangerFg } as const;

export interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  icon?: IconName;
  /** Takes the whole width. */
  block?: boolean;
  loading?: boolean;
  disabled?: boolean;
  /** When the words on the button do not say all of it. */
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

export function Button({ label, onPress, variant = 'secondary', icon, block, loading, disabled, accessibilityLabel, style }: ButtonProps) {
  const off = Boolean(disabled || loading);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: off, busy: Boolean(loading) }}
      disabled={off}
      onPress={onPress}
      style={({ pressed }) => [styles.button, GROUND[variant], block && styles.block, pressed && styles.pressed, disabled && !loading && styles.off, style]}
    >
      {/* The words keep their place while it works: the width does not change. */}
      <View style={[styles.words, loading && styles.hidden]}>
        {icon && <Feather name={icon} size={16} color={INK_COLOR[variant]} />}
        <Txt weight={variant === 'primary' ? 'semibold' : 'medium'} tone={INK[variant]} numberOfLines={1}>{label}</Txt>
      </View>
      {loading && <ActivityIndicator style={StyleSheet.absoluteFill} color={INK_COLOR[variant]} />}
    </Pressable>
  );
}

export interface IconButtonProps {
  icon: IconName;
  /** What it does, read aloud. */
  label: string;
  onPress: () => void;
  size?: number;
  /** On a picture: a round of its own, so that it is seen on any image. */
  floating?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function IconButton({ icon, label, onPress, size = TOUCH, floating, style }: IconButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={6}
      onPress={onPress}
      style={({ pressed }) => [styles.icon, { width: size, height: size, borderRadius: size / 2 }, floating && styles.floating, pressed && styles.pressed, style]}
    >
      <Feather name={icon} size={Math.round(size * 0.46)} color={colors.fg} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { minHeight: TOUCH, paddingHorizontal: 18, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  block: { alignSelf: 'stretch' },
  words: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  hidden: { opacity: 0 },
  pressed: { opacity: 0.75, transform: [{ scale: 0.97 }] },
  off: { opacity: 0.45 },
  icon: { alignItems: 'center', justifyContent: 'center' },
  floating: { backgroundColor: colors.overlay, ...floatShadow },
});
