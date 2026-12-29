import React, { useState } from 'react';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';
import { colors, fonts, hairline, radius } from '../theme';
import { Txt } from './Txt';

export interface FieldProps extends TextInputProps {
  label: string;
  error?: string | null;
}

/** One label and its control. The only line under it is its error. */
export const Field = React.forwardRef<TextInput, FieldProps>(function Field({ label, error, style, multiline, onFocus, onBlur, ...rest }, ref) {
  const [focused, setFocused] = useState(false);
  return (
    <View>
      <Txt size="sm" weight="medium" style={styles.label}>{label}</Txt>
      <TextInput
        ref={ref}
        accessibilityLabel={label}
        multiline={multiline}
        placeholderTextColor={colors.fg3}
        selectionColor={colors.accent}
        keyboardAppearance="dark"
        maxFontSizeMultiplier={1.4}
        onFocus={(event) => { setFocused(true); onFocus?.(event); }}
        onBlur={(event) => { setFocused(false); onBlur?.(event); }}
        style={[styles.input, multiline && styles.area, focused && styles.focused, Boolean(error) && styles.wrong, style]}
        {...rest}
      />
      {error ? <Txt size="xs" tone="danger" accessibilityRole="alert" style={styles.error}>{error}</Txt> : null}
    </View>
  );
});

const styles = StyleSheet.create({
  label: { marginBottom: 6 },
  input: {
    minHeight: 46, paddingHorizontal: 12, borderRadius: radius.sm, borderWidth: hairline * 2, borderColor: colors.lineStrong, backgroundColor: colors.fill,
    color: colors.fg, fontFamily: fonts.regular, fontSize: 16,
  },
  area: { minHeight: 96, paddingTop: 12, paddingBottom: 12, textAlignVertical: 'top' },
  focused: { borderColor: colors.focus },
  wrong: { borderColor: colors.danger },
  error: { marginTop: 6 },
});
