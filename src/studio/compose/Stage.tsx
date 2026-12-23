import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { Slot } from '../../types/studioComposition';
import { compose } from '../copy/compose';
import { cn } from '../ui';
import { Drawing, type Shift } from './Drawing';
import { filmIn, imagesIn } from './film';
import { FrameButton } from './FrameButton';
import { clipPath, frameAt, frames, H, hasSplit, W, words, type Size } from './geometry';
import { LogoHandle, SplitHandle, WordsHandle } from './Handles';
import { measureInk } from './ink';
import { firstEmpty, isSlot, visibleSlots, type Target } from './model';
import { useCanvasDrag } from './useCanvasDrag';
import type { Composition } from './useComposition';

const typing = (target: EventTarget | null) => target instanceof HTMLElement && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName));

export interface StageProps {
  composition: Composition;
  onPick: (target: Target) => void;
  onFiles: (files: File[], target: Target) => void;
  /** A video from the computer: its frames go here. */
  onFilm: (film: File, target: Slot) => void;
  onEditText: () => void;
}

/** The thumbnail, large, and everything on it within reach: images, text, logo, divider. */
export function Stage({ composition, onPick, onFiles, onFilm, onEditText }: StageProps) {
  const { design, mediaOf, remember, selected, select, change, preview } = composition;
  const stage = useRef<HTMLDivElement>(null);
  const drag = useCanvasDrag(stage);
  const [shift, setShift] = useState<Shift | null>(null);
  const [over, setOver] = useState<number | null>(null);
  const places = useMemo(() => frames({ layout: design.layout, division: design.division }), [design.layout, design.division]);
  const shown = visibleSlots(design);
  const lettering = words(design.title, measureInk);
  const logo = mediaOf(design.logo?.assetId);

  const under = (event: React.DragEvent) => {
    const area = stage.current!.getBoundingClientRect();
    return frameAt(places, ((event.clientX - area.left) / area.width) * W, ((event.clientY - area.top) / area.height) * H);
  };
  const pasted = useRef<(files: File[]) => void>(() => undefined);
  pasted.current = (files) => onFiles(files, firstEmpty(design) ?? (isSlot(selected) ? selected : 'a'));
  useEffect(() => {
    const onPaste = (event: ClipboardEvent) => {
      const files = typing(event.target) ? [] : imagesIn(event.clipboardData);
      if (files.length) { event.preventDefault(); pasted.current(files); }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, []);

  const handle = { design, drag, onChange: change };
  return (
    <div
      ref={stage}
      role="group"
      aria-label={compose.canvas}
      className="group/stage relative mx-auto aspect-video w-full select-none"
      onDragOver={(event) => { if (event.dataTransfer.types.includes('Files')) { event.preventDefault(); setOver(under(event)); } }}
      onDragLeave={(event) => { if (!stage.current?.contains(event.relatedTarget as Node | null)) setOver(null); }}
      onDrop={(event) => {
        event.preventDefault();
        const slot = shown[under(event)] ?? shown[0];
        setOver(null);
        const files = imagesIn(event.dataTransfer);
        const film = filmIn(event.dataTransfer);
        if (files.length) onFiles(files, slot);
        else if (film) onFilm(film, slot);
      }}
    >
      <div className="absolute inset-0 overflow-hidden rounded-xl">
        <Drawing design={design} mediaOf={mediaOf} onSize={remember} shift={shift} />
        {preview.url && !shift && <img src={preview.url} alt={compose.result} draggable={false} className="pointer-events-none absolute inset-0 size-full" />}
        {shown.map((slot, index) => (
          <FrameButton
            key={slot}
            design={design}
            slot={slot}
            frame={places[index]}
            size={mediaOf(design[slot]?.assetId)}
            selected={selected === slot}
            drag={drag}
            onSelect={() => select(slot)}
            onPick={() => onPick(slot)}
            onChange={(photo, tag) => change((was) => ({ ...was, [slot]: photo }), tag)}
            onEmpty={() => change((was) => ({ ...was, [slot]: { ...was[slot]!, assetId: '' } }))}
          />
        ))}
        {over !== null && over >= 0 && <span aria-hidden="true" className="pointer-events-none absolute inset-0 grid place-items-center bg-st-fg/25" style={{ clipPath: clipPath(places[over].shape) }} />}
        {shift?.onX && <span aria-hidden="true" className={cn(GUIDE, 'inset-y-0 left-1/2 w-px')} />}
        {shift?.onY && <span aria-hidden="true" className={cn(GUIDE, 'inset-x-0 top-1/2 h-px')} />}
      </div>
      <FrameOutline shape={isSlot(selected) && design[selected]?.assetId ? places[shown.indexOf(selected as Slot)]?.shape : undefined} />
      {hasSplit(design.layout) && <SplitHandle {...handle} selected={selected === 'divider'} onSelect={() => select('divider')} />}
      {design.logo && logo.width && logo.height && (
        <LogoHandle {...handle} size={logo as Size} selected={selected === 'logo'} shift={shift} onShift={setShift} onSelect={() => select('logo')} />
      )}
      <WordsHandle {...handle} words={lettering} selected={selected === 'text'} shift={shift} onShift={setShift} onSelect={() => select('text')} onEdit={onEditText} />
    </div>
  );
}

/** The middle of the thumbnail, while words stand on it. */
const GUIDE = 'pointer-events-none absolute bg-st-fg shadow-[0_0_0_1px_rgb(0_0_0/0.5)]';

/** The selected image's edge, over a dark line so it shows on any picture. */
function FrameOutline({ shape }: { shape?: Array<[number, number]> }) {
  if (!shape) return null;
  const points = shape.map((point) => point.join(',')).join(' ');
  return (
    <svg aria-hidden="true" viewBox={`0 0 ${W} ${H}`} className={cn('pointer-events-none absolute inset-0 size-full overflow-visible fill-none opacity-0 transition-opacity duration-150 group-hover/stage:opacity-100 group-focus-within/stage:opacity-100')}>
      <polygon points={points} vectorEffect="non-scaling-stroke" strokeWidth={4} className="stroke-black/50" />
      <polygon points={points} vectorEffect="non-scaling-stroke" strokeWidth={2} className="stroke-st-fg" />
    </svg>
  );
}

/** The thumbnail as it looks in a list on a phone. */
export function PhoneSize({ composition }: { composition: Composition }) {
  const { design, mediaOf, remember, preview } = composition;
  return (
    <div className="mx-auto grid aspect-video w-full place-items-center rounded-xl bg-st-well">
      <div className="relative aspect-video w-[12.5rem] max-w-[70%] overflow-hidden rounded-lg">
        <Drawing design={design} mediaOf={mediaOf} onSize={remember} />
        {preview.url && <img src={preview.url} alt={compose.result} className="absolute inset-0 size-full" />}
        <span role="img" aria-label={compose.duration} className="absolute bottom-1 right-1 rounded bg-black/80 px-1 text-[0.6875rem] font-medium leading-4 text-white">{DURATION}</span>
      </div>
    </div>
  );
}
const DURATION = '12:34';
