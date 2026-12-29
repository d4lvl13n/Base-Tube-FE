import React from 'react';
import { Text, type TextProps } from 'react-native';
import { colors, fonts, type } from '../theme';

const TONES = { fg: colors.fg, fg2: colors.fg2, fg3: colors.fg3, danger: colors.dangerFg, shell: colors.shell, accentInk: colors.accentInk } as const;

export interface TxtProps extends TextProps {
  size?: keyof typeof type;
  weight?: keyof typeof fonts;
  tone?: keyof typeof TONES;
  center?: boolean;
  /** Digits of one width: figures that change or line up. */
  figures?: boolean;
}

/** All the text of the app. It follows the text size of the phone, up to where the layouts hold. */
export function Txt({ size = 'ui', weight = 'regular', tone = 'fg', center, figures, style, ...rest }: TxtProps) {
  return (
    <Text
      maxFontSizeMultiplier={size === 'stage' || size === 'hero' ? 1.15 : 1.4}
      style={[type[size], { fontFamily: fonts[weight], color: TONES[tone] }, center && { textAlign: 'center' }, figures && { fontVariant: ['tabular-nums'] }, style]}
      {...rest}
    />
  );
}
