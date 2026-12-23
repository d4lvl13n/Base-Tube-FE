import { counts, type Design, type Layout, type Logo, type Photo, type Spot } from '../../types/studioComposition';

/**
 * Where everything lands on the 1280 × 720 thumbnail. The server draws the saved image;
 * these are its numbers, so what a person drags on the canvas is what they get.
 */
export const W = 1280;
export const H = 720;
export type Point = [number, number];
export interface Box { x: number; y: number; w: number; h: number }
export interface Size { width: number; height: number }
/** A place for one image: the box the image fills, and the visible part of it. */
export interface Frame { box: Box; shape: Point[] }

// design-check: allow the server paints these behind and around the images
export const CANVAS_COLOR = '#080e1a';
// design-check: allow the server paints the side of raised letters with it
export const DEPTH_COLOR = '#677889';

const box = (x: number, y: number, w: number, h: number): Box => ({ x, y, w, h });
const corners = ({ x, y, w, h }: Box): Point[] => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
const plain = (at: Box): Frame => ({ box: at, shape: corners(at) });

export const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
export const splitX = (division: number) => Math.round((W * division) / 100);

export function frames({ layout, division }: Pick<Design, 'layout' | 'division'>): Frame[] {
  const x = splitX(division);
  switch (layout) {
    case 'single':
      return [plain(box(0, 0, W, H))];
    case 'split':
      return [plain(box(0, 0, x, H)), plain(box(x, 0, W - x, H))];
    case 'diagonal': {
      const left = x - 128;
      const right = x + 128;
      return [
        { box: box(0, 0, right, H), shape: [[0, 0], [right, 0], [left, H], [0, H]] },
        { box: box(left, 0, W - left, H), shape: [[right, 0], [W, 0], [W, H], [left, H]] },
      ];
    }
    case 'inset': {
      const w = Math.round((W * (100 - division)) / 125);
      return [plain(box(0, 0, W, H)), plain(box(W - 36 - w, 42, w, Math.round((w * 9) / 16)))];
    }
    case 'triptych':
      return [plain(box(0, 0, 427, H)), plain(box(427, 0, 426, H)), plain(box(853, 0, 427, H))];
    case 'grid':
      return [plain(box(0, 0, x, 360)), plain(box(x, 0, W - x, 360)), plain(box(0, 360, x, 360)), plain(box(x, 360, W - x, 360))];
  }
}

/** The line between the images, as an SVG path. */
export function dividerPath({ layout, division }: Pick<Design, 'layout' | 'division'>): string {
  const x = splitX(division);
  if (layout === 'split') return `M${x} 0V${H}`;
  if (layout === 'diagonal') return `M${x + 128} 0L${x - 128} ${H}`;
  if (layout === 'triptych') return `M427 0V${H}M853 0V${H}`;
  if (layout === 'grid') return `M${x} 0V${H}M0 360H${W}`;
  if (layout === 'inset') {
    const { x: left, y, w, h } = frames({ layout, division })[1].box;
    return `M${left} ${y}h${w}v${h}h-${w}Z`;
  }
  return '';
}

/** The handle that moves the split, and the split that a new handle place gives. Three images are always equal. */
export const hasDivider = (layout: Layout) => counts[layout] > 1;
export const hasSplit = (layout: Layout) => hasDivider(layout) && layout !== 'triptych';
export function splitHandle({ layout, division }: Pick<Design, 'layout' | 'division'>): Point {
  if (layout === 'inset') {
    const { x, y, h } = frames({ layout, division })[1].box;
    return [x, y + h / 2];
  }
  return [splitX(division), layout === 'grid' ? 180 : H / 2];
}
export function splitAt(layout: Layout, x: number): number {
  const division = layout === 'inset' ? 100 - ((W - 36 - x) * 125) / W : (x / W) * 100;
  return clamp(Math.round(division), 30, 70);
}

/** The whole source image, placed so that the visible part of it fills the frame. */
export function picture(photo: Photo, at: Box, image: Size): Box {
  const scale = Math.min(image.width / at.w, image.height / at.h) / photo.zoom;
  const w = image.width / scale;
  const h = image.height / scale;
  return { x: at.x - ((w - at.w) * photo.x) / 100, y: at.y - ((h - at.h) * photo.y) / 100, w, h };
}

const tenth = (value: number) => Math.round(value * 10) / 10;
/** The image dragged by some canvas pixels. A side with nothing hidden cannot move. */
export function pan(photo: Photo, at: Box, image: Size, dx: number, dy: number): Pick<Photo, 'x' | 'y'> {
  const { w, h } = picture(photo, at, image);
  const move = (now: number, spare: number, by: number) => (spare < 1 ? now : tenth(clamp(now - (by / spare) * 100, 0, 100)));
  return { x: move(photo.x, w - at.w, dx), y: move(photo.y, h - at.h, dy) };
}

export const CORNERS = ['top-left', 'top-right', 'bottom-left', 'bottom-right'] as const;
export function logoBox({ width, position }: Pick<Logo, 'width' | 'position'>, image: Size): Box {
  const scale = Math.min(width / image.width, 175 / image.height);
  const w = Math.max(1, Math.round(image.width * scale));
  const h = Math.max(1, Math.round(image.height * scale));
  return { x: position.endsWith('left') ? 22 : W - 22 - w, y: position.startsWith('top') ? 18 : H - 102 - h, w, h };
}
export const nearestCorner = (x: number, y: number) => `${y < H / 2 ? 'top' : 'bottom'}-${x < W / 2 ? 'left' : 'right'}`;

export const ROWS = { top: 132, middle: 360, bottom: 558 } as const;
export type RowName = keyof typeof ROWS;
export const nearestRow = (y: number): RowName =>
  (Object.keys(ROWS) as RowName[]).reduce((best, row) => (Math.abs(ROWS[row] - y) < Math.abs(ROWS[best] - y) ? row : best), 'middle');

