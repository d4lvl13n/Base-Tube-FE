import React from 'react';
import { ImagePlus, SeparatorVertical, Stamp, Type } from 'lucide-react';
import type { Slot } from '../../types/studioComposition';
import { compose } from '../copy/compose';
import { cn } from '../ui';
import { isSlot, layerName, layersOf, type Layer } from './model';
import type { Composition } from './useComposition';

/** Everything on the thumbnail, front to back. A row selects; an empty frame asks for its image. */
export function Layers({ composition, onPick }: { composition: Composition; onPick: (slot: Slot) => void }) {
  const { design, mediaOf, selected, select } = composition;
  const { text, badge } = design.title;
  const picture = (id: string | undefined, contain = false) => {
    const { url } = mediaOf(id);
    return url ? <img src={url} alt="" className={cn('size-full', contain ? 'object-contain' : 'object-cover')} /> : null;
  };
  const row = (layer: Layer) => {
    if (isSlot(layer)) return { art: picture(design[layer]?.assetId) ?? <ImagePlus />, value: '' };
    if (layer === 'text') return { art: <Type />, value: text || badge };
    if (layer === 'logo') return { art: picture(design.logo?.assetId, true) ?? <Stamp />, value: '' };
    return { art: <SeparatorVertical />, value: '' };
  };
  return (
    <ul aria-label={compose.layers} className="flex flex-wrap gap-1 xl:flex-col xl:gap-0.5">
      {layersOf(design, selected).map((layer) => {
        const { art, value } = row(layer);
        const empty = isSlot(layer) && !design[layer]?.assetId;
        const name = layerName(design, layer);
        return (
          <li key={layer} className="min-w-0">
            <button
              type="button"
              aria-pressed={selected === layer}
              onClick={() => { select(layer); if (empty) onPick(layer); }}
              className="flex h-9 w-full min-w-0 items-center gap-2.5 rounded-lg px-2 text-left text-ui-sm text-st-fg transition-colors duration-150 hover:bg-st-fill-hover aria-pressed:bg-st-fill-active coarse:h-11"
            >
              <span aria-hidden="true" className={cn('grid h-5 w-8 shrink-0 place-items-center overflow-hidden rounded text-st-fg-3 [&_svg]:size-4', isSlot(layer) && 'bg-st-fill')}>{art}</span>
              <span className={cn('min-w-0 truncate', empty && 'text-st-fg-2')}>{empty ? compose.addTo(name) : name}</span>
              {value && <span className="ml-auto hidden max-w-[50%] truncate text-st-fg-2 xl:inline">{value}</span>}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
