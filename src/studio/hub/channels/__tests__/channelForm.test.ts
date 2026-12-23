import type { Channel } from '../../../../types/channel';
import { asFormData, asHandle, asLink, bannerProblem, changesOf, EMPTY, handleFrom, problemsOf, valuesOf } from '../channelForm';

const channel = (over: object = {}) => ({ id: 1, name: 'Nina Bold', handle: 'nina_bold.base', description: '<p>Hello</p>', facebook_link: null, ...over }) as unknown as Channel;
const file = (type: string, size = 10) => { const image = new File(['x'], 'banner', { type }); Object.defineProperty(image, 'size', { value: size }); return image; };

describe('a handle', () => {
  it.each([['Nina Bold!', 'nina_bold'], ['Élodie & Co', 'elodie_co'], ['  __nina', 'nina'], ['nina.base', 'nina'], ['日本', '']])('is made from "%s" the way the server does it', (name, handle) => {
    expect(handleFrom(name)).toBe(handle);
  });
  it('can be typed with a space, which becomes an underscore', () => {
    expect(asHandle('nina ')).toBe('nina_');
    expect(asHandle('n'.repeat(40))).toHaveLength(29);
  });
});

describe('a link', () => {
  it('is completed when "https://" is missing', () => {
    expect(asLink('facebook.com/nina')).toBe('https://facebook.com/nina');
    expect(asLink('http://nina.com/a')).toBe('http://nina.com/a');
    expect(asLink('  ')).toBe('');
  });
  it('is refused when a visitor could not follow it safely', () => {
    // eslint-disable-next-line no-script-url
    for (const wrong of ['nina', 'javascript:alert(1)', 'ftp://nina.com', 'a b']) expect(asLink(wrong)).toBeNull();
  });
});

it('accepts the images the server accepts', () => {
  expect(bannerProblem(file('image/webp'))).toBeUndefined();
  expect(bannerProblem(file('image/gif'))).toMatch(/JPEG, PNG or WebP/);
  expect(bannerProblem(file('image/png', 3 * 1024 * 1024 + 1))).toMatch(/over 3 MB/);
});

describe('what is sent', () => {
  const saved = valuesOf(channel({ facebook_link: 'https://facebook.com/nina' }));
  const sent = (edits: object) => Object.fromEntries((asFormData(changesOf({ ...saved, ...edits }, saved)) as unknown as { entries: () => Iterable<[string, string]> }).entries());

  it('is only what changed', () => {
    expect(sent({})).toEqual({});
    expect(sent({ name: ' Nina  ' })).toEqual({ name: 'Nina' });
    expect(sent({ facebook_link: 'facebook.com/nina' })).toEqual({});
  });
  it('clears a field that was emptied', () => {
    expect(sent({ facebook_link: '', description: '<p></p>' })).toEqual({ facebook_link: '', description: '' });
  });
});

it('keeps the line breaks of a description that came from YouTube as plain text', () => {
  expect(valuesOf(channel({ description: 'One\n\nTwo' })).description).toBe('<p>One</p><p></p><p>Two</p>');
  expect(valuesOf(channel()).description).toBe('<p>Hello</p>');
});

it('asks for a name and a handle, and leaves a handle it could not check to the server', () => {
  expect(Object.keys(problemsOf(EMPTY, 'short'))).toEqual(['name', 'handle']);
  expect(problemsOf({ ...EMPTY, name: 'Nina' }, 'unchecked')).toEqual({});
  expect(problemsOf({ ...EMPTY, name: 'Nina', twitter_link: 'nope' }, 'taken')).toEqual({ handle: 'This handle is taken or reserved.', twitter_link: expect.any(String) });
});
