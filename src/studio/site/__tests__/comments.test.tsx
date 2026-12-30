import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { CommentSection } from '../watch/comments/CommentSection';

// The comments of a public video share their card with the messages of a pass: they keep their own words and rules.
const mockCalls: unknown[][] = [];
const mockComment = (id: number, who: string, content: string, over: object = {}) => ({ id, user_id: who, content, createdAt: '2026-12-30T10:00:00Z', isPinned: false, commenter: { id: who, username: who }, ...over });
jest.mock('../../../api/comment', () => {
  const record = (name: string) => async (...args: unknown[]) => { mockCalls.push([name, ...args]); return {}; };
  return {
    getVideoComments: async () => ({ comments: [mockComment(1, 'me', 'My comment', { isPinned: true }), mockComment(2, 'leo', 'An answer', { parent_id: 1 }), mockComment(3, 'leo', 'To the answer', { parent_id: 2 })], currentPage: 1, totalPages: 1, totalComments: 3 }),
    addComment: record('add'), editComment: record('edit'), deleteComment: record('delete'), pinComment: record('pin'), unpinComment: record('unpin'), reportComment: record('report'),
  };
});
jest.mock('../../../api/profile', () => ({ getMyProfile: async () => ({ username: 'me' }) }));
jest.mock('@clerk/clerk-react', () => ({ useAuth: () => ({ isLoaded: true, isSignedIn: true }), useUser: () => ({ isLoaded: true, user: { id: 'me' } }) }));
jest.mock('../../../contexts/AuthContext', () => ({ useAuth: () => ({ isAuthenticated: false, isRestoring: false, user: null }) }));

const show = async (owner: boolean) => { render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><MemoryRouter><CommentSection videoId="42" owner={owner} /></MemoryRouter></QueryClientProvider>); await screen.findByText('My comment'); };
const menu = async (name: string) => { fireEvent.keyDown(screen.getByRole('button', { name: `More for the comment by ${name}` }), { key: 'Enter' }); return (await screen.findAllByRole('menuitem')).map(({ textContent }) => textContent); };
beforeEach(() => { mockCalls.length = 0; });

it('folds every answer, and says who each one answers', async () => {
  await show(false);
  expect(screen.getByText('Pinned')).toBeInTheDocument();
  expect(screen.queryByText('An answer')).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Show 2 replies' }));
  expect(screen.getByText('An answer')).toBeInTheDocument();
  expect(screen.getByText('@leo')).toBeInTheDocument();
});

it('lets the author edit and delete, and the owner of the video unpin', async () => {
  await show(true);
  expect(await menu('me')).toEqual(['Unpin', 'Edit your comment', 'Delete']);
  fireEvent.click(screen.getByRole('menuitem', { name: 'Edit your comment' }));
  fireEvent.change(await screen.findByRole('textbox', { name: 'Edit your comment' }), { target: { value: 'Better' } });
  await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Save comment' })); });
  expect(mockCalls).toContainEqual(['edit', 1, 'Better']);
});

it('answers a comment under it', async () => {
  await show(false);
  fireEvent.click(screen.getByRole('button', { name: 'Reply to me' }));
  fireEvent.change(screen.getByRole('textbox', { name: 'Reply to me' }), { target: { value: 'Thanks' } });
  await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Reply' })); });
  expect(mockCalls).toContainEqual(['add', 42, 'Thanks', 1]);
  expect(await screen.findByText('An answer')).toBeInTheDocument();
});