/** The ink of a word at 128 px: its box, and where its drawing starts inside it. */
export interface Ink { width: number; height: number; left: number; ascent: number }
export interface Lettering extends Box { ink: Ink }

function letter(ink: Ink, font: string, maxWidth: number, maxHeight: number): Size {
  // Measured with the normal face: the condensed one is 90% as wide.
  const ratio = (ink.width * (font === 'condensed' ? 0.9 : 1)) / ink.height;
  const width = Math.max(1, Math.min(maxWidth, Math.round(maxHeight * ratio)));
  return { width, height: Math.max(1, Math.min(maxHeight, Math.round((width / ratio) * (font === 'condensed' ? 2 : 1.35)))) };
}

/** Room for the outline and the raised side of the letters. */
const EDGE = 16;
/** Where a box starts when its center is placed by hand: all of it stays on the thumbnail. */
const startOf = (center: number, size: number, full: number) => Math.round(Math.max(EDGE, Math.min(center - size / 2, full - EDGE - size)));
export const centerOf = ({ x, y, w, h }: Box): Spot => ({ x: x + w / 2, y: y + h / 2 });

/** Closer than this to the middle of the thumbnail, words moved by hand stop on it. */
const PULL = 12;
export interface Landing extends Spot { onX: boolean; onY: boolean }
/** Where the center of a box lands after a move, and whether it stopped on a center line. */
export function landing(at: Box, dx: number, dy: number, pull = PULL): Landing {
  const from = centerOf(at);
  const onX = Math.abs(from.x + dx - W / 2) < pull;
  const onY = Math.abs(from.y + dy - H / 2) < pull;
  return {
    // Rounded down: rounded to the nearest, a box of odd width would drift by a pixel at each move.
    x: onX ? W / 2 : Math.floor(startOf(from.x + dx, at.w, W) + at.w / 2),
    y: onY ? H / 2 : Math.floor(startOf(from.y + dy, at.h, H) + at.h / 2),
    onX, onY,
  };
}

const TILT = (3 * Math.PI) / 180;
export interface Words { text?: Lettering; badge?: { plaque: Box; word: Lettering } }
export function words(title: Design['title'], measure: (text: string, font: string) => Ink): Words {
  const y = ROWS[title.position as RowName] ?? ROWS.bottom;
  const badgeWidth = title.badge ? Math.min(440, Math.max(300, title.badge.length * 42)) : 0;
  const result: Words = {};
  if (title.text.trim()) {
    const ink = measure(title.text.trim(), title.font);
    const { width, height } = letter(ink, title.font, 1190 - badgeWidth, title.size);
    result.text = {
      x: title.place ? startOf(title.place.x, width, W) : title.badge ? 36 : Math.round((W - width) / 2),
      y: title.place ? startOf(title.place.y, height, H) : Math.round(y - height / 2),
      w: width, h: height, ink,
    };
  }
  if (title.badge.trim()) {
    const h = Math.min(title.size, 120);
    // Tilted by 3 degrees after it is drawn: its frame grows around the same top left corner.
    const [sin, cos] = [Math.sin(TILT), Math.cos(TILT)];
    const [wide, tall] = [badgeWidth * cos + h * sin, h * cos + badgeWidth * sin];
    const { badgePlace: hand } = title;
    const plaque = box(
      Math.round((hand ? startOf(hand.x, wide, W) : W - 40 - badgeWidth) + (wide - badgeWidth) / 2),
      Math.round((hand ? startOf(hand.y, tall, H) : y - h / 2 - 10) + (tall - h) / 2),
      badgeWidth, h,
    );
    const ink = measure(title.badge.trim(), title.font);
    const word = letter(ink, title.font, badgeWidth - 44, h - 32);
    result.badge = { plaque, word: { x: plaque.x + Math.round((badgeWidth - word.width) / 2), y: plaque.y + Math.round((h - word.height) / 2), w: word.width, h: word.height, ink } };
  }
  return result;
}

/** How far the outline reaches around the letters, and how far the raised side drops. */
export const outlineWidth = (height: number) => Math.min(8, Math.max(2, Math.round(height / 16)));

const WHOLE = box(0, 0, W, H);
/** A shape as CSS, relative to the canvas or to one box of it. */
export const clipPath = (shape: Point[], within: Box = WHOLE) => `polygon(${shape.map(([x, y]) => `${((x - within.x) / within.w) * 100}% ${((y - within.y) / within.h) * 100}%`).join(', ')})`;
export const place = ({ x, y, w, h }: Box) => ({ left: `${(x / W) * 100}%`, top: `${(y / H) * 100}%`, width: `${(w / W) * 100}%`, height: `${(h / H) * 100}%` });
/** The middle of a shape, for what is written in an empty frame. */
export const middle = (shape: Point[], within: Box = WHOLE) => {
  const at = shape.reduce(([sx, sy], [x, y]) => [sx + x, sy + y], [0, 0]).map((sum) => sum / shape.length);
  return { left: `${((at[0] - within.x) / within.w) * 100}%`, top: `${((at[1] - within.y) / within.h) * 100}%` };
};
/** The image frame under a point: the last one drawn is on top. */
export function frameAt(places: Frame[], x: number, y: number): number {
  const inside = (shape: Point[]) => shape.every(([ax, ay], index) => {
    const [bx, by] = shape[(index + 1) % shape.length];
    return (bx - ax) * (y - ay) - (by - ay) * (x - ax) >= 0;
  });
  for (let index = places.length - 1; index >= 0; index--) if (inside(places[index].shape)) return index;
  return -1;
}
