import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { onchainPassApi } from '../api/onchainPass';
import type { PendingPurchase, PendingPurchasesResponse } from '../types/onchainPass';
import { trackOnchainEvent } from '../utils/metrics';
import { queryKeys } from '../utils/queryKeys';

/** Passes paid by card and not yet in the buyer's wallet. */
export const usePendingPurchases = () =>
  useQuery<PendingPurchasesResponse>({
    queryKey: queryKeys.onchainPass.pendingPurchases(),
    queryFn: () => {
      trackOnchainEvent('onchain.pending.fetch');
      return onchainPassApi.getPendingPurchases();
    },
    staleTime: 30_000,
    refetchOnWindowFocus: true,
  });

export interface ClaimResult {
  purchase: PendingPurchase;
  claimed: boolean;
  /** What the server threw, when it refused. */
  error?: unknown;
}

/** Moves passes to a wallet of the account. Each one has its own answer: one refusal never hides the others. */
export const useClaimPurchases = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ purchases, walletAddress }: { purchases: PendingPurchase[]; walletAddress: string }): Promise<ClaimResult[]> =>
      Promise.all(purchases.map(async (purchase) => {
        try {
          const answer = await onchainPassApi.claim({ purchaseId: purchase.id, walletAddress });
          return { purchase, claimed: Boolean(answer?.data) && answer.data?.status !== 'failed' };
        } catch (error) {
          return { purchase, claimed: false, error };
        }
      })),
    onSettled: (_results, _error, { purchases }) => Promise.all([
      ...purchases.map(({ id }) => queryClient.invalidateQueries({ queryKey: queryKeys.onchainPass.purchaseStatus(id) })),
      queryClient.invalidateQueries({ queryKey: queryKeys.onchainPass.pendingPurchases() }),
      queryClient.invalidateQueries({ queryKey: ['purchased-passes'] }),
    ]),
  });
};
