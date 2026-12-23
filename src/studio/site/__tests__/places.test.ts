import { CYCLE, wallOf } from '../wall/places';

const items = (count: number, without: number[] = []) => Array.from({ length: count }, (_, id) => ({ id, picture: !without.includes(id) }));
const wall = (count: number, without?: number[]) => wallOf(items(count, without), ({ picture }) => picture);
const large = (count: number, without?: number[]) => wall(count, without).flatMap(({ large: is }, index) => (is ? [index] : []));

it('fills whole lines: two large pictures and twelve small ones are five lines of four', () => {
  expect(large(CYCLE)).toEqual([0, 11]);
  expect(CYCLE - 2 + 2 * 4).toBe(5 * 4);
  expect(large(CYCLE * 2)).toEqual([0, 11, 14, 25]);
});

it('hangs no large picture that would leave a hole', () => {
  expect(large(4)).toEqual([]);
  expect(large(5)).toEqual([0]);
  expect(large(13)).toEqual([0]);
  expect(large(CYCLE + 3)).toEqual([0, 11]);
});

it('keeps the order when every video has a picture', () => {
  const ids = wall(9).map(({ item }) => item.id);
  expect(ids).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8]);
});

it('gives the large place to the first of its group that has a picture', () => {
  expect(wall(6, [0, 1]).map(({ item }) => item.id)).toEqual([2, 0, 1, 3, 4, 5]);
  // With no picture at all, nothing moves.
  expect(wall(14, items(14).map(({ id }) => id)).map(({ item }) => item.id)).toEqual(items(14).map(({ id }) => id));
});

it('loses nobody', () => {
  const ids = wall(51, [0, 3, 9, 10, 14, 28]).map(({ item }) => item.id).sort((a, b) => a - b);
  expect(ids).toEqual(items(51).map(({ id }) => id));
});
