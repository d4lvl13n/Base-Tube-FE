import React from 'react';
import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../../contexts/AuthContext';
import { watch } from '../../studio/copy/watch';
import { CommentSection } from '../../studio/site/watch/comments/CommentSection';

let mockClerkUser: { id: string; username: string; imageUrl: string } | null = null;
jest.mock('@clerk/clerk-react', () => ({
  useAuth: () => ({ isLoaded: true, isSignedIn: Boolean(mockClerkUser) }),
  useUser: () => ({ isLoaded: true, user: mockClerkUser }),
}));
// A public video has no wallet provider. Consumers must use the shared session.
jest.mock('../useWeb3Auth', () => ({ useWeb3Auth: () => { throw new Error('Unexpected standalone wallet session'); } }));
jest.mock('../../api/comment', () => ({ getVideoComments: () => Promise.resolve({ comments: [], currentPage: 1, totalPages: 1, totalComments: 0 }) }));
jest.mock('../../api/profile', () => ({ getMyProfile: () => Promise.resolve({ username: 'Creator', profile_image_url: null }) }));

function page() {
  return render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })}><AuthProvider><MemoryRouter><CommentSection videoId="42" owner={false} /></MemoryRouter></AuthProvider></QueryClientProvider>);
}
beforeEach(() => {
  localStorage.clear();
  mockClerkUser = null;
});

it('offers a visitor to sign in, without mounting a standalone wallet session', async () => {
  page();
  expect(await screen.findByRole('button', { name: watch.comments.signIn })).toBeInTheDocument();
  expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
});

it('lets a person signed in by email write, without wallet providers', async () => {
  mockClerkUser = { id: 'clerk-A', username: 'Creator', imageUrl: '/avatar.png' };
  page();
  expect(await screen.findByRole('textbox', { name: watch.comments.add })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: watch.comments.signIn })).not.toBeInTheDocument();
});
