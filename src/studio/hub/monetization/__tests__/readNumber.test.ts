import { amountText, readAmount, readWhole, wholeText } from '../readNumber';

it('reads a whole number however it is written, never 5 for five thousand', () => {
  expect(['5000', '5,000', '5 000', '5.000'].map(readWhole)).toEqual([5000, 5000, 5000, 5000]);
  expect(readWhole('')).toBe(0);
  expect(wholeText('12a')).toBe('12');
});

it('reads an amount with a dot or a comma', () => {
  expect(['12.50', '12,50', '12,5'].map(readAmount)).toEqual([12.5, 12.5, 12.5]);
  expect(['1,000', '1,000.50', '1,000,000'].map(readAmount)).toEqual([1000, 1000.5, 1000000]);
  expect(['', '.', '1.2.3'].map(readAmount)).toEqual([0, 0, 0]);
  expect(amountText('€12.50')).toBe('12.50');
});
