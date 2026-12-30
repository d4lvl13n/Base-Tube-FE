import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { onchainPassApi } from '../../../api/onchainPass';
import { passSpaceApi } from '../../../api/passSpace';
import { getMyWallet } from '../../../api/profile';
import type { Pass } from '../../../types/pass';
import { claimReason } from '../passes/claimReason';
import { ClaimPasses } from '../passes/ClaimPasses';
import { MyDiscussions } from '../passes/MyDiscussions';
import { PassCard } from '../passes/PassCard';

jest.mock('../../../contexts/wallet/WalletFeature', () => ({ WalletFeature: () => null }));
jest.mock('../../../api/profile', () => ({ getMyWallet: jest.fn() }));
jest.mock('../../../api/onchainPass', () => ({ onchainPassApi: { getPendingPurchases: jest.fn(), claim: jest.fn() } }));
jest.mock('../../../api/passSpace', () => ({ ...jest.requireActual('../../../api/passSpace'), passSpaceApi: { mine: jest.fn(), readMine: jest.fn(), post: jest.fn() } }));
jest.mock('../../../hooks/useSignedInAction', () => ({ useSignedInAction: () => (action: () => void) => action() }));
jest.mock('../../../utils/metrics', () => ({ trackOnchainEvent: jest.fn() }));

const refusal = (message: string, status = 400) => Object.assign(new Error('Claim failed'), { cause: { response: { status, data: { error: { message } } } } });
const purchase = (id: string, title: string) => ({ id, passId: id, status: 'pending', priceCents: 500, currency: 'EUR', createdAt: '', pass: { id, title, tier: 'gold' } });
const pending = onchainPassApi.getPendingPurchases as jest.Mock;
const claim = onchainPassApi.claim as jest.Mock;
const show = (ui: React.ReactElement) => render(
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><MemoryRouter>{ui}</MemoryRouter></QueryClientProvider>,
);

beforeEach(() => { jest.clearAllMocks(); (getMyWallet as jest.Mock).mockResolvedValue({ walletAddress: '0x1234567890abcdef', lastLogin: null, linkedAt: '' }); });

it.each([
  [refusal('Claim must use the original wallet'), /another wallet\. Use that one/],
  [refusal('Please link the wallet first'), /isn’t connected to your account/],
  [refusal('No', 403), /isn’t connected to your account/],
  [refusal('Claim already in progress'), /still being prepared/],
  [refusal('execution reverted'), /already holds this pass/],
  [refusal('boom', 500), /^Try again in a moment\.$/],
  [undefined, /^Try again in a moment\.$/],
])('explains why a claim was refused', (error, words) => expect(claimReason(error)).toMatch(words));

it('draws nothing when no pass waits', async () => {
  pending.mockResolvedValue({ data: { purchases: [] } });
  const { container } = show(<ClaimPasses />);
  await act(async () => {});
  expect(container).toBeEmptyDOMElement();
});

it('claims every pass, and names the one that was refused', async () => {
  pending.mockResolvedValue({ data: { purchases: [purchase('1', 'First'), purchase('2', 'Second')] } });
  claim.mockImplementation(async ({ purchaseId }) => { if (purchaseId === '2') throw refusal('execution reverted'); return { data: { status: 'completed' } }; });
  show(<ClaimPasses />);
  const button = await screen.findByRole('button', { name: 'Claim 2 passes' });
  await act(async () => { fireEvent.click(button); });
  expect(claim.mock.calls.map(([request]) => request)).toEqual([
    { purchaseId: '1', walletAddress: '0x1234567890abcdef' },
    { purchaseId: '2', walletAddress: '0x1234567890abcdef' },
  ]);
  expect(await screen.findByText(/“Second” wasn’t claimed\. This wallet already holds this pass/)).toBeInTheDocument();
  expect(screen.queryByText(/“First” wasn’t claimed/)).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Use another wallet' })).toBeInTheDocument();
});

