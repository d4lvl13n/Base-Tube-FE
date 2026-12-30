import React, { useState } from 'react';
import { ImageOff } from 'lucide-react';
import { cn } from '../../lib/utils';
import { common } from '../copy/common';
import { formatDuration } from '../video';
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
  /** Stands for an image that is missing or could not load, in place of the icon. */
  fallback?: React.ReactNode;
  onError?: () => void;
}

/** A renewed signature after the `?` is still the same picture: it must not blink. */
const sameImage = (a: string, b: string) => a.split('?')[0] === b.split('?')[0];

/** YouTube has no large picture of some videos. It then sends a small grey one, which must not pass for the thumbnail. */
const YOUTUBE_LARGE = /^(https:\/\/(?:img\.youtube|i\.ytimg)\.com\/vi\/[^/]+\/)maxresdefault\.jpg/;
const YOUTUBE_GREY_WIDTH = 120;

/** A thumbnail in its frame: the place is held while it loads, and a failure is said. */
export function Thumb({ src, alt, shape = 'landscape', fit = 'cover', fresh = false, eager = false, className, children, fallback, onError }: ThumbProps) {
  // What is known belongs to an address: an image already in the browser's cache can load before any effect runs.
  const [known, setKnown] = useState<{ src: string; ok: boolean } | null>(null);
  const state = !known || !src ? 'loading' : known.ok ? (sameImage(known.src, src) ? 'ready' : 'loading') : known.src === src ? 'failed' : 'loading';
  // The large one is missing: the next size, which every video has.
  const [without, setWithout] = useState<string | null>(null);
  const next = src?.match(YOUTUBE_LARGE)?.[1];
  const shown = src && next && without === src ? `${next}hqdefault.jpg` : src;
  const fail = () => {
    if (!src) return;
    if (next && without !== src) { setWithout(src); return; }
    setKnown({ src, ok: false });
    onError?.();
  };
  return (
    <span className={cn('relative block overflow-hidden rounded-lg bg-st-well', shape === 'portrait' ? 'aspect-[9/16]' : 'aspect-video', className)}>
      {src && state !== 'failed' && (
        <img
          src={thumbnailMediaUrl(shown ?? src)}
          alt={alt}
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          draggable={false}
          onLoad={({ currentTarget }) => { if (next && currentTarget.naturalWidth === YOUTUBE_GREY_WIDTH) fail(); else setKnown({ src, ok: true }); }}
          onError={fail}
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
          {fallback ?? <ImageOff aria-hidden="true" className="size-5" />}
        </span>
      )}
      <span aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-[inherit] shadow-[inset_0_0_0_1px_rgb(255_255_255/0.08)]" />
      {children}
    </span>
  );
}

/** How long a video is, on its thumbnail. */
export function DurationChip({ seconds }: { seconds: number }) {
  if (!(seconds > 0)) return null;
  const length = formatDuration(seconds);
  return (
    <span className="absolute bottom-1 right-1 rounded bg-black/75 px-1 text-ui-xs tabular-nums text-st-fg">
      <span className="sr-only">{common.lasts(length)}</span>
      <span aria-hidden="true">{length}</span>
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
