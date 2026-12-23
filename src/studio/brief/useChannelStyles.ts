import { useQuery } from '@tanstack/react-query';
import { thumbnailStudioApi } from '../../api/thumbnailStudio';
import { useStudioAccount } from '../../hooks/useStudioAccount';

/** The saved settings of the creator's channels. */
export function useChannelStyles() {
  const account = useStudioAccount();
  const query = useQuery({
    queryKey: ['thumbnail-studio', account, 'channel-styles'],
    queryFn: () => thumbnailStudioApi.profiles(),
    staleTime: 30_000,
    retry: false,
  });
  return {
    profiles: query.data?.items || [],
    profilesLoading: query.isPending,
    profilesError: query.isError,
    onRetryProfiles: () => { void query.refetch(); },
  };
}
