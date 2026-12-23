import { fileName, sentFileName } from '../fileName';

it('names a file after its video, without what a disk refuses', () => {
  expect(fileName('How I built a cabin', 'png')).toBe('How I built a cabin.png');
  expect(fileName('Is 1/2 > 1/3? "Yes": maths...', 'jpg')).toBe('Is 1 2 1 3 Yes maths.jpg');
  expect(fileName('  ??? ', 'webp')).toBe('thumbnail.webp');
  expect(fileName('é'.repeat(300), 'png')).toHaveLength(104);
  expect(fileName('How I built a cabin', 'png', 'thumbnail', 'image 12')).toBe('How I built a cabin, image 12.png');
});

it('reads the name the server gave, accents included', () => {
  expect(sentFileName({ 'content-disposition': 'attachment; filename="Ete, thumbnail 2.png"; filename*=UTF-8\'\'%C3%89t%C3%A9%2C%20thumbnail%202.png' })).toBe('Été, thumbnail 2.png');
  expect(sentFileName({ 'content-disposition': 'attachment; filename="Cabin, thumbnail 2.jpg"' })).toBe('Cabin, thumbnail 2.jpg');
  expect(sentFileName({})).toBeNull();
  expect(sentFileName(undefined)).toBeNull();
});
