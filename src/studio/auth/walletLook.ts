import { darkTheme, type Theme } from '@rainbow-me/rainbowkit';

const ink = (token: string) => `rgb(var(--st-${token}))`;

/** The window that lists the wallets, in the Studio's look. */
export function walletLook(): Theme {
  const theme = darkTheme({ borderRadius: 'medium', overlayBlur: 'none' });
  return {
    ...theme,
    colors: {
      ...theme.colors,
      accentColor: ink('fg'),
      accentColorForeground: ink('shell'),
      actionButtonBorder: 'transparent',
      actionButtonSecondaryBackground: 'var(--st-fill)',
      closeButton: ink('fg-2'),
      closeButtonBackground: 'var(--st-fill)',
      generalBorder: 'var(--st-line)',
      generalBorderDim: 'var(--st-line)',
      menuItemBackground: 'var(--st-fill-hover)',
      modalBackground: ink('overlay'),
      modalBorder: 'var(--st-line)',
      modalText: ink('fg'),
      modalTextDim: ink('fg-3'),
      modalTextSecondary: ink('fg-2'),
    },
    fonts: { body: 'var(--st-font)' },
    shadows: { ...theme.shadows, dialog: 'var(--st-shadow-float)' },
  };
}
