import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { applyReferralCode, rotateMyReferralCode } from '../../../api/profile';
import { getMyReferral } from '../../../api/referral';
import { Toaster } from '../../ui';
import { codeOf } from '../invite/FriendCode';
import { codeRefusal } from '../invite/codeRefusal';
import InvitePage from '../invite/InvitePage';

jest.mock('../../../api/profile', () => ({ applyReferralCode: jest.fn(), rotateMyReferralCode: jest.fn() }));
jest.mock('../../../api/referral', () => ({ getMyReferral: jest.fn() }));
const load = getMyReferral as jest.Mock;
const apply = applyReferralCode as jest.Mock;
const referral = { referral_link: 'https://base.tube/?ref=abc', stats: { pending: 0, rewarded: 0 } };

async function show() {
  render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><MemoryRouter><InvitePage /><Toaster /></MemoryRouter></QueryClientProvider>);
  await screen.findByRole('button', { name: 'Replace link' });
}
const send = async (code: string) => {
  fireEvent.change(screen.getByRole('textbox', { name: 'Code from a friend' }), { target: { value: code } });
  await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Use code' })); });
};

beforeEach(() => { jest.clearAllMocks(); load.mockResolvedValue(referral); });

it('takes the code out of a whole link', () => {
  expect(codeOf(' https://base.tube/?utm=x&ref=ab12#top ')).toBe('ab12');
  expect(codeOf(' ab12 ')).toBe('ab12');
});

it.each([
  ['Referral code not found', 'This code doesn’t exist. Check it with your friend.'],
  ['You cannot use your own referral code', 'This is your own code. Use one from someone else.'],
  ['Referral code already applied', 'Your account already used a code.'],
])('says “%s” in our words', (message, words) => {
  expect(codeRefusal({ response: { status: 400, data: { success: false, message } } })).toBe(words);
});

it('uses a friend’s code, or says why not on the field', async () => {
  await show();
  await send('');
  expect(screen.getByRole('textbox', { name: 'Code from a friend' })).toHaveAccessibleDescription('Enter a code.');
  apply.mockRejectedValueOnce({ response: { status: 404, data: { message: 'Code not found' } } });
  await send('nope');
  expect(screen.getByRole('textbox', { name: 'Code from a friend' })).toHaveAccessibleDescription(/doesn’t exist/);
  apply.mockResolvedValueOnce(undefined);
  await send('https://base.tube/?ref=good');
  expect(apply).toHaveBeenLastCalledWith('good');
  expect(await screen.findByText('Code accepted')).toBeInTheDocument();
});

it('replaces the link only after a yes', async () => {
  await show();
  fireEvent.click(screen.getByRole('button', { name: 'Replace link' }));
  const dialog = await screen.findByRole('dialog');
  expect(rotateMyReferralCode).not.toHaveBeenCalled();
  await act(async () => { fireEvent.click(within(dialog).getByRole('button', { name: 'Replace link' })); });
  expect(rotateMyReferralCode).toHaveBeenCalledTimes(1);
});

it('shows results only once there are some', async () => {
  await show();
  expect(screen.queryByText('Your invites')).not.toBeInTheDocument();
});
