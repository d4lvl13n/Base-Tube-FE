const plugin = require('tailwindcss/plugin');

/** Studio colours come from src/studio/tokens.css; never write a value here. */
const token = (name) => `rgb(var(--st-${name}) / <alpha-value>)`;

module.exports = {
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'base-orange': '#fa7517',
        st: {
          shell: token('shell'),
          surface: token('surface'),
          raised: token('raised'),
          overlay: token('overlay'),
          well: token('well'),
          fg: token('fg'),
          'fg-2': token('fg-2'),
          'fg-3': token('fg-3'),
          line: 'var(--st-line)',
          'line-strong': 'var(--st-line-strong)',
          fill: 'var(--st-fill)',
          'fill-hover': 'var(--st-fill-hover)',
          'fill-active': 'var(--st-fill-active)',
          accent: token('accent'),
          'accent-hover': token('accent-hover'),
          'accent-ink': token('accent-ink'),
          'accent-fg': token('accent-fg'),
          danger: token('danger'),
          'danger-fg': token('danger-fg'),
          warning: token('warning'),
          'warning-fg': token('warning-fg'),
          success: token('success'),
          'success-fg': token('success-fg'),
          focus: token('focus'),
        },
      },
      fontFamily: {
        studio: 'var(--st-font)',
      },
      // The Studio's type scale. `ui` is the default size of an app label.
      fontSize: {
        'ui-xs': ['0.75rem', { lineHeight: '1rem' }],
        'ui-sm': ['0.8125rem', { lineHeight: '1.125rem' }],
        ui: ['0.875rem', { lineHeight: '1.25rem' }],
        title: ['1rem', { lineHeight: '1.5rem', letterSpacing: '-0.01em' }],
        heading: ['1.25rem', { lineHeight: '1.75rem', letterSpacing: '-0.017em' }],
        display: ['1.625rem', { lineHeight: '2rem', letterSpacing: '-0.022em' }],
        hero: ['2.25rem', { lineHeight: '2.625rem', letterSpacing: '-0.03em' }],
        // One title alone over a picture as large as the window.
        stage: ['clamp(2.25rem, 1rem + 3.2vw, 4rem)', { lineHeight: '1.04', letterSpacing: '-0.04em' }],
      },
      boxShadow: {
        'st-raised': 'var(--st-shadow-raised)',
        'st-composer': 'var(--st-shadow-composer)',
        'st-composer-focus': 'var(--st-shadow-composer-focus)',
        'st-float': 'var(--st-shadow-float)',
      },
      transitionTimingFunction: {
        'st-out': 'var(--st-ease-out)',
        'st-in-out': 'var(--st-ease-in-out)',
        'st-drawer': 'var(--st-ease-drawer)',
      },
      zIndex: {
        'st-bar': '30',
        'st-nav': '40',
        'st-overlay': '70',
        'st-popover': '80',
        'st-toast': '90',
      },
      keyframes: {
        shimmer: {
          '0%': { backgroundPosition: '200% 0' },
          '100%': { backgroundPosition: '-200% 0' },
        }
      },
      animation: {
        shimmer: 'shimmer 3s ease-in-out infinite',
      },
    },
  },
  plugins: [
    plugin(({ addVariant }) => {
      // A real pointer that can hover, and a finger.
      addVariant('hoverable', '@media (hover: hover) and (pointer: fine)');
      addVariant('coarse', '@media (pointer: coarse)');
    }),
  ],
}
