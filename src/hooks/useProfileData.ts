import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { applyReferralCode, getMyProfile, getWatchHistory, rotateMyReferralCode } from '../api/profile';
import { getMyReferral } from '../api/referral';

export const PROFILE_KEY = ['profile'] as const;

/** Who the signed-in person is on Base.Tube: the username and the picture others see. */
export const useMyProfile = ({ enabled = true } = {}) =>
  useQuery({ queryKey: PROFILE_KEY, queryFn: getMyProfile, staleTime: 5 * 60_000, enabled });

export const useWatchHistory = () =>
  useQuery({ queryKey: ['watchHistory'], queryFn: getWatchHistory, staleTime: 60_000 });

/** The account's invite link and what came of it. */
export const useMyReferral = () =>
  useQuery({ queryKey: ['referralInfo'], queryFn: getMyReferral, staleTime: 5 * 60_000 });

export const useRotateReferralCode = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: rotateMyReferralCode,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['referralInfo'] }),
  });
};

export const useApplyReferralCode = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: applyReferralCode,
    onSuccess: () => Promise.all([
      queryClient.invalidateQueries({ queryKey: ['referralInfo'] }),
      queryClient.invalidateQueries({ queryKey: ['growth'] }),
    ]),
  });
};
