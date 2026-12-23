import React from 'react';
import { ImagePlus } from 'lucide-react';
import type { Design, Slot } from '../../types/studioComposition';
import { compose } from '../copy/compose';
import { cn } from '../ui';
import { clamp, clipPath, middle, pan, place, type Frame, type Size } from './geometry';
import { frameName } from './model';
import { arrow, isDelete, plusMinus, type useCanvasDrag } from './useCanvasDrag';

export interface FrameButtonProps {
  design: Design;
  slot: Slot;
  frame: Frame;
  size: Partial<Size>;
  selected: boolean;
  drag: ReturnType<typeof useCanvasDrag>;
  onSelect: () => void;
  onPick: () => void;
  onChange: (photo: Design['a'], tag?: string) => void;
  onEmpty: () => void;
}

/** One image of the layout: empty, it asks for one; filled, it is dragged into place. */
export function FrameButton({ design, slot, frame, size, selected, drag, onSelect, onPick, onChange, onEmpty }: FrameButtonProps) {
  const photo = design[slot];
  const filled = Boolean(photo?.assetId);
  const measured = size.width && size.height ? (size as Size) : null;
  const name = frameName(design, slot);

  const onPointerDown = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (!photo || !filled || !measured) return;
    // A finger scrolls the page over an image that is not selected yet.
    if (event.pointerType !== 'mouse' && !selected) return;
    onSelect();
    drag.begin(event, { move: ({ dx, dy, tag }) => onChange({ ...photo, ...pan(photo, frame.box, measured, dx, dy) }, tag) });
  };
  const onKeyDown = (event: React.KeyboardEvent) => {
    if (!photo || !filled) return;
    const step = arrow(event);
    const zoom = plusMinus(event);
    if (step && measured) {
      event.preventDefault();
      onChange({ ...photo, ...pan(photo, frame.box, measured, step.x * 4, step.y * 4) }, `move:${slot}`);
    } else if (zoom) {
      event.preventDefault();
      onChange({ ...photo, zoom: clamp(Math.round((photo.zoom + zoom * 0.05) * 100) / 100, 1, 4) }, `zoom:${slot}`);
    } else if (isDelete(event)) {
      event.preventDefault();
      onEmpty();
    }
  };
  return (
    <button
      type="button"
      aria-label={filled ? name : compose.addTo(name)}
      aria-pressed={filled ? selected : undefined}
      onFocus={onSelect}
      onPointerDown={onPointerDown}
      onKeyDown={onKeyDown}
      onClick={() => { if (drag.wasDrag()) return; onSelect(); if (!filled) onPick(); }}
      onDoubleClick={() => { if (filled) onPick(); }}
      className={cn(
        'absolute outline-none',
        filled ? cn('cursor-grab active:cursor-grabbing', selected ? 'touch-none' : 'touch-manipulation') : 'text-st-fg-2 transition-colors duration-150 hover:bg-st-fill-hover hover:text-st-fg focus-visible:bg-st-fill-hover focus-visible:text-st-fg focus-visible:shadow-[inset_0_0_0_3px_rgb(var(--st-focus))]',
      )}
      style={{ ...place(frame.box), clipPath: clipPath(frame.shape, frame.box) }}
    >
      {!filled && (
        <span className="absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1.5 whitespace-nowrap text-ui-xs font-medium sm:text-ui-sm" style={middle(frame.shape, frame.box)}>
          <ImagePlus aria-hidden="true" className="size-5" />
          {compose.addImage}
        </span>
      )}
    </button>
  );
}
