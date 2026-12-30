import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import ResaleMarket from '../pass/ResaleMarket';

const mockQuery = jest.fn();
let mockAddress = '0x1234';
const mockPost = jest.fn();
const mockSend = jest.fn();
jest.mock('../../../api', () => ({ post: (...args: unknown[]) => mockPost(...args) }));
jest.mock('@tanstack/react-query', () => ({
  useQuery: (...args: unknown[]) => mockQuery(...args),
  useQueryClient: () => ({}),
}));
jest.mock('@rainbow-me/rainbowkit', () => ({ useConnectModal: () => ({}) }));
jest.mock('@clerk/clerk-react', () => ({ useAuth: () => ({}) }));
jest.mock('../../../contexts/AuthContext', () => ({ useAuth: () => ({ isAuthenticated: true }) }));
jest.mock('../../../hooks/useLinkWallet', () => ({ useLinkWallet: () => ({}) }));
jest.mock('../../../hooks/useRequireAuth', () => ({ useRequireAuth: () => async () => true }));
jest.mock('wagmi', () => ({
  useAccount: () => ({ address: mockAddress }),
  useConfig: () => ({ chains: [{ id: 84532 }] }),
  useWalletClient: () => ({ data: { chain: { id: 84532 } } }),
  useSwitchChain: () => ({}),
}));
jest.mock('wagmi/actions', () => ({
  getWalletClient: async () => ({ account: { address: mockAddress }, sendTransaction: mockSend }),
}));
jest.mock('viem', () => ({ formatUnits: () => '1', encodeFunctionData: () => '0x' }));

const screenFor = (available: boolean) => <ResaleMarket {...{ passId: 'p', soldOut: true, available }} />;

beforeEach(() => {
  mockAddress = '0x1234';
  localStorage.clear();
  jest.clearAllMocks();
  mockQuery.mockReturnValue({
    refetch: jest.fn(), data: { available: true, listings: [{ id: 'l', priceAtomic: '1000000' }] },
  });
  mockPost.mockResolvedValue({
    data: { orderId: 'o', priceAtomic: '1000000', buyerWallet: mockAddress, chainId: 84532, expiresAt: new Date(Date.now() + 60000).toISOString() },
  });
});

it('does not request the market while resale is off', () => {
  const view = render(screenFor(false));
  expect(mockQuery).not.toHaveBeenCalled();
  expect(view.container.childElementCount).toBe(0);
});

it('does not carry a reservation to a different wallet', async () => {
  const view = render(screenFor(true));
  fireEvent.click(screen.getByText('Reserve pass'));
  await screen.findByText('Pay 1 USDC');
  mockAddress = '0x5678';
  view.rerender(screenFor(true));
  expect(screen.queryByText('Pay 1 USDC')).toBeNull();
  expect(mockSend).not.toHaveBeenCalled();
});

it('retries confirmation without sending a second transfer after a timeout', async () => {
  mockSend.mockResolvedValue('0x' + '1'.repeat(64));
  render(screenFor(true));
  fireEvent.click(screen.getByText('Reserve pass'));
  const pay = await screen.findByText('Pay 1 USDC');
  mockPost.mockRejectedValue(new Error('timeout'));
  fireEvent.click(pay);
  await screen.findByText('timeout');
  fireEvent.click(screen.getByText('Check payment'));
  await waitFor(() => expect(mockPost).toHaveBeenCalledTimes(3));
  expect(mockSend).toHaveBeenCalledTimes(1);
  expect(screen.queryByText('Pay 1 USDC')).toBeNull();
});
