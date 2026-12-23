import React from 'react';
import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { useGrowthLeaderboard } from '../../../hooks/useGrowth';
import { site } from '../../copy/site';
import LeaderboardPage from '../leaderboard/LeaderboardPage';

let mockMe: string | null = null;
jest.mock('../../../hooks/useGrowth', () => ({ useGrowthLeaderboard: jest.fn() }));
jest.mock('../../../hooks/useMyId', () => ({ useMyId: () => mockMe }));

const words = site.leaderboard;
const person = (rank: number) => ({ rank, userId: `u${rank}`, username: `person${rank}`, displayName: rank === 2 ? 'Second One' : '', profileImageUrl: null, score: 10_000 - rank });
const show = (data: object) => {
  (useGrowthLeaderboard as jest.Mock).mockReturnValue({ data, isPending: false, isFetching: false, refetch: jest.fn() });
  render(<MemoryRouter><LeaderboardPage /></MemoryRouter>);
};
const board = (people: number, more = {}) => ({ visible: true, mode: 'xp', entries: Array.from({ length: people }, (_, at) => person(at + 1)), ...more });
beforeEach(() => { mockMe = null; });

it('puts three people on the podium, in their order, and the others under it', () => {
  show(board(5));
  expect(within(screen.getByRole('list', { name: words.first })).getAllByRole('listitem').map((step) => step.textContent)).toEqual([
    expect.stringContaining('person1'), expect.stringContaining('Second One'), expect.stringContaining('person3'),
  ]);
  expect(within(screen.getByRole('list', { name: words.others })).getAllByRole('listitem')).toHaveLength(2);
  expect(screen.getByText('9,999 points')).toBeInTheDocument();
});

it('marks the place of the person, and nobody else', () => {
  mockMe = 'u4';
  show(board(5));
  expect(screen.getAllByText(words.you)).toHaveLength(1);
  expect(screen.getByText(words.you).closest('li')).toHaveTextContent('person4');
});

it('stands with fewer than three people', () => {
  show(board(1));
  expect(screen.getAllByRole('listitem')).toHaveLength(1);
  expect(screen.queryByRole('list', { name: words.others })).not.toBeInTheDocument();
});

it.each([[{ ...board(3), visible: false }, words.hidden], [board(0), words.none]])('says why it is empty', (data, said) => {
  show(data);
  expect(screen.getByText(said)).toBeInTheDocument();
});
