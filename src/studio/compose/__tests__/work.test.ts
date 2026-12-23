import { emptyDesign, photo, type Design } from '../../../types/studioComposition';
import { firstEmpty, isComplete, layersOf, parseSeconds, presentLayer, roomFrom, swapped, threeLabel, variantsFor, withImages } from '../model';
import { clearRecovery, isDesign, loadRecovery, saveRecovery } from '../recovery';
import { historyReducer, type History } from '../useHistory';

jest.mock('../../../api/thumbnailStudio', () => ({ studioError: (error: Error) => ({ message: error.message }) }));
const blank = emptyDesign();
const DAY = 24 * 60 * 60 * 1000;

describe('undo', () => {
  const start: History<number> = { past: [], now: 0, future: [], at: 0 };
  const set = (state: History<number>, value: number, at: number, tag?: string) => historyReducer(state, { type: 'set', next: () => value, tag, at });
  it('takes one drag back at once, and one slider until it pauses', () => {
    const dragged = set(set(set(start, 1, 0, 'drag:1'), 2, 5000, 'drag:1'), 3, 9000, 'drag:1');
    expect(historyReducer(dragged, { type: 'undo' }).now).toBe(0);
    const slid = set(set(set(start, 1, 0, 'zoom'), 2, 300, 'zoom'), 3, 3000, 'zoom');
    expect(historyReducer(slid, { type: 'undo' }).now).toBe(2);
  });
  it('brings a step back, until something new replaces it', () => {
    const undone = historyReducer(set(set(start, 1, 0), 2, 10), { type: 'undo' });
    expect(historyReducer(undone, { type: 'redo' }).now).toBe(2);
    expect(historyReducer(set(undone, 5, 20), { type: 'redo' }).now).toBe(5);
    expect(set(start, 0, 5)).toBe(start);
  });
});

describe('recovery', () => {
  const design: Design = { ...blank, a: photo('one') };
  const work = { design, name: 'My video', template: '' };
  beforeEach(() => localStorage.clear());
  it('gives the work back to the same account and page, for a day', () => {
    saveRecovery('clerk:1', undefined, work, 1000);
    expect(loadRecovery('clerk:1', undefined, 1000 + DAY - 1)).toMatchObject({ design, name: 'My video' });
    expect(loadRecovery('clerk:2', undefined, 2000)).toBeNull();
    expect(loadRecovery('clerk:1', 'another-version', 2000)).toBeNull();
    expect(loadRecovery('clerk:1', undefined, 1000 + DAY)).toBeNull();
    expect(localStorage).toHaveLength(0);
  });
  it('keeps the work of each page apart', () => {
    saveRecovery('clerk:1', undefined, work);
    saveRecovery('clerk:1', 'saved-version', { ...work, name: 'Another' });
    clearRecovery('clerk:1', 'saved-version');
    expect(loadRecovery('clerk:1', undefined)).toMatchObject({ name: 'My video' });
  });
  it('ignores a design it cannot draw', () => {
    expect(isDesign(design)).toBe(true);
    for (const broken of [null, 'text', {}, { ...design, layout: 'spiral' }, { ...design, a: { assetId: 'one' } }, { ...design, title: { text: 'x' } }, { ...design, logo: {} }]) expect(isDesign(broken)).toBe(false);
    localStorage.setItem('thumbnail-studio:compose:v1:clerk:1:new', '{oops');
    expect(loadRecovery('clerk:1', undefined)).toBeNull();
  });
  it('is gone once cleared', () => {
    saveRecovery('clerk:1', undefined, work);
    clearRecovery('clerk:1', undefined);
    expect(loadRecovery('clerk:1', undefined)).toBeNull();
  });
});

describe('the design', () => {
  const grid: Design = { ...blank, layout: 'grid' };
  it('takes the layout that holds all the frames picked in a video', () => {
    expect(withImages(blank, 'a', ['one', 'two', 'three'])).toMatchObject({ layout: 'triptych', c: { assetId: 'three' } });
    expect(withImages({ ...blank, layout: 'single' }, 'a', ['one', 'two']).layout).toBe('diagonal');
    expect(withImages(blank, 'b', ['one', 'two', 'three'])).toMatchObject({ layout: 'grid', d: { assetId: 'three' } });
    expect(withImages({ ...blank, layout: 'inset' }, 'a', ['one', 'two']).layout).toBe('inset');
  });
  it('fills the frames in order from the chosen one, and never past the last', () => {
    expect(roomFrom(grid, 'c')).toBe(2);
    expect(roomFrom(grid, 'logo')).toBe(1);
    const filled = withImages(grid, 'c', ['one', 'two', 'three']);
    expect([filled.c?.assetId, filled.d?.assetId]).toEqual(['one', 'two']);
    expect(firstEmpty(filled)).toBe('a');
    expect(isComplete(filled)).toBe(false);
    expect(isComplete(withImages(filled, 'a', ['three', 'four']))).toBe(true);
  });
  it('keeps the framing of a replaced image, and swaps it with its image', () => {
    const zoomed: Design = { ...blank, a: { ...photo('one'), zoom: 2 }, b: photo('two') };
    expect(withImages(zoomed, 'a', ['new']).a).toMatchObject({ assetId: 'new', zoom: 2 });
    expect(swapped(zoomed)).toMatchObject({ a: { assetId: 'two', zoom: 1 }, b: { assetId: 'one', zoom: 2 } });
  });
  it('lists only what is on the thumbnail, and falls back to the first image', () => {
    expect(layersOf(blank, 'a')).toEqual(['divider', 'a', 'b']);
    expect(layersOf(blank, 'text')[0]).toBe('text');
    expect(presentLayer({ ...blank, layout: 'single' }, 'b')).toBe('a');
    expect(presentLayer(blank, 'logo')).toBe('a');
  });
  it('reads the times of video frames', () => {
    expect(parseSeconds('10, 4.5', 2)).toEqual([10, 4.5]);
    for (const wrong of ['', '1,', 'ten', '-4', '1,2,3']) expect(parseSeconds(wrong, 2)).toBeNull();
  });
  it('keeps the text placed by hand in the first of three versions, and leaves its row out of the others', () => {
    const place = { x: 300, y: 120 };
    const variants = variantsFor({ ...grid, title: { ...grid.title, text: 'Hi', position: 'bottom', place } })!;
    expect(variants[0].title).toMatchObject({ place });
    expect(variants.slice(1)).toEqual([{ title: { position: 'bottom' } }, { title: { position: 'middle' } }]);
  });
  it('says what three saved versions differ by', () => {
    expect(threeLabel(blank)).toBe('Save in 3 layouts');
    expect(threeLabel({ ...grid, title: { ...grid.title, text: 'Hi' } })).toBe('Save with 3 text positions');
    expect(threeLabel({ ...grid, title: { ...grid.title, text: '', badge: '' } })).toBe('Save with 3 splits');
  });
});
