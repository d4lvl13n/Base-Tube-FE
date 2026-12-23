import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { useVideoSearch } from '../../../hooks/useSearch';
import { useSearchSuggest } from '../../../hooks/useSearchSuggest';
import { site } from '../../copy/site';
import SearchPage from '../search/SearchPage';

jest.mock('../../../hooks/useSearch', () => ({ SEARCH_PAGE_SIZE: 20, useVideoSearch: jest.fn() }));
jest.mock('../../../hooks/useSearchSuggest', () => ({ useSearchSuggest: jest.fn() }));

const words = site.search;
const search = useVideoSearch as jest.Mock;
const suggest = useSearchSuggest as jest.Mock;
const video = (id: number, title = `Video ${id}`) => ({ id, title, thumbnail_url: '', duration: 60, views_count: 3, createdAt: '2020-01-01T00:00:00Z', channel: { id: 8, name: 'Retro Lab', handle: 'retro', channel_image_url: null } });
const answer = (data: unknown[], more = {}) => ({ data: { pages: [{ data, facets: null, ...more }] }, isPending: false, isFetching: false, hasNextPage: false, refetch: jest.fn(), fetchNextPage: jest.fn() });

beforeEach(() => {
  window.scrollTo = jest.fn();
  search.mockReturnValue(answer([video(1), video(2)]));
  suggest.mockReturnValue({ suggestions: { titles: [], channels: [] } });
});
const Address = () => { const { pathname, search: asked } = useLocation(); return <output>{pathname + asked}</output>; };
const visit = (address: string) => render(<QueryClientProvider client={new QueryClient()}><MemoryRouter initialEntries={[address]}><SearchPage /><Address /></MemoryRouter></QueryClientProvider>);
const tabs = () => screen.getAllByRole('tab').map((tab) => tab.textContent);

it('writes the searched words as the title, ready to be corrected', () => {
  visit('/search?query=mario');
  const field = screen.getByRole('combobox', { name: words.label });
  expect(field).toHaveValue('mario');
  fireEvent.focus(field);
  fireEvent.change(field, { target: { value: 'zelda' } });
  fireEvent.keyDown(field, { key: 'Enter' });
  expect(screen.getByText('/search?query=zelda')).toBeInTheDocument();
});

it('has no best match without words, and starts with the newest', () => {
  visit('/search');
  expect(tabs()).toEqual([words.sorts.newest, words.sorts.views, words.sorts.trending]);
  expect(screen.getByRole('tab', { selected: true })).toHaveTextContent(words.sorts.newest);
});

it('names the channels that carry the words', () => {
  suggest.mockReturnValue({ suggestions: { titles: [], channels: [{ id: 8, name: 'Retro Lab', handle: 'retro' }] } });
  visit('/search?query=retro');
  const channels = screen.getByRole('list', { name: words.channels });
  expect(channels).toHaveTextContent('Retro Lab');
  expect(channels.querySelector('a')).toHaveAttribute('href', '/channel/retro');
});

it('narrows by length in the address, and says how many filters are on', async () => {
  visit('/search?query=mario');
  fireEvent.click(screen.getByRole('button', { name: words.filters }));
  fireEvent.click(await screen.findByRole('combobox', { name: words.length }));
  fireEvent.click(screen.getByRole('option', { name: words.lengths.short }));
  expect(screen.getByText('/search?query=mario&duration=short')).toBeInTheDocument();
  await waitFor(() => expect(screen.getByRole('button', { name: words.filtersChosen(1), hidden: true })).toBeInTheDocument());
});

it('takes the filters off when they leave nothing', () => {
  search.mockReturnValue(answer([]));
  visit('/search?query=mario&duration=long');
  fireEvent.click(screen.getByRole('button', { name: words.clear }));
  expect(screen.getByText('/search?query=mario')).toBeInTheDocument();
});

it('offers the closest title when the words find nothing, without an order to choose', () => {
  search.mockReturnValue(answer([]));
  suggest.mockReturnValue({ suggestions: { titles: ['Super Mario'], channels: [] } });
  visit('/search?query=supr');
  expect(screen.queryByRole('tab')).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: words.didYouMean('Super Mario') }));
  expect(screen.getByText('/search?query=Super+Mario')).toBeInTheDocument();
});
