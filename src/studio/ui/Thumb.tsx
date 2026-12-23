import React, { useState } from 'react';
import { ImageOff } from 'lucide-react';
import { cn } from '../../lib/utils';
import { Spinner } from './Spinner';
import { thumbnailMediaUrl } from '../../utils/thumbnailMediaUrl';

export type ThumbShape = 'landscape' | 'portrait';

export interface ThumbProps {
  src?: string | null;
  alt: string;
  shape?: ThumbShape;
  /** `contain` shows the whole image (a stage); `cover` fills its frame (a card). */
  fit?: 'cover' | 'contain';
  /** The image was just made: it comes into focus instead of fading in. */
  fresh?: boolean;
  eager?: boolean;
  className?: string;
  children?: React.ReactNode;
  onError?: () => void;
}

/** A renewed signature after the `?` is still the same picture: it must not blink. */
const sameImage = (a: string, b: string) => a.split('?')[0] === b.split('?')[0];

/** A thumbnail in its frame: the place is held while it loads, and a failure is said. */
export function Thumb({ src, alt, shape = 'landscape', fit = 'cover', fresh = false, eager = false, className, children, onError }: ThumbProps) {
  // What is known belongs to an address: an image already in the browser's cache can load before any effect runs.
  const [known, setKnown] = useState<{ src: string; ok: boolean } | null>(null);
  const state = !known || !src ? 'loading' : known.ok ? (sameImage(known.src, src) ? 'ready' : 'loading') : known.src === src ? 'failed' : 'loading';
  return (
    <span className={cn('relative block overflow-hidden rounded-lg bg-st-well', shape === 'portrait' ? 'aspect-[9/16]' : 'aspect-video', className)}>
      {src && state !== 'failed' && (
        <img
          src={thumbnailMediaUrl(src)}
          alt={alt}
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          draggable={false}
          onLoad={() => setKnown({ src, ok: true })}
          onError={() => { setKnown({ src, ok: false }); onError?.(); }}
          className={cn(
            'absolute inset-0 size-full',
            fit === 'contain' ? 'object-contain' : 'object-cover',
            fresh ? 'st-develop' : 'transition-opacity duration-300',
            !fresh && state === 'loading' && 'opacity-0',
          )}
        />
      )}
      {src && state === 'loading' && !fresh && <span aria-hidden="true" className="st-skeleton absolute inset-0" />}
      {(state === 'failed' || !src) && (
        <span {...(alt ? { role: 'img', 'aria-label': alt } : { 'aria-hidden': true })} className="absolute inset-0 grid place-items-center text-st-fg-3">
          <ImageOff aria-hidden="true" className="size-5" />
        </span>
      )}
      <span aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-[inherit] shadow-[inset_0_0_0_1px_rgb(255_255_255/0.08)]" />
      {children}
    </span>
  );
}

/** The place of an image being made, at the size the image will have. */
export function MakingTile({ label, shape = 'landscape', className, children }: { label: string; shape?: ThumbShape; className?: string; children?: React.ReactNode }) {
  return (
    <div className={cn('st-skeleton relative grid place-items-center overflow-hidden rounded-lg', shape === 'portrait' ? 'aspect-[9/16]' : 'aspect-video', className)}>
      <span className="flex flex-wrap items-center justify-center gap-2 p-3 text-center text-ui-sm text-st-fg-2">
        <Spinner className="size-4" />
        {label}
        {children}
      </span>
    </div>
  );
}
