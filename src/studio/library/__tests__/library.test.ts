import { studioProject } from '../../../tests/fixtures/studio';
import type { StudioProjectSummary } from '../../../types/thumbnailStudio';
import { filterImages, type ImageFilter, imageShape, type LibraryImage, needsEveryImage } from '../images';
import { projectState } from '../projectState';
import { networkLink, shareLink } from '../shareLink';

const image = (id: number, extra: Partial<LibraryImage>) => ({ id, prompt: '', title: null, size: '1536x864', ...extra }) as LibraryImage;
const everything: ImageFilter = { search: '', format: 'all', order: 'newest' };

describe('images', () => {
  it('knows a Short from its size, in pixels or in words', () => {
    expect(['1536x864', '1024 x 1024', '864x1536', 'short', 'landscape', '', undefined].map(imageShape)).toEqual(['landscape', 'landscape', 'portrait', 'portrait', 'landscape', 'landscape', 'landscape']);
  });
  it('finds an image by any word of its title or of what the creator typed, never by the instruction sent to the model', () => {
    const images = [
      image(4, { title: 'Desert Island', studio: true, prompt: 'Preserve identity on the beach' }),
      image(3, { prompt: 'A neon city at night' }),
      image(2, { prompt: 'Apply the requested image changes. Neon.' }),
      image(1, { title: 'Pasta', size: '864x1536' }),
    ];
    const found = (filter: Partial<ImageFilter>) => filterImages(images, { ...everything, ...filter }).map(({ id }) => id);
    expect(found({ search: ' island  desert ' })).toEqual([4]);
    expect(found({ search: 'beach' })).toEqual([]);
    expect(found({ search: 'NEON' })).toEqual([3]);
    expect(found({ format: 'short' })).toEqual([1]);
    expect(found({ format: 'video', order: 'oldest' })).toEqual([2, 3, 4]);
  });
  it('reads every page only when the answer depends on it', () => {
    expect(needsEveryImage(everything)).toBe(false);
    expect(needsEveryImage({ ...everything, search: '  ' })).toBe(false);
    expect([{ search: 'a' }, { format: 'short' as const }, { order: 'oldest' as const }].map((part) => needsEveryImage({ ...everything, ...part }))).toEqual([true, true, true]);
  });
});

describe('projectState', () => {
  const version = { id: 'v' } as StudioProjectSummary['latestVersion'];
  const label = (extra: object) => projectState(studioProject(extra) as StudioProjectSummary)?.label ?? null;
  it('speaks only when something needs attention', () => {
    expect(label({ selectedVersion: version, latestVersion: version })).toBeNull();
    expect(label({ selectedVersion: null, latestVersion: version })).toBe('Ready to choose');
    expect(label({ work: { state: 'queued', activeCount: 1 } })).toBe('Waiting');
    expect(label({ work: { state: 'running', activeCount: 1 } })).toBe('Creating');
    expect(label({ work: { state: 'failed', activeCount: 0 }, latestVersion: version, selectedVersion: null })).toBe('Failed');
  });
});

describe('shareLink', () => {
  const link = (id: string | number, shareUrl?: string | null) => shareLink({ id, shareUrl }, 'https://base.tube');
  it('always leads to a page of this site, never to the file', () => {
    expect(link(7, 'https://old.example/t/abc?x=1#y')).toBe('https://base.tube/t/abc?x=1#y');
    expect(link(7, '/t/abc')).toBe('https://base.tube/t/abc');
    expect(link(7, ' abc_1-2 ')).toBe('https://base.tube/t/abc_1-2');
    expect(link(7, 'https://cdn.example/a.PNG?sig=1')).toBe('https://base.tube/thumbnail-gallery?thumbnail=7');
    expect(link(7, 'https://link.storjshare.io/s/abc/file')).toBe('https://base.tube/thumbnail-gallery?thumbnail=7');
    expect(link(7, null)).toBe('https://base.tube/thumbnail-gallery?thumbnail=7');
    expect(link('concept-1')).toBe('https://base.tube/ai-thumbnails/generate');
  });
  it('hands the link to each network', () => {
    const url = 'https://base.tube/t/a?b=c&d=e';
    (['X', 'Facebook', 'LinkedIn', 'WhatsApp', 'email'] as const).forEach((network) => expect(networkLink(network, url)).toContain(encodeURIComponent(url)));
  });
});
