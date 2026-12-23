import React from 'react';
import type { Design, Spot } from '../../types/studioComposition';
import { compose } from '../copy/compose';
import { cn } from '../ui';
import type { Shift } from './Drawing';
import { centerOf, clamp, CORNERS, landing, logoBox, nearestCorner, place, splitAt, splitHandle, type Box, type Size, type Words } from './geometry';
import { arrow, isDelete, plusMinus, type useCanvasDrag } from './useCanvasDrag';

interface HandleProps {
  design: Design;
  selected: boolean;
  drag: ReturnType<typeof useCanvasDrag>;
  onSelect: () => void;
  onChange: (next: (design: Design) => Design, tag?: string) => void;
}
/** Shown while the pointer or the keyboard is on the canvas: the rest of the time the thumbnail is seen clean. */
const ACTIVE = 'opacity-0 transition-opacity duration-150 group-hover/stage:opacity-100 group-focus-within/stage:opacity-100';
const KNOB = 'absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-sm border border-black/50 bg-st-fg before:absolute before:-inset-2 before:content-[\'\'] coarse:before:-inset-4';

function Outline({ selected }: { selected: boolean }) {
  return <span aria-hidden="true" className={cn('pointer-events-none absolute -inset-1 rounded-sm border-2 border-st-fg shadow-[0_0_0_1px_rgb(0_0_0/0.5)]', selected ? ACTIVE : 'opacity-0 group-hover/item:opacity-50')} />;
}

/** The logo: dragged to a corner, sized from the corner that faces the image. */
export function LogoHandle({ design, selected, drag, size, shift, onShift, onSelect, onChange }: HandleProps & { size: Size; shift: Shift | null; onShift: (shift: Shift | null) => void }) {
  const logo = design.logo!;
  const at = logoBox(logo, size);
  const moving = shift?.layer === 'logo' ? shift : null;
  const right = logo.position.endsWith('right');
  const top = logo.position.startsWith('top');
  const landing = moving ? nearestCorner(at.x + at.w / 2 + moving.dx, at.y + at.h / 2 + moving.dy) : null;
  const patch = (part: Partial<NonNullable<Design['logo']>>, tag?: string) => onChange((was) => (was.logo ? { ...was, logo: { ...was.logo, ...part } } : was), tag);
  const width = (value: number) => clamp(Math.round(value), 50, 350);

  const onKeyDown = (event: React.KeyboardEvent) => {
    const step = arrow(event);
    const grow = plusMinus(event);
    if (step) {
      event.preventDefault();
      const [row, side] = logo.position.split('-');
      patch({ position: `${step.y ? (step.y < 0 ? 'top' : 'bottom') : row}-${step.x ? (step.x < 0 ? 'left' : 'right') : side}` });
    } else if (grow) { event.preventDefault(); patch({ width: width(logo.width + grow * 5) }, 'logo:width'); }
    else if (isDelete(event)) { event.preventDefault(); onChange((was) => ({ ...was, logo: null })); }
  };
  return (
    <>
      {moving && CORNERS.map((corner) => (
        <span key={corner} aria-hidden="true" className={cn('pointer-events-none absolute rounded-sm border border-dashed border-st-fg', corner === landing ? 'bg-st-fg/20' : 'opacity-40')} style={place(logoBox({ ...logo, position: corner }, size))} />
      ))}
      <div className="group/item pointer-events-none absolute" style={place({ ...at, x: at.x + (moving?.dx ?? 0), y: at.y + (moving?.dy ?? 0) })}>
        <button
          type="button"
          aria-label={compose.logo}
          aria-pressed={selected}
          onFocus={onSelect}
          onClick={() => { if (!drag.wasDrag()) onSelect(); }}
          onKeyDown={onKeyDown}
          onPointerDown={(event) => {
            onSelect();
            drag.begin(event, {
              move: ({ dx, dy }) => onShift({ layer: 'logo', dx, dy }),
              end: ({ dx, dy }) => { onShift(null); patch({ position: nearestCorner(at.x + at.w / 2 + dx, at.y + at.h / 2 + dy) }); },
            });
          }}
          className="pointer-events-auto absolute inset-0 cursor-grab touch-none outline-none active:cursor-grabbing"
        />
        <Outline selected={selected} />
        {selected && !moving && (
          <span
            aria-hidden="true"
            onPointerDown={(event) => drag.begin(event, { move: ({ dx, tag }) => patch({ width: width(logo.width + (right ? -dx : dx)) }, tag) })}
            className={cn(KNOB, ACTIVE, 'pointer-events-auto touch-none', right === top ? 'cursor-nesw-resize' : 'cursor-nwse-resize')}
            style={{ left: right ? 0 : '100%', top: top ? '100%' : 0 }}
          />
        )}
      </div>
    </>
  );
}

interface WordsHandleProps extends HandleProps { words: Words; shift: Shift | null; onShift: (shift: Shift | null) => void; onEdit: () => void }