it('without a wallet, asks for one before claiming', async () => {
  (getMyWallet as jest.Mock).mockResolvedValue(null);
  pending.mockResolvedValue({ data: { purchases: [purchase('1', 'First')] } });
  show(<ClaimPasses />);
  expect(await screen.findByRole('button', { name: 'Connect wallet to claim' })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /^Claim/ })).not.toBeInTheDocument();
});

const pass = (over: object) => ({ id: 'p1', title: 'Gold', slug: 'gold', videos: [], ...over }) as unknown as Pass;

it('opens the videos of a pass, and resells it only when it can be', () => {
  const { rerender } = show(<PassCard pass={pass({ resale_eligibility: { eligible: false, eligibleAt: '2027-03-01T12:00:00Z', blockedBy: 'LOCKED' } })} />);
  expect(screen.getByRole('link', { name: 'Gold' })).toHaveAttribute('href', '/watch/p1');
  expect(screen.getByText(/You can resell it from Mar 1/)).toBeInTheDocument();
  expect(screen.queryByRole('link', { name: /Resell/ })).not.toBeInTheDocument();
  rerender(<MemoryRouter><PassCard pass={pass({ resale_eligibility: { eligible: true } })} /></MemoryRouter>);
  expect(screen.getByRole('link', { name: 'Resell “Gold”' })).toBeInTheDocument();
});

describe('the discussions of all the passes', () => {
  const server = passSpaceApi as jest.Mocked<typeof passSpaceApi>;
  const author = (name: string, over: object = {}) => ({ name, pictureUrl: null, number: 2, isCreator: false, isYou: false, ...over });
  const message = (id: number, body: string, over: object = {}) => ({ id, threadId: null, video: null, author: author('Me', { isYou: true }), body, deleted: false, createdAt: '2026-01-01T00:00:00Z', editedAt: null, canEdit: false, canDelete: false, ...over });
  const page = (threads: object[], over: object = {}) => ({ threads, nextCursor: null, filter: 'yours', unread: 0, readAt: '2026-01-02T00:00:00.000Z', ...over }) as never;

  beforeEach(() => { server.readMine.mockResolvedValue({ read: true }); });

  it('shows each thread under its pass, marks what is new, and answers in the right pass', async () => {
    server.post.mockResolvedValue({} as never);
    server.mine.mockResolvedValue(page([
      { ...message(1, 'My question'), pass: { id: 'p1', title: 'Gold' }, isNew: true, answerCount: 1, answers: [message(3, 'A holder answers', { threadId: 1, author: author('Bob') })] },
      { ...message(2, 'Another one'), pass: { id: 'p2', title: 'Silver' }, isNew: false, answerCount: 0, answers: [] },
    ], { unread: 1 }));
    show(<MyDiscussions passes={[pass({})]} />);
    const gold = (await screen.findByRole('link', { name: 'Open the discussion of “Gold”' })).closest('li')!;
    expect(within(gold).getByText('New')).toBeInTheDocument();
    // What is new is not folded.
    expect(within(gold).getByText('A holder answers')).toBeInTheDocument();
    const silver = screen.getByRole('link', { name: 'Open the discussion of “Silver”' }).closest('li')!;
    expect(within(silver).queryByText('New')).not.toBeInTheDocument();
    expect(server.readMine).toHaveBeenCalledWith('2026-01-02T00:00:00.000Z');

    fireEvent.click(within(silver).getByRole('button', { name: /^Reply/ }));
    fireEvent.change(within(silver).getByRole('textbox'), { target: { value: 'Thanks' } });
    await act(async () => { fireEvent.click(within(silver).getAllByRole('button', { name: /^Reply/ }).pop()!); });
    await waitFor(() => expect(server.post).toHaveBeenCalledWith('p2', { body: 'Thanks', answerTo: 2 }));
  });

  it('offers the other discussions to a person who wrote nothing', async () => {
    server.mine.mockResolvedValue(page([]));
    show(<MyDiscussions passes={[pass({})]} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Show all discussions' }));
    await waitFor(() => expect(server.mine).toHaveBeenCalledWith('all', undefined));
    expect(await screen.findByText('No messages in your passes yet')).toBeInTheDocument();
  });
});
