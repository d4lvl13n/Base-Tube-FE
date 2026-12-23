import { emptyDesign, photo } from '../../../types/studioComposition';
import { centerOf, frameAt, frames, H, landing, logoBox, nearestCorner, nearestRow, pan, picture, splitAt, splitHandle, W, words } from '../geometry';

const layouts = ['single', 'diagonal', 'split', 'inset', 'triptych', 'grid'] as const;
const wide = { width: 2560, height: 720 };

it('covers the whole thumbnail in every layout', () => {
  for (const layout of layouts) {
    const places = frames({ layout, division: 48 });
    for (const [x, y] of [[1, 1], [W - 1, 1], [1, H - 1], [W - 1, H - 1], [W / 2 - 3, H / 2 - 3]]) expect(frameAt(places, x, y)).toBeGreaterThanOrEqual(0);
  }
});

it('finds the image under the pointer on both sides of a slanted split', () => {
  const places = frames({ layout: 'diagonal', division: 50 });
  // The line leans: at the top it is right of the middle, at the bottom left of it.
  expect(frameAt(places, W / 2 + 60, 20)).toBe(0);
  expect(frameAt(places, W / 2 - 60, H - 20)).toBe(1);
  // The inset is drawn over the background.
  const inset = frames({ layout: 'inset', division: 50 });
  expect(frameAt(inset, W - 60, 100)).toBe(1);
  expect(frameAt(inset, W - 60, H - 100)).toBe(0);
});

it('gives back the split its handle stands for, between 30 and 70', () => {
  for (const layout of ['diagonal', 'split', 'inset', 'grid'] as const) {
    for (const division of [30, 41, 50, 70]) expect(Math.abs(splitAt(layout, splitHandle({ layout, division })[0]) - division)).toBeLessThanOrEqual(1);
  }
  expect(splitAt('split', 0)).toBe(30);
  expect(splitAt('split', W)).toBe(70);
});

it('fills the frame, and drags only where a part of the image is hidden', () => {
  const [{ box }] = frames({ layout: 'single', division: 50 });
  const shown = picture(photo('a'), box, wide);
  expect(shown).toEqual({ x: -640, y: 0, w: 2560, h: 720 });
  expect(pan(photo('a'), box, wide, 128, 50)).toEqual({ x: 40, y: 50 });
  expect(pan(photo('a'), box, wide, 5000, 0).x).toBe(0);
});

it('puts words where they are dropped, whole on the thumbnail, and catches the middle', () => {
  const measure = () => ({ width: 501, height: 100, left: 0, ascent: 90 });
  const title = { ...emptyDesign().title, text: 'Hello', badge: 'New', size: 80, font: 'sans' };
  const { text, badge } = words({ ...title, place: { x: 900, y: 200 }, badgePlace: { x: 200, y: 600 } }, measure);
  expect(Math.abs(centerOf(text!).x - 900)).toBeLessThanOrEqual(1);
  expect(Math.abs(centerOf(text!).y - 200)).toBeLessThanOrEqual(1);
  expect(Math.abs(centerOf(badge!.plaque).x - 200)).toBeLessThanOrEqual(1);
  const corner = words({ ...title, place: { x: 0, y: 0 } }, measure).text!;
  expect(corner.x).toBeGreaterThan(0);
  expect(corner.y).toBeGreaterThan(0);
  expect(landing(text!, W / 2 - 900 + 5, 0)).toMatchObject({ x: W / 2, onX: true, onY: false });
  // Moved up again and again, it does not drift to a side.
  let at = text!;
  for (let step = 0; step < 5; step++) at = words({ ...title, place: landing(at, 0, -4, 0) }, measure).text!;
  expect(at.x).toBe(text!.x);
});

it('snaps the logo to a corner and the text to a row', () => {
  expect(nearestCorner(100, 100)).toBe('top-left');
  expect(nearestCorner(W - 100, H - 100)).toBe('bottom-right');
  expect([10, 330, 700].map(nearestRow)).toEqual(['top', 'middle', 'bottom']);
  const { x, y, w, h } = logoBox({ width: 145, position: 'bottom-right' }, { width: 300, height: 150 });
  expect([x + w, y + h]).toEqual([W - 22, H - 102]);
});