/** The text and its badge: each one goes where it is dragged. */
export function WordsHandle({ words, ...rest }: WordsHandleProps) {
  return (
    <>
      {words.text && <WordHandle {...rest} part="text" at={words.text} sizes />}
      {words.badge && <WordHandle {...rest} part="badge" at={words.badge.plaque} sizes={!words.text} />}
    </>
  );
}

const WORD = {
  text: { field: 'text', spot: 'place' },
  badge: { field: 'badge', spot: 'badgePlace' },
} as const;

/** `sizes`: the corner that changes the size of both stands on this one. */
function WordHandle({ part, at, sizes, design, selected, drag, shift, onShift, onSelect, onChange, onEdit }: Omit<WordsHandleProps, 'words'> & { part: keyof typeof WORD; at: Box; sizes: boolean }) {
  const moving = shift?.layer === part ? shift : null;
  const { title } = design;
  const { field, spot } = WORD[part];
  const patch = (change: Partial<Design['title']>, tag?: string) => onChange((was) => ({ ...was, title: { ...was.title, ...change } }), tag);
  const size = (value: number) => clamp(Math.round(value), 40, 210);
  const put = ({ x, y }: Spot, tag?: string) => patch({ [spot]: { x, y } }, tag);

  const onKeyDown = (event: React.KeyboardEvent) => {
    const step = arrow(event);
    const grow = plusMinus(event);
    if (step) {
      event.preventDefault();
      const to = landing(at, step.x * 4, step.y * 4, 0);
      const was = title[spot] ?? to;
      put({ x: step.x ? to.x : was.x, y: step.y ? to.y : was.y }, `move:${part}`);
    }
    else if (grow) { event.preventDefault(); patch({ size: size(title.size + grow * 4) }, 'text:size'); }
    else if (event.key === 'Enter') { event.preventDefault(); onEdit(); }
    else if (isDelete(event)) { event.preventDefault(); patch({ [field]: '' }); }
  };
  return (
    <div className="group/item pointer-events-none absolute" style={place({ ...at, x: at.x + (moving?.dx ?? 0), y: at.y + (moving?.dy ?? 0) })}>
      <button
        type="button"
        aria-label={compose[part]}
        aria-pressed={selected}
        onFocus={onSelect}
        onClick={() => { if (!drag.wasDrag()) onSelect(); }}
        onDoubleClick={onEdit}
        onKeyDown={onKeyDown}
        onPointerDown={(event) => {
          onSelect();
          const from = centerOf(at);
          drag.begin(event, {
            move: ({ dx, dy }) => {
              const to = landing(at, dx, dy);
              onShift({ layer: part, dx: to.x - from.x, dy: to.y - from.y, onX: to.onX, onY: to.onY });
            },
            end: ({ dx, dy }) => { onShift(null); put(landing(at, dx, dy)); },
          });
        }}
        className="pointer-events-auto absolute inset-0 cursor-grab touch-none outline-none active:cursor-grabbing"
      />
      <Outline selected={selected} />
      {sizes && selected && !moving && (
        <span
          aria-hidden="true"
          onPointerDown={(event) => drag.begin(event, { move: ({ dy, tag }) => patch({ size: size(title.size * (1 + (2 * dy) / at.h)) }, tag) })}
          className={cn(KNOB, ACTIVE, 'pointer-events-auto cursor-nwse-resize touch-none')}
          style={{ left: '100%', top: '100%' }}
        />
      )}
    </div>
  );
}

/** Moves the line between the images. */
export function SplitHandle({ design, selected, drag, onSelect, onChange }: HandleProps) {
  const [x, y] = splitHandle(design);
  const { left, top } = place({ x, y, w: 0, h: 0 });
  const set = (division: number, tag: string) => onChange((was) => ({ ...was, division: clamp(division, 30, 70) }), tag);
  return (
    <div
      role="slider"
      tabIndex={0}
      aria-label={compose.split}
      aria-valuemin={30}
      aria-valuemax={70}
      aria-valuenow={design.division}
      onFocus={onSelect}
      onKeyDown={(event) => {
        const step = arrow(event);
        if (!step?.x) return;
        event.preventDefault();
        set(design.division + (Math.abs(step.x) > 1 ? Math.sign(step.x) * 5 : step.x), 'split');
      }}
      onPointerDown={(event) => { onSelect(); drag.begin(event, { move: ({ dx, tag }) => set(splitAt(design.layout, x + dx), tag) }); }}
      onClick={() => { drag.wasDrag(); }}
      className={cn('absolute flex h-10 w-7 -translate-x-1/2 -translate-y-1/2 cursor-ew-resize touch-none items-center justify-center rounded-md outline-none coarse:h-12 coarse:w-11 coarse:opacity-100', ACTIVE, 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-st-focus')}
      style={{ left, top }}
    >
      <span aria-hidden="true" className={cn('h-8 w-1.5 rounded-full border border-black/50 bg-st-fg transition-transform duration-150', selected && 'scale-110')} />
    </div>
  );
}
