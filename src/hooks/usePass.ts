import { useMutation, useQuery, useQueryClient, useInfiniteQuery } from '@tanstack/react-query';
import { passApi } from '../api/pass';
import type { 
  Pass, 
  CheckoutSessionResponse, 
  PurchaseStatus,
  DiscoverPassesParams,
  DiscoverPassesResponse,
  CreatePassRequest,
  UpdateDraftPassRequest,
  PublishPassRequest,
  AddVideoRequest
} from '../types/pass';
import { persistCheckoutContext } from '../utils/checkoutStorage';
import { queryKeys } from '../utils/queryKeys';

/**
 * Fetch pass details based on slug or id
 */
export const usePassDetails = (
  identifier?: string | null,
  options: { enabled?: boolean } = {}
) => {
  const { enabled = true } = options;
  return useQuery<Pass, Error>({
    queryKey: ['pass', identifier],
    queryFn: () => {
      if (!identifier) throw new Error('Pass identifier is required');
      return passApi.getPassDetails(identifier);
    },
    enabled: enabled && Boolean(identifier),
    staleTime: 1000 * 60 * 5,
  });
};

/**
 * Hook to create checkout session and redirect user
 */
export const useCheckout = () => {
  const queryClient = useQueryClient();
  return useMutation<
    CheckoutSessionResponse,
    Error,
    | string
    | {
        passId: string;
        consent?: import('../constants/passConsent').SaleConsentPayload;
        quantity?: number;
        /** The unit price the page displayed (tiered pricing contract). */
        expectedUnitPriceCents?: number | null;
      },
    unknown
  >({
    mutationFn: (input) => {
      if (typeof input === 'string') return passApi.createCheckoutSession(input);
      return passApi.createCheckoutSession(input.passId, input.consent, input.quantity, input.expectedUnitPriceCents);
    },
    onSuccess: (data, input) => {
      const passId = typeof input === 'string' ? input : input.passId;
      queryClient.invalidateQueries({ queryKey: ['pass'] });
      queryClient.invalidateQueries({ queryKey: ['purchased-passes'] });
      persistCheckoutContext(passId, data);
      if (data.url) {
        window.location.href = data.url;
      }
    },
  });
};

/**
 * Hook to fetch signed video url with access checks
 */
export const useSignedVideoUrl = (videoId?: string | null, enabled = true) => {
  return useQuery<string, Error>({
    queryKey: ['signed-url', videoId],
    queryFn: () => {
      if (!videoId) throw new Error('videoId missing');
      return passApi.getSignedVideoUrl(videoId);
    },
    enabled: enabled && Boolean(videoId),
    retry: (failureCount, error) => {
      // Retry for 403 up to 3 times
      if ((error as any).response?.status === 403 && failureCount < 3) return true;
      return false;
    },
    staleTime: 0,
  });
};

/**
 * Hook to list all passes purchased by the current user
 * Requires authentication
 */
