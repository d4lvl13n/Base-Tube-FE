import React from 'react';
import { ImageOff } from 'lucide-react';
import type { Design } from '../../types/studioComposition';
import { cn } from '../ui';
import { CANVAS_COLOR, clipPath, DEPTH_COLOR, dividerPath, frames, H, logoBox, middle, outlineWidth, picture, place, W, words, type Lettering, type Size } from './geometry';
import { FACES, measureInk, weightOf } from './ink';
import { visibleSlots } from './model';
import type { MediaOf } from './useLayerMedia';

/** A logo, a text or a badge on its way to a new place, and the center lines it stands on. */
export interface Shift { layer: 'logo' | 'text' | 'badge'; dx: number; dy: number; onX?: boolean; onY?: boolean }

export interface DrawingProps {
  design: Design;
  mediaOf: MediaOf;
  onSize?: (id: string, size: Size) => void;
  shift?: Shift | null;
  className?: string;
}

/** The design drawn in the browser, at once. The saved image is the server's; this follows its numbers. */
export function Drawing({ design, mediaOf, onSize, shift, className }: DrawingProps) {
  const places = frames(design);
  const line = design.divider ? dividerPath(design) : '';
  const { text, badge } = words(design.title, measureInk);
  const logo = mediaOf(design.logo?.assetId);
  const mark = design.logo && logo.width && logo.height ? logoBox(design.logo, logo as Size) : null;
  const moved = (layer: Shift['layer']) => (shift?.layer === layer ? shift : { dx: 0, dy: 0 });
  const slide = (layer: Shift['layer']) => `translate(${moved(layer).dx} ${moved(layer).dy})`;
  const sized = (id: string) => (event: React.SyntheticEvent<HTMLImageElement>) => {
    const { naturalWidth: width, naturalHeight: height } = event.currentTarget;
    if (width && height) onSize?.(id, { width, height });
  };
  return (
    <div aria-hidden="true" className={cn('absolute inset-0 overflow-hidden', className)} style={{ backgroundColor: CANVAS_COLOR }}>
      {visibleSlots(design).map((slot, index) => {
        const photo = design[slot];
        const media = mediaOf(photo?.assetId);
        const at = photo && media.width && media.height ? picture(photo, places[index].box, media as Size) : null;
        return (
          <div key={slot} className={cn('absolute inset-0', !media.url && 'bg-st-raised')} style={{ clipPath: clipPath(places[index].shape) }}>
            {media.failed && (
              <span className="absolute -translate-x-1/2 -translate-y-1/2 text-st-fg-3" style={middle(places[index].shape)}><ImageOff className="size-6" /></span>
            )}
            {photo && media.url && (
              <img
                src={media.url}
                alt=""
                draggable={false}
                onLoad={media.width ? undefined : sized(photo.assetId)}
                className={cn('absolute max-w-none select-none', !at && 'opacity-0')}
                style={{ ...(at ? place(at) : undefined), filter: photo.brightness !== 1 || photo.saturation !== 1 ? `brightness(${photo.brightness}) saturate(${photo.saturation})` : undefined }}
              />
            )}
          </div>
        );
      })}
      {line && (
        <Layer>
          <path d={line} fill="none" stroke={CANVAS_COLOR} strokeWidth={design.divider + 8} />
          <path d={line} fill="none" stroke={design.accent} strokeWidth={design.divider} />
        </Layer>
      )}
      {design.logo && logo.url && (
        <img
          src={logo.url}
          alt=""
          draggable={false}
          onLoad={logo.width ? undefined : sized(design.logo.assetId)}
          className={cn('absolute max-w-none select-none', !mark && 'opacity-0')}
          style={mark ? place({ ...mark, x: mark.x + moved('logo').dx, y: mark.y + moved('logo').dy }) : undefined}
        />
      )}
      {(text || badge) && (
        <Layer>
          {text && (
            <g transform={slide('text')}>
              <Letters at={text} text={design.title.text.trim()} font={design.title.font} fill={design.title.color} outline={design.title.outline} raised={design.title.depth} />
            </g>
          )}
          {badge && (
            <g transform={slide('badge')}>
              <g transform={`rotate(-3 ${badge.plaque.x + badge.plaque.w / 2} ${badge.plaque.y + badge.plaque.h / 2})`}>
                <rect x={badge.plaque.x + 4} y={badge.plaque.y + 4} width={badge.plaque.w - 8} height={badge.plaque.h - 8} rx={12} fill={design.accent} stroke={design.title.outline} strokeWidth={8} />
                <rect x={badge.plaque.x + 12} y={badge.plaque.y + 12} width={badge.plaque.w - 24} height={badge.plaque.h - 24} rx={5} fill="none" stroke={design.title.outline} strokeWidth={2} />
                <Letters at={badge.word} text={design.title.badge.trim()} font={design.title.font} fill={design.title.outline} />
              </g>
            </g>
          )}
        </Layer>
      )}
    </div>
  );
}

const Layer = ({ children }: { children: React.ReactNode }) => (
  <svg viewBox={`0 0 ${W} ${H}`} className="pointer-events-none absolute inset-0 size-full">{children}</svg>
);

/** A word stretched to its box, with its outline and its raised side. */
function Letters({ at, text, font, fill, outline, raised = false }: { at: Lettering; text: string; font: string; fill: string; outline?: string; raised?: boolean }) {
  const sx = at.w / at.ink.width;
  const sy = at.h / at.ink.height;
  const radius = outlineWidth(at.h);
  const drop = raised ? radius + 5 : 0;
  const face = { fontFamily: FACES[font] ?? FACES.sans, fontWeight: weightOf(font), fontSize: 128, whiteSpace: 'pre' as const };
  const copy = (dy: number, color: string, stroke?: string) => (
    <text
      transform={`translate(${at.x + at.ink.left * sx} ${at.y + at.ink.ascent * sy + dy}) scale(${sx} ${sy})`}
      style={face}
      fill={color}
      stroke={stroke}
      strokeWidth={stroke ? (radius * 2) / Math.sqrt(sx * sy) : undefined}
      strokeLinejoin="round"
    >
      {text}
    </text>
  );
  return (
    <>
      {outline && drop > 0 && copy(drop, outline, outline)}
      {outline && copy(0, outline, outline)}
      {drop > 0 && copy(Math.floor(drop * 0.6), DEPTH_COLOR)}
      {copy(0, fill)}
    </>
  );
}
