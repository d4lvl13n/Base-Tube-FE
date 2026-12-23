import { studioError } from '../../api/thumbnailStudio';
import { activeDesign, counts, emptyDesign, photo, slots, type Design, type Layout, type RenderRequest, type Slot } from '../../types/studioComposition';
import { compose } from '../copy/compose';
import { hasDivider, nearestRow } from './geometry';

/** What can be selected on the canvas. */
export type Layer = Slot | 'text' | 'logo' | 'divider';
/** Where a chosen image goes. */
export type Target = Slot | 'logo';
export const isSlot = (layer: Layer): layer is Slot => (slots as readonly string[]).includes(layer);

export const IMAGE_TYPES = 'image/jpeg,image/png,image/webp';
export const LIMITS = { projectName: 200, templateName: 80, text: 70, badge: 18 } as const;

export const visibleSlots = (design: Pick<Design, 'layout'>) => slots.slice(0, counts[design.layout]);
export const frameName = (design: Pick<Design, 'layout'>, slot: Slot) => compose.frames[design.layout][slots.indexOf(slot)] ?? compose.frames.single[0];
export const layerName = (design: Pick<Design, 'layout'>, layer: Layer) => (isSlot(layer) ? frameName(design, layer) : compose[layer]);
/** The selected layer, or the first image when the design no longer has it. A text being written may still be empty. */
export function presentLayer(design: Design, layer: Layer): Layer {
  const there = isSlot(layer) ? visibleSlots(design).includes(layer) : layer === 'logo' ? Boolean(design.logo) : layer === 'text' || hasDivider(design.layout);
  return there ? layer : 'a';
}
/** What the thumbnail holds, front to back. */
export function layersOf(design: Design, selected: Layer): Layer[] {
  const { text, badge } = design.title;
  return [
    ...(text || badge || selected === 'text' ? (['text'] as const) : []),
    ...(design.logo ? (['logo'] as const) : []),
    ...(hasDivider(design.layout) ? (['divider'] as const) : []),
    ...visibleSlots(design),
  ];
}

export const isComplete = (design: Design) => visibleSlots(design).every((slot) => Boolean(design[slot]?.assetId));
export const firstEmpty = (design: Design) => visibleSlots(design).find((slot) => !design[slot]?.assetId);
/** How many images fit from this place on. */
export const roomFrom = (design: Pick<Design, 'layout'>, target: Target) => (target === 'logo' ? 1 : Math.max(1, counts[design.layout] - slots.indexOf(target)));
export const isUntouched = (design: Design) => JSON.stringify(design) === JSON.stringify(emptyDesign());

/** How many images fit from this place on when the layout may grow. */
export const roomToGrow = (target: Slot) => slots.length - slots.indexOf(target);
const LAYOUT_OF: Record<number, Layout> = { 2: 'diagonal', 3: 'triptych', 4: 'grid' };

/** Puts images in place, one after the other. The framing of a replaced image stays. */
export function withImages(design: Design, target: Target, ids: string[]): Design {
  if (!ids.length) return design;
  if (target === 'logo') return { ...design, logo: { width: 145, position: 'top-left', ...design.logo, assetId: ids[0] } };
  const start = slots.indexOf(target);
  const next = { ...design };
  // More images than the layout holds: the next layout that holds them all.
  const needed = Math.min(slots.length, start + ids.length);
  if (needed > counts[design.layout]) next.layout = LAYOUT_OF[needed];
  ids.forEach((assetId, index) => {
    const slot = slots[start + index];
    if (slot) next[slot] = { ...photo(assetId), ...next[slot], assetId };
  });
  return next;
}
/** Two images change places; each one keeps its framing. */
export const swapped = (design: Design): Design => (design.b ? { ...design, a: design.b, b: design.a } : design);

/** The times written for video frames, or null when one of them is not a time. */
export function parseSeconds(text: string, room: number): number[] | null {
  const parts = text.split(',').map((part) => part.trim());
  return parts.length <= room && parts.every((part) => /^\d+(\.\d{1,3})?$/.test(part)) ? parts.map(Number) : null;
}

/** Three versions of one design, the one on the canvas first. */
export function variantsFor(design: Design): RenderRequest['variants'] {
  const { layout, division, title } = design;
  if (counts[layout] === 2) return [layout, ...(['diagonal', 'split', 'inset'] as const).filter((other) => other !== layout)].map((other) => ({ layout: other }));
  if (title.text || title.badge) {
    const { position, place, badgePlace } = title;
    const row = place ? nearestRow(place.y) : position;
    return [{ title: { position, place, badgePlace } }, ...['bottom', 'middle', 'top'].filter((other) => other !== row).map((other) => ({ title: { position: other } }))];
  }
  if (layout === 'grid') return [{}, { division: division === 35 ? 40 : 35 }, { division: division === 65 ? 60 : 65 }];
  return undefined;
}
/** What they differ by. */
export function threeLabel(design: Design): string {
  const shown = activeDesign(design);
  if (counts[shown.layout] === 2) return compose.saveThree.layouts;
  return shown.title.text || shown.title.badge ? compose.saveThree.positions : compose.saveThree.splits;
}

export function errorText(error: unknown): string {
  const { code, message } = studioError(error);
  if (code === 'FONT_UNAVAILABLE') return compose.errors.font;
  if (code === 'FRAME_UNAVAILABLE') return compose.errors.frame;
  if (code === 'TEMPLATE_EXISTS') return compose.errors.templateExists;
  return message || compose.errors.other;
}