export const usePurchasedPasses = (enabled = true) => {
  return useQuery<Pass[], Error>({
    queryKey: ['purchased-passes'],
    enabled,
    queryFn: () => passApi.getPurchasedPasses(),
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
};

/**
 * Hook to check and poll Stripe checkout session status
 * @param sessionId Stripe checkout session ID
 * @param options Optional configuration
 */
export const useCheckoutStatus = (
  sessionId?: string | null,
  options: {
    enabled?: boolean;
    pollingInterval?: number;
    maxAttempts?: number;
  } = {}
) => {
  const {
    enabled = true,
    pollingInterval = 2000, // 2 seconds
    maxAttempts = 30        // 1 minute max polling time
  } = options;

  return useQuery<PurchaseStatus, Error>({
    queryKey: ['checkout-status', sessionId],
    queryFn: () => {
      if (!sessionId) throw new Error('Session ID is required');
      return passApi.getCheckoutStatus(sessionId);
    },
    enabled: enabled && Boolean(sessionId),
    refetchInterval: (query) => {
      // Stop polling when we have enough info to proceed, or if the session expired
      const data = query.state.data as PurchaseStatus | undefined;
      if (!data) return pollingInterval;
      if (data.status === 'expired') return false;
      // Backend returns purchase_id (or pass_id) when webhook finishes; stop then
      if (data.purchase_id || (data as any).pass_id) return false;
      return pollingInterval;
    },
    refetchIntervalInBackground: true,
    retry: maxAttempts,
    staleTime: 0, // Always refetch
  });
};

/**
 * Hook to discover available passes with filtering and pagination
 * @param params - Discovery parameters and filters
 * @returns InfiniteQuery result for paginated pass discovery
 */
export const usePassDiscover = (params: DiscoverPassesParams = {}, options: { enabled?: boolean } = {}) => {
  const { limit = 24, ...otherParams } = params;
  const { enabled = true } = options;
  
  return useInfiniteQuery<DiscoverPassesResponse, Error>({
    queryKey: ['passes-discover', otherParams, limit],
    queryFn: ({ pageParam = 0 }) => {
      return passApi.discoverPasses({
        ...otherParams,
        limit,
        offset: pageParam as number
      });
    },
    getNextPageParam: (lastPage) => {
      const { pagination } = lastPage;
      
      // If we've loaded all items, return undefined to stop further loading
      if (pagination.offset + pagination.limit >= pagination.total) {
        return undefined;
      }
      
      // Otherwise, return the next offset
      return pagination.offset + pagination.limit;
    },
    initialPageParam: 0,
    enabled
  });
};

/**
 * Hook to create a new pass for monetization
 * 
 * @example
 * // For a single video
 * createPass({
 *   title: "My Pass",
 *   price_cents: 500,
 *   src_url: "https://youtu.be/abcdef"
 * })
 * 
 * // For multiple videos
 * createPass({
 *   title: "My Multi-Video Pass",
 *   price_cents: 500,
 *   videos: ["https://youtu.be/video1", "https://youtu.be/video2"]
 * })
 */
export const useCreatePass = () => {
  const queryClient = useQueryClient();
  
  return useMutation<Pass, Error, CreatePassRequest>({
    mutationFn: (data: CreatePassRequest) => passApi.createPass(data),
    onSuccess: (data) => {
      // Invalidate creator passes query to refetch the list
      queryClient.invalidateQueries({ queryKey: ['creator-passes'] });
      
      // Add the new pass to the creator passes cache
      queryClient.setQueryData<Pass[]>(['creator-passes'], (oldData) => {
        return oldData ? [...oldData, data] : [data];
      });
    },
  });
};

export const useUpdateDraftPass = () => {
  const queryClient = useQueryClient();

  return useMutation<Pass, Error, { passId: string; data: UpdateDraftPassRequest }>({
    mutationFn: ({ passId, data }) => passApi.updateDraftPass(passId, data),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['creator-passes'] });
      queryClient.setQueryData(['pass', data.id], data);
      if (data.slug) {
        queryClient.setQueryData(['pass', data.slug], data);
      }
    },
  });
};

export const usePublishPass = () => {
  const queryClient = useQueryClient();

  return useMutation<Pass, Error, { passId: string; data?: PublishPassRequest }>({
    mutationFn: ({ passId, data }) => passApi.publishPass(passId, data ?? {}),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['creator-passes'] });
      queryClient.setQueryData(['pass', data.id], data);
      if (data.slug) {
        queryClient.setQueryData(['pass', data.slug], data);
      }
    },
  });
};

/**
 * Hook to fetch all passes created by the current user
 * Requires authentication
 */
export const useCreatorPasses = () => {
  return useQuery<Pass[], Error>({
    queryKey: ['creator-passes'],
    queryFn: () => passApi.getCreatorPasses(),
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
};

export const useStripeConnectStatus = (channelId?: number | null) => {
  return useQuery({
    // The first channel keeps the old key, so every existing reader shares it.
    queryKey: channelId ? ['stripe-connect-status', channelId] : ['stripe-connect-status'],
    queryFn: () => passApi.getStripeConnectStatus(channelId),
    staleTime: 1000 * 30,
  });
};

export const useStripeBalance = (channelId: number) =>
  useQuery({
    queryKey: ['stripe-balance', channelId],
    queryFn: () => passApi.getStripeBalance(channelId),
    staleTime: 1000 * 60,
  });

export const useStartStripeConnect = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (
      body: { country?: string; restart?: boolean; channelId?: number; returnTo?: 'passes' | 'business' | 'payouts' } = {},
    ) => passApi.startStripeConnectOnboarding(body),
    onSuccess: (data, body) => {
      queryClient.setQueryData(body?.channelId ? ['stripe-connect-status', body.channelId] : ['stripe-connect-status'], data);
      if (data.onboardingUrl) {
        window.location.href = data.onboardingUrl;
      }
    },
  });
};

/**
 * Hook to add a new video to an existing pass. The API answers the new VIDEO
 * (not the pass): refresh the pass, the creator's lists and the business
 * screens (whether the pass can be sold may have changed).
 */
export const useAddVideoToPass = () => {
  const queryClient = useQueryClient();

  return useMutation<unknown, Error, { passId: string; data: AddVideoRequest }>({
    mutationFn: ({ passId, data }) => passApi.addVideoToPass(passId, data),
    onSuccess: (_video, { passId }) => {
      queryClient.invalidateQueries({ queryKey: ['pass', passId] });
      queryClient.invalidateQueries({ queryKey: ['creator-passes'] });
      queryClient.invalidateQueries({ queryKey: ['creatorBusiness'] });
      // Its holders may get an email about it.
      queryClient.invalidateQueries({ queryKey: queryKeys.passSpaceCreator.update(passId) });
    },
  });
};
