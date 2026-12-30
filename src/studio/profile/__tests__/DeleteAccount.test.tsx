import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import api from '../../../api';
import { DeleteAccount } from '../account/DeleteAccount';

const mockSignOut = jest.fn();
jest.mock('../../../api', () => ({ __esModule: true, default: { delete: jest.fn() } }));
jest.mock('@clerk/clerk-react', () => ({
  useClerk: () => ({ signOut: mockSignOut, session: { getToken: async () => 'token' } }),
  useReverification: (fetcher: () => Promise<unknown>) => fetcher,
}));
jest.mock('@clerk/clerk-react/errors', () => ({ isReverificationCancelledError: () => false }));

const remove = api.delete as jest.Mock;
const confirm = async () => {
  render(<QueryClientProvider client={new QueryClient()}><MemoryRouter><DeleteAccount /></MemoryRouter></QueryClientProvider>);
  fireEvent.click(screen.getByRole('button', { name: 'Delete account' }));
  const dialog = within(await screen.findByRole('dialog'));
  expect(dialog.getByRole('button', { name: 'Delete account' })).toBeDisabled();
  fireEvent.change(dialog.getByRole('textbox'), { target: { value: 'delete' } });
  fireEvent.click(dialog.getByRole('button', { name: 'Delete account' }));
};

beforeEach(() => { jest.resetAllMocks(); mockSignOut.mockResolvedValue(undefined); });

it('asks our server, then signs the person out', async () => {
  remove.mockResolvedValue({ data: { success: true } });
  await confirm();
  await waitFor(() => expect(mockSignOut).toHaveBeenCalled());
  expect(remove).toHaveBeenCalledWith('/api/v1/profile');
});

it('stays signed in when Clerk still asks who is there: nothing was erased', async () => {
  remove.mockResolvedValue({ data: { clerk_error: { type: 'forbidden', reason: 'reverification-error' } } });
  await confirm();
  expect(await screen.findByRole('alert')).toBeInTheDocument();
  expect(mockSignOut).not.toHaveBeenCalled();
});

it('says in plain words why an account with pass holders stays, and keeps the person signed in', async () => {
  remove.mockRejectedValue({ response: { status: 409, data: { success: false, error: { code: 'ACCOUNT_HAS_PASS_HOLDERS', message: 'server text' } } } });
  await confirm();
  expect(await screen.findByRole('alert')).toHaveTextContent('Customers hold your passes or are buying one, so your account can’t be deleted here. Write to hello@base.tube.');
  expect(mockSignOut).not.toHaveBeenCalled();
});
