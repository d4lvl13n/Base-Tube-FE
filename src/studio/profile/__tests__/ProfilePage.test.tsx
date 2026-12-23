import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { getMyProfile, getMyWallet, updateProfile } from '../../../api/profile';
import web3AuthApi from '../../../api/web3authapi';
import { toast, Toaster } from '../../ui';
import ProfilePage from '../account/ProfilePage';

let mockByEmail = true;
const mockSetUser = jest.fn();
jest.mock('@clerk/clerk-react', () => ({ useUser: () => ({ user: { primaryEmailAddress: { emailAddress: 'ada@example.com' } } }) }));
jest.mock('../useAccount', () => ({ useSignedInByEmail: () => mockByEmail }));
jest.mock('../../../contexts/AuthContext', () => ({ useAuth: () => ({ user: { id: 'u1' }, setUser: mockSetUser }) }));
jest.mock('../../../contexts/wallet/WalletFeature', () => ({ WalletFeature: () => null }));
jest.mock('../../../api/profile', () => ({ getMyProfile: jest.fn(), getMyWallet: jest.fn(), updateProfile: jest.fn() }));
jest.mock('../../../api/web3authapi', () => ({ __esModule: true, default: { getUsernameSuggestions: jest.fn() } }));

const account = { id: 'u1', username: 'ada', name: 'Ada', email: 'ada@example.com', profile_image_url: null, createdAt: '', updatedAt: '' };
const save = updateProfile as jest.Mock;
const sent = () => Object.fromEntries((save.mock.calls[0][0] as FormData).entries());

async function show() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(<QueryClientProvider client={client}><MemoryRouter><ProfilePage /><Toaster /></MemoryRouter></QueryClientProvider>);
  await screen.findByRole('textbox', { name: 'Username' });
}
const type = (name: string, value: string) => fireEvent.change(screen.getByRole('textbox', { name }), { target: { value } });
const press = async (name: string) => { await act(async () => { fireEvent.click(screen.getByRole('button', { name })); }); };

beforeEach(() => {
  jest.clearAllMocks();
  toast.dismiss();
  mockByEmail = true;
  (getMyProfile as jest.Mock).mockResolvedValue(account);
  (getMyWallet as jest.Mock).mockResolvedValue(null);
});

it('for an email account, edits the username here and sends to the sign-in page for the email', async () => {
  await show();
  expect(screen.queryByRole('textbox', { name: 'Email' })).not.toBeInTheDocument();
  expect(screen.getByRole('link', { name: /Email and security/ })).toHaveAttribute('href', '/profile/settings');
  expect(screen.getByRole('button', { name: 'Save profile' })).toBeDisabled();
});

it('for a wallet account, edits the name and the email too, and has no sign-in page', async () => {
  mockByEmail = false;
  (getMyProfile as jest.Mock).mockResolvedValue({ ...account, email: '0xabc@web3.user' });
  await show();
  expect(screen.getByRole('textbox', { name: 'Email' })).toHaveValue('');
  expect(screen.queryByRole('link', { name: /Email and security/ })).not.toBeInTheDocument();
  save.mockResolvedValue({ ...account, name: 'Ada L' });
  type('Name', 'Ada L');
  await press('Save profile');
  // The email nobody touched is not asked for.
  expect(sent()).toEqual({ name: 'Ada L' });
});

it('saves the new username, then has nothing left to save', async () => {
  await show();
  save.mockResolvedValue({ ...account, username: 'ada.l' });
  type('Username', 'ada.l');
  await press('Save profile');
  expect(sent()).toEqual({ username: 'ada.l' });
  expect(await screen.findByText('Profile saved')).toBeInTheDocument();
  expect(screen.getByRole('textbox', { name: 'Username' })).toHaveValue('ada.l');
  expect(screen.getByRole('button', { name: 'Save profile' })).toBeDisabled();
  expect(mockSetUser).toHaveBeenCalledWith(expect.objectContaining({ username: 'ada.l' }));
});

it('keeps what was typed when the username is taken, and says so on the field', async () => {
  await show();
  save.mockRejectedValue({ response: { status: 422, data: { error: { code: 'PROFILE_UPDATE_FAILED', message: 'Validation error' } } } });
  type('Username', 'bob');
  await press('Save profile');
  const field = screen.getByRole('textbox', { name: 'Username' });
  expect(field).toHaveValue('bob');
  expect(field).toHaveAccessibleDescription('This username is taken. Choose another one.');
  expect(field).toHaveFocus();
  await press('Discard changes');
  expect(field).toHaveValue('ada');
});

it('takes a suggested username without saving it', async () => {
  (web3AuthApi.getUsernameSuggestions as jest.Mock).mockResolvedValue({ suggestions: ['ada_one', 'ada_one', 'ada_two'] });
  await show();
  expect(web3AuthApi.getUsernameSuggestions).not.toHaveBeenCalled();
  await press('Suggest usernames');
  fireEvent.click(await screen.findByRole('button', { name: 'ada_two' }));
  expect(screen.getAllByRole('button', { name: /^ada_/ })).toHaveLength(2);
  expect(screen.getByRole('textbox', { name: 'Username' })).toHaveValue('ada_two');
  expect(save).not.toHaveBeenCalled();
});

it('shows the wallet, or the button that connects one', async () => {
  (getMyWallet as jest.Mock).mockResolvedValue({ walletAddress: '0x1234', lastLogin: null, linkedAt: '' });
  await show();
  await waitFor(() => expect(screen.getByDisplayValue('0x1234')).toBeInTheDocument());
  expect(screen.queryByRole('button', { name: 'Connect wallet' })).not.toBeInTheDocument();
});
