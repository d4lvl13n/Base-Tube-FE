import { brokenYoutubeLink, youtubeLink } from '../youtube';

const id = 'dQw4w9WgXcQ';

it.each([
  ['https://youtu.be/' + id, true, ''],
  ['YouTube secrets https://youtu.be/' + id, false, 'YouTube secrets'],
  ['Remake https://www.youtube.com/watch?v=' + id + '&t=3s with a dog', false, 'Remake with a dog'],
])('reads the address in "%s" and leaves the words', (value, alone, words) => {
  expect(youtubeLink(value)).toEqual({ id, alone, words });
});

it('finds no address in a title about YouTube', () => {
  expect(youtubeLink('How YouTube pays creators')).toBeNull();
});

it.each([
  'https://www.youtube.com/watch?v=',
  'youtube.com/watch?v=abc',
  'https://youtu.be/',
  'https://www.youtube.com/@channel',
  'Remake https://www.youtube.com/shorts/abc with a dog',
])('knows that "%s" leads to no video', (value) => expect(brokenYoutubeLink(value)).toBe(true));

it.each([
  '', 'How YouTube pays creators', 'I tried youtube.com for 30 days', 'https://youtu.be/' + id, 'Remake https://www.youtube.com/watch?v=' + id,
])('leaves "%s" alone', (value) => expect(brokenYoutubeLink(value)).toBe(false));
