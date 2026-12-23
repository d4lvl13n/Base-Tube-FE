import { fileName } from '../fileName';

it('names a file after its video, without what a disk refuses', () => {
  expect(fileName('How I built a cabin', 'png')).toBe('How I built a cabin.png');
  expect(fileName('Is 1/2 > 1/3? "Yes": maths...', 'jpg')).toBe('Is 1 2 1 3 Yes maths.jpg');
  expect(fileName('  ??? ', 'webp')).toBe('thumbnail.webp');
  expect(fileName('é'.repeat(300), 'png')).toHaveLength(104);
});
