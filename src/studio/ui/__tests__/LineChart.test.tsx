import React from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { countTicks, LineChart } from '../LineChart';

it.each([[0, [0]], [1, [0, 1]], [3, [0, 1, 2, 3]], [7, [0, 2, 4, 6, 8]], [1204, [0, 500, 1000, 1500]]])('counts up to %i in whole round steps', (max, ticks) => {
  expect(countTicks(max as number)).toEqual(ticks);
});

const points = [{ key: 'a', label: 'Dec 21', value: 3 }, { key: 'b', label: 'Dec 22', value: 0 }, { key: 'c', label: 'Dec 23', value: 12 }];

it('is read without a mouse: as a table, and point by point with the arrow keys', () => {
  render(<LineChart name="Views per day" keyName="Day" points={points} describe={(value) => `${value} views`} />);
  expect(within(screen.getByRole('table')).getAllByRole('row').map((row) => row.textContent)).toEqual(['DayViews per day', 'Dec 213 views', 'Dec 220 views', 'Dec 2312 views']);
  const chart = screen.getByRole('group', { name: 'Views per day' });
  fireEvent.keyDown(chart, { key: 'ArrowLeft' });
  expect(screen.getByRole('status')).toHaveTextContent('Dec 22, 0 views');
  fireEvent.keyDown(chart, { key: 'End' });
  expect(screen.getByRole('status')).toHaveTextContent('Dec 23, 12 views');
});

it('names only some of many points under the axis, from the latest back, and still reads them all', () => {
  const many = Array.from({ length: 31 }, (_, day) => ({ key: String(day), label: `Day ${day}, 2026`, tick: `D${day}`, value: day }));
  render(<LineChart name="Views per day" keyName="Day" points={many} describe={(value) => `${value} views`} />);
  expect(many.filter(({ tick }) => screen.queryByText(tick)).map(({ tick }) => tick)).toEqual(['D2', 'D6', 'D10', 'D14', 'D18', 'D22', 'D26', 'D30']);
  expect(within(screen.getByRole('table')).getAllByRole('row')).toHaveLength(32);
  fireEvent.keyDown(screen.getByRole('group', { name: 'Views per day' }), { key: 'Home' });
  expect(screen.getByRole('status')).toHaveTextContent('Day 0, 2026, 0 views');
});
