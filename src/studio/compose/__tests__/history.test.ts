import { historyReducer, type History } from '../useHistory';

it('changes every step at once and adds none', () => {
  const state: History<number> = { past: [1, 2], now: 3, future: [4], at: 0 };
  expect(historyReducer(state, { type: 'amend', change: (value) => value * 10 })).toEqual({ past: [10, 20], now: 30, future: [40], at: 0 });
});
