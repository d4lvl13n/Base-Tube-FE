import { isValidYouTubeUrl } from '../../../api/ctr';
import type { AuditHistoryItem, ChannelAuditSummary } from '../../../types/ctr';
import type { StudioAuditSummary } from '../../../types/thumbnailStudio';
import { readFile, readLink } from '../source';
import { mergeAudits } from '../useAuditHistory';
import { categoryName, pairFixes, readScore } from '../verdict';


it.each([
  'https://www.youtube.com/watch?v=dQw4w9WgXcQ', 'youtube.com/watch?list=PL1&v=dQw4w9WgXcQ&t=3', 'https://youtu.be/dQw4w9WgXcQ?si=x',
  'https://www.youtube.com/shorts/dQw4w9WgXcQ', 'https://m.youtube.com/live/dQw4w9WgXcQ',
])('reads the video of %s, and sends a link the server accepts', (link) => {
  const reading = readLink(link);
  expect(reading).toMatchObject({ source: { kind: 'youtube', videoId: 'dQw4w9WgXcQ' } });
  expect(isValidYouTubeUrl((reading as { source: { url: string } }).source.url)).toBe(true);
});

it('reads an image address, and refuses what is neither', () => {
  expect(readLink(' https://cdn.example/a.jpg ')).toEqual({ source: { kind: 'image', url: 'https://cdn.example/a.jpg' } });
  expect(readLink('hello')).toHaveProperty('error');
  // eslint-disable-next-line no-script-url -- the refusal is what is tested
  expect(readLink('javascript:alert(1)')).toHaveProperty('error');
  expect(readLink('https://www.youtube.com/@channel')).toHaveProperty('error');
});

it('keeps the file limits: JPEG, PNG or WebP, 10 MB', () => {
  const file = (type: string, size: number) => { const made = new File(['x'], 'a', { type }); Object.defineProperty(made, 'size', { value: size }); return made; };
  expect(readFile(file('image/png', 10 * 1024 * 1024))).toHaveProperty('source');
  expect(readFile(file('image/png', 10 * 1024 * 1024 + 1))).toHaveProperty('error');
  expect(readFile(file('application/pdf', 10))).toHaveProperty('error');
});

it('a score reads the same whether the server sends a number or a text', () => {
  expect(readScore('7.5')).toMatchObject({ text: '7.5', word: 'Good', tone: 'success' });
  expect(readScore(8)).toMatchObject({ text: '8.0', word: 'Excellent' });
  expect(readScore(5)).toMatchObject({ word: 'Average', tone: 'warning' });
  expect(readScore(4.9)).toMatchObject({ tone: 'danger' });
});

it('puts a problem under the fix that speaks of it, once, and gives back the others', () => {
  expect(pairFixes(['Make the headline larger.', 'Remove the logo.'], ['The headline is small.', 'The colours are dull.'])).toEqual({
    fixes: [{ text: 'Make the headline larger.', why: 'The headline is small.' }, { text: 'Remove the logo.' }],
    problems: ['The colours are dull.'],
  });
});

it('says no category rather than a placeholder', () => {
  expect(categoryName('gaming')).toBe('Gaming');
  expect(categoryName('auto')).toBe('');
  expect(categoryName(undefined)).toBe('');
});

describe('mergeAudits', () => {
  const thumbnail = (id: number, createdAt: string) => ({ id, createdAt, overallScore: 6, detectedNiche: 'tech' }) as AuditHistoryItem;
  const channel = (id: number, createdAt: string) => ({ id, createdAt, channelTitle: 'C', niche: 'tech' }) as ChannelAuditSummary;
  const ids = (hasMore: boolean) => mergeAudits([thumbnail(1, '2026-03-03'), thumbnail(2, '2026-03-01')], [channel(8, '2026-03-02'), channel(9, '2026-02-01')], hasMore).map((row) => row.item.id);
  it('lists both kinds, newest first', () => expect(ids(false)).toEqual([1, 8, 2, 9]));
  it('holds back a channel audit older than the last page read', () => expect(ids(true)).toEqual([1, 8, 2]));
  it('lists the audits of projects with the others, and waits for their next page too', () => {
    const inProject = { id: 'p1', createdAt: '2026-03-02T12:00:00Z' } as StudioAuditSummary;
    const read = (more: boolean) => mergeAudits([thumbnail(1, '2026-03-03'), thumbnail(2, '2026-03-01')], [channel(8, '2026-03-02')], false, [inProject], more).map((row) => row.item.id);
    expect(read(false)).toEqual([1, 'p1', 8, 2]);
    expect(read(true)).toEqual([1, 'p1']);
  });
  it('shows channel audits when there is no thumbnail audit', () => expect(mergeAudits([], [channel(8, '2026-03-02')], false)).toHaveLength(1));
});
