/** The signed-in account, as the sign-up steps answer it. */
export interface User {
  id: string;
  username: string;
  email: string;
  name: string | null;
  profile_image_url: string;
  onboarding_status: 'PENDING' | 'COMPLETED';
  createdAt: string;
  updatedAt: string;
}

/** GET /api/v1/profile. */
export interface UserProfile {
  id: string;
  username: string;
  /** An account opened with a wallet has a made-up one until the person gives theirs. */
  email: string;
  name: string | null;
  /** A link that expires, or null without a picture. */
  profile_image_url: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface UserWallet {
  walletAddress: string;
  lastLogin: string | null;
  linkedAt: string;
}
