import { isTieredForm, transformFormToApiFormat, validVideoRows, videoIdOf, watchAddress, type PassForm } from '../types';

const base: PassForm = {
  title: 'T',
  price_cents: 700,
  currency: 'EUR',
  supply_cap: 400,
  max_per_buyer: 10,
  src_urls: [{ value: 'https://youtu.be/abcdefghijk' }],
};

describe('the request that creates a pass', () => {
  it('one price: no grid in the request', () => {
    const request = transformFormToApiFormat({ ...base, pricing_mode: 'single', price_tiers: [{ size: 200, priceCents: 500 }, { size: 200, priceCents: 900 }] });
    expect(request).not.toHaveProperty('price_tiers');
    expect(request.price_cents).toBe(700);
  });

  it('price rises by tiers: the grid is sent and price_cents is its first price', () => {
    const grid = [{ size: 200, priceCents: 500 }, { size: 200, priceCents: 900 }];
    const request = transformFormToApiFormat({ ...base, pricing_mode: 'tiered', price_tiers: grid });
    expect(request).toMatchObject({ price_tiers: grid, price_cents: 500, supply_cap: 400 });
  });

  it('tiered with fewer than two tiers is not a grid', () => {
    expect(isTieredForm({ pricing_mode: 'tiered', price_tiers: [{ size: 400, priceCents: 500 }] })).toBe(false);
    expect(isTieredForm({ pricing_mode: 'tiered', price_tiers: undefined })).toBe(false);
  });

  it('keeps the videos in their order, and names the only one as the source', () => {
    const [first, second] = [{ value: watchAddress('aaaaaaaaaaa'), title: 'A', duration: 60 }, { value: watchAddress('bbbbbbbbbbb'), title: 'B' }];
    expect(transformFormToApiFormat({ ...base, src_urls: [first] })).toMatchObject({ src_url: first.value, videos: [{ src_url: first.value, title: 'A', duration: 60 }] });
    const several = transformFormToApiFormat({ ...base, src_urls: [second, first] });
    expect(several).not.toHaveProperty('src_url');
    expect(several.videos!.map((video) => video.title)).toEqual(['B', 'A']);
  });

  it('sends the description of a video only when one was written', () => {
    const { videos } = transformFormToApiFormat({ ...base, src_urls: [{ value: watchAddress('aaaaaaaaaaa'), description: ' The basics ' }, { value: watchAddress('bbbbbbbbbbb'), description: '  ' }] });
    expect(videos![0].description).toBe('The basics');
    expect(videos![1]).not.toHaveProperty('description');
  });
});

describe('a video link', () => {
  it.each([
    'https://www.youtube.com/watch?v=abcdefghijk',
    'youtube.com/watch?list=PL1&v=abcdefghijk&t=10s',
    'https://m.youtube.com/watch?v=abcdefghijk',
    'https://youtu.be/abcdefghijk?si=xyz',
    'https://www.youtube.com/shorts/abcdefghijk',
    ' https://youtube.com/live/abcdefghijk ',
  ])('%s gives its video', (link) => expect(videoIdOf(link)).toBe('abcdefghijk'));

  it.each(['https://vimeo.com/123456', 'https://youtube.com/@channel', 'https://youtu.be/short', 'https://evil.example/youtube.com/watch?v=abcdefghijk', ''])('%s gives none', (link) => {
    expect(videoIdOf(link)).toBeNull();
  });

  it('rows without a YouTube link are left out', () => {
    expect(validVideoRows([{ value: 'x' }, { value: watchAddress('abcdefghijk') }])).toHaveLength(1);
    expect(validVideoRows(undefined)).toEqual([]);
  });
});
