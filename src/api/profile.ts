import api from './index';
import type { UserProfile, UserWallet } from '../types/user';
import type { WatchHistoryEntry } from '../types/history';

export const getMyProfile = async (): Promise<UserProfile> => {
  const response = await api.get<{ success: boolean; data: UserProfile }>('/api/v1/profile');
  return response.data.data;
};

/** The wallet connected to the account, or null. */
export const getMyWallet = async (): Promise<UserWallet | null> => {
  const response = await api.get<{ success: boolean; data: UserWallet | null }>('/api/v1/profile/wallet');
  return response.data.data ?? null;
};

/** Saves the fields that are sent: `username`, `name`, `email`, `picture`. Answers the saved profile. */
export const updateProfile = async (changes: FormData): Promise<UserProfile> => {
  const response = await api.put<{ success: boolean; data: UserProfile }>('/api/v1/profile/update', changes, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return response.data.data;
};

/** Everything the account watched, the newest first. The server sends it all at once. */
export const getWatchHistory = async (): Promise<WatchHistoryEntry[]> => {
  const response = await api.get<{ success: boolean; data: WatchHistoryEntry[] }>('/api/v1/profile/history/watch');
  return response.data.data ?? [];
};

/** A new invite code: the old one stops working. */
export const rotateMyReferralCode = async (): Promise<void> => {
  await api.post('/api/v1/referrals/referrals/generate', { rotate: true });
};

export const applyReferralCode = async (code: string): Promise<void> => {
  const { data } = await api.post<{ success?: boolean; message?: string }>('/api/v1/referrals/referrals/apply', { code });
  if (data?.success === false) throw new Error(data.message ?? 'Referral code refused');
};
