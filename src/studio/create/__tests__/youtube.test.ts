import { youtubeLink } from '../youtube';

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
