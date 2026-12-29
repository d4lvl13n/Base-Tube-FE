import { StyleSheet } from 'react-native';

/**
 * The colours, sizes and depths of the Base.Tube design system, as the phone writes them. The rules
 * are in DESIGN.md at the root of the frontend; the values are those of src/studio/tokens.css.
 * This is the only place of the app where a colour is written.
 */
export const colors = {
  /** Surfaces, from the back of the room to the front. */
  shell: '#0A0A0A',
  surface: '#111111',
  raised: '#181818',
  overlay: '#1E1E1E',
  /** Behind the first letter of a name. Not see-through: it stands on pictures. */
  letter: '#2A2A2A',
  /** The hole a picture sits in. */
  well: '#0C0C0C',

  fg: '#EDEDED',
  fg2: '#A8A8A8',
  fg3: '#8E8E8E',

  line: 'rgba(255,255,255,0.08)',
  lineStrong: 'rgba(255,255,255,0.15)',
  focus: 'rgba(255,255,255,0.75)',
  fill: 'rgba(255,255,255,0.05)',
  fillPressed: 'rgba(255,255,255,0.08)',
  fillActive: 'rgba(255,255,255,0.11)',

  /** The one action that makes or buys something, and the wheel of the video page. */
  accent: '#FA7517',
  accentInk: '#170C04',

  danger: '#EF5B5B',
  dangerFg: '#FF8F8F',
  dangerFill: 'rgba(239,91,91,0.10)',
  dangerLine: 'rgba(239,91,91,0.30)',

  black: '#000000',
  scrim: 'rgba(0,0,0,0.6)',
  dim: 'rgba(0,0,0,0.5)',
} as const;

/** Behind words that stand on a picture, from the top to the bottom. */
export const shades = {
  stage: ['rgba(0,0,0,0)', 'rgba(0,0,0,0.42)', 'rgba(0,0,0,0.82)'],
  tile: ['rgba(0,0,0,0)', 'rgba(0,0,0,0.72)', 'rgba(0,0,0,0.92)'],
  /** The end of a picture whose words go on under it. */
  end: ['rgba(12,12,12,0)', 'rgba(12,12,12,0.5)', '#0C0C0C'],
  /** Under the clock and the battery. */
  status: ['rgba(0,0,0,0.6)', 'rgba(0,0,0,0)'],
} as const;

export const fonts = { regular: 'Geist_400Regular', medium: 'Geist_500Medium', semibold: 'Geist_600SemiBold' } as const;

export const type = {
  xs: { fontSize: 12, lineHeight: 16 },
  sm: { fontSize: 13, lineHeight: 18 },
  ui: { fontSize: 14, lineHeight: 20 },
  title: { fontSize: 16, lineHeight: 24, letterSpacing: -0.16 },
  heading: { fontSize: 20, lineHeight: 28, letterSpacing: -0.34 },
  display: { fontSize: 26, lineHeight: 32, letterSpacing: -0.55 },
  hero: { fontSize: 32, lineHeight: 36, letterSpacing: -0.8 },
  stage: { fontSize: 36, lineHeight: 40, letterSpacing: -0.9 },
} as const;

export const radius = { sm: 8, md: 12, lg: 16, sheet: 24, round: 999 } as const;

/** The margin of a page. */
export const GUTTER = 16;
/** The least height of what a finger presses. */
export const TOUCH = 44;

export const floatShadow = {
  shadowColor: colors.black,
  shadowOpacity: 0.5,
  shadowRadius: 20,
  shadowOffset: { width: 0, height: 10 },
  elevation: 12,
} as const;

export const hairline = StyleSheet.hairlineWidth;
