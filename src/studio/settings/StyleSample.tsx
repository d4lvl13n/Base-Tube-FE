import React from 'react';
import { studioLettering, type StudioLettering, type StudioStyle } from '../../types/thumbnailStudio';
import { channelStyles as text } from '../copy/settings';
import { cn } from '../ui';

/** The closest letters every computer and phone already has: a sample, not the lettering the Studio paints. */
const LETTERS: Record<StudioLettering, React.CSSProperties> = {
  heavy_block: { fontFamily: 'Impact, "Arial Black", "Roboto Black", sans-serif', fontWeight: 900 },
  condensed_tall: { fontFamily: '"Avenir Next Condensed", "Arial Narrow", "Roboto Condensed", sans-serif-condensed, sans-serif', fontWeight: 800, transform: 'scaleX(0.8)' },
  rounded_bold: { fontFamily: 'ui-rounded, "SF Pro Rounded", "Arial Rounded MT Bold", Nunito, sans-serif', fontWeight: 800 },
  comic: { fontFamily: '"Chalkboard SE", "Comic Sans MS", "Comic Neue", casual, cursive', fontWeight: 700 },
  handwritten: { fontFamily: '"Bradley Hand", "Segoe Print", "Dancing Script", cursive', fontWeight: 700 },
  elegant_serif: { fontFamily: 'Didot, "Playfair Display", Georgia, "Noto Serif", serif', fontWeight: 700 },
  clean_minimal: { fontFamily: '"Helvetica Neue", Arial, Roboto, sans-serif', fontWeight: 500 },
  tech_mono: { fontFamily: 'ui-monospace, Menlo, Consolas, "Droid Sans Mono", monospace', fontWeight: 700 },
};
const PLACES: Record<StudioStyle['textPosition'], string> = {
  left: 'items-center justify-start',
  right: 'items-center justify-end',
  top: 'items-start justify-center',
  bottom: 'items-end justify-center',
  center: 'items-center justify-center',
};

/** The colors, letters and text position of a channel style, drawn as a tiny thumbnail. */
export function StyleSample({ style, className }: { style: StudioStyle; className?: string }) {
  return (
    <span aria-hidden="true" className={cn('relative block overflow-hidden [container-type:inline-size]', className)} style={{ backgroundColor: style.accentColor }}>
      <span className={cn('absolute inset-0 flex p-[6cqw]', PLACES[style.textPosition])}>
        <span
          className="select-none text-[max(26cqw,1.25rem)] leading-none"
          style={{ ...LETTERS[studioLettering(style)], color: style.primaryColor, ...(style.stroke ? { WebkitTextStroke: `0.13em ${style.secondaryColor}`, paintOrder: 'stroke fill' } : {}) }}
        >
          {text.sample}
        </span>
      </span>
    </span>
  );
}

/** The three colors, touching. */
export function Palette({ style, className }: { style: StudioStyle; className?: string }) {
  return (
    <span aria-hidden="true" className={cn('relative flex overflow-hidden after:absolute after:inset-0 after:rounded-[inherit] after:shadow-[inset_0_0_0_1px_var(--st-line-strong)]', className)}>
      {[style.primaryColor, style.secondaryColor, style.accentColor].map((color, index) => <span key={index} className="flex-1" style={{ backgroundColor: color }} />)}
    </span>
  );
}
