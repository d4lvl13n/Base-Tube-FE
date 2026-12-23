import { useQuery } from '@tanstack/react-query';
import { getMyWallet } from '../api/profile';
import { queryKeys } from '../utils/queryKeys';

/** The wallet connected to the account, as the server knows it. Null when there is none. */
export function useWallet() {
  return useQuery({
    queryKey: queryKeys.user.wallet(),
    queryFn: getMyWallet,
    staleTime: 30_000,
    gcTime: 2 * 60_000,
    retry: (failures, error: any) => {
      const status = error?.status ?? error?.response?.status;
      return status !== 401 && status !== 403 && failures < 2;
    },
  });
}
