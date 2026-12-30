import type { BuyerAllowanceDto, PassResaleDto } from '../utils/passTerms';
import type { PublicPassFile, SpaceProgress } from './passSpace';
import type { PassPricingDto, PriceTierDto, ResaleEligibilityDto, TierSaleDto } from '../utils/passPricing';

export interface PassVideo {
  id: string;
  thumbnail_url: string;
  platform: 'youtube' | 'twitch' | 'instagram' | 'tiktok' | 'vimeo' | 'other' | string;
  title?: string;
  duration?: number;
  storage_tier?: 'external' | 'standard' | 'premium' | 'cdn' | 'decentralised';
  /** What its creator wrote about it: plain text. */
  description?: string | null;
  has_access: boolean;  // Whether user can play this video
  // NOTE: src_url and platform_video_id are no longer returned by the API
  // Use getPlayToken() for external videos (YouTube, etc.)
  // Use getSignedVideoUrl() for S3/CDN hosted videos
}

export interface PassChannel {
  name: string;
  user: {
    username: string;
  };
}

/**
 * Request data for creating a new pass
 */
export interface CreatePassRequest {
  title: string;               // required
  description?: string;        // optional
  price_cents: number;         // required, minimum 100 (= $1.00)
  currency?: string;           // optional, defaults to EUR
  tier?: string;               // optional, defaults to bronze
  /** How many passes exist. Every new pass has one; no more are ever created. */
  supply_cap?: number;
  /** The most passes one person may buy at the primary sale (1 … supply_cap). */
  max_per_buyer?: number;
  /**
   * Optional price grid (utils/passPricing): absent or null = one price. With a
   * grid, `price_cents` is still sent and equals the first tier's price.
   */
  price_tiers?: PriceTierDto[] | null;

  /**
   * Single video URL for the pass. Required if videos is not provided.
   * Accepts full URL from supported platforms (YouTube, Twitch, Instagram, TikTok, etc.)
   */
  src_url?: string;
  
  /**
   * Multiple video URLs for the pass. Required if src_url is not provided.
   * Array of objects with video details.
   */
  videos?: Array<{
    src_url: string;   // Required: URL to protect
    title?: string;    // Optional: Video title (fetched from platform or user-provided)
    duration?: number; // Optional: Video duration in seconds
    description?: string; // Optional: plain text, up to 1,000 characters
  }>;
}

/**
 * Request data for adding a video to an existing pass
 */
export interface AddVideoRequest {
  src_url: string;             // required, URL to protect
  title?: string;              // optional, title for the video
  duration?: number;           // optional, duration in seconds
  description?: string;        // optional, plain text, up to 1,000 characters
}

export type PurchaseBlockReasonCode =
  | 'PASS_NOT_ONCHAIN'
  | 'PASS_NOT_PUBLISHED'
  | 'PASS_SALE_INACTIVE'
  | 'PASS_SOLD_OUT';

export type PassPublishStatus = 'draft' | 'publishing' | 'published' | 'publish_failed';
export type CreatorSettlementPreference = 'fiat' | 'crypto';

export interface SaleConsentPublic {
  terms_version: string;
  terms_hash: string;
  terms_text: string;
  withdrawal_version: string;
  withdrawal_hash: string;
  withdrawal_text: string;
}

export interface UpdateDraftPassRequest {
  title?: string;
  description?: string | null;
  price_cents?: number;
  currency?: string;
  supply_cap?: number | null;
  max_per_buyer?: number;
  /** Absent = unchanged; null = back to one price; a list = replace. */
  price_tiers?: PriceTierDto[] | null;
  creator_settlement_preference?: CreatorSettlementPreference | null;
}

export interface PublishPassRequest {
  payout_address?: string;
  creator_settlement_preference?: CreatorSettlementPreference;
}

export interface Pass {
  id: string;
  onchain_pass_id?: number | null;
  /** SEO-friendly slug generated from title */
  slug?: string;
  /** Stripe checkout URL (present on create response) */
  checkout_url?: string;
  title: string;
  description: string;
  /** The price in force (the first tier's when nothing is on offer). */
  price_cents: number;
  currency: string;
  formatted_price: string;
  /** Tiered pricing: the price offered now, what is left at it, the grid (utils/passPricing). */
  pricing?: PassPricingDto | null;
  /** The stored grid (creator answers); null for one price. */
  price_tiers?: PriceTierDto[] | null;
  /** The creator's own pass answers only: paid / total per tier ([] for one price). */
  tier_sales?: TierSaleDto[];
  /** GET /passes/me: when the holder can list this pass for resale. */
  resale_eligibility?: ResaleEligibilityDto | null;
  resale_available?: boolean;
  resale_activity?: { currentHolders: number; settledResales: number; royaltyAtomic: string };
  tier: string;
  /**
   * How many passes exist. Every pass has one; a pass created before caps were
   * required may still have none (null) and cannot be published until one is set.
   */
  supply_cap?: number | null;
  /** The most passes one person may buy at the primary sale (never above the cap). Read through `utils/passTerms`. */
  max_per_buyer?: number | null;
  /** Resale split recorded on the pass, in basis points; null on a legacy pass. Read through `utils/passTerms`. */
  resale?: PassResaleDto | null;
  /** GET /passes/:id, signed-in viewer only: how many they have and may still buy. */
  buyer_allowance?: BuyerAllowanceDto | null;
  minted_count?: number; // Number of passes minted on-chain
  /** Aggregate sold count (minted + pending reservations) — the backend never exposes raw reserved_count */
  sold_count?: number;
  /** Remaining keys still for sale. Null when the pass has no supply cap. */
  available_count?: number | null;
  publish_status?: PassPublishStatus;
  creator_settlement_preference?: CreatorSettlementPreference | null;
  /** Unlock Lock contract address (public chain data needed to purchase with crypto) */
  lock_address?: string | null;
  /** ERC-20 the Lock is priced in (USDC) */
  payment_token?: string | null;
  has_access?: boolean;  // Whether user has access to this pass (purchaser or creator)
  can_purchase?: boolean;
  purchase_block_reason_code?: PurchaseBlockReasonCode | string | null;
  purchase_block_reason?: string | null;
  channel: {
    name: string;
    user: {
      username: string;
    }
  };
  videos: PassVideo[];
  sale_consent?: SaleConsentPublic;
  purchased_at?: string | null;
  /** GET /passes/:id: the names and sizes of what comes with the videos. */
  included_files?: PublicPassFile[];
  /** GET /passes/me: the person's own number in this pass, and how many of its videos they finished. */
  member_number?: number | null;
  progress?: SpaceProgress;
}

// API response for fetching pass details
export interface PassDetailsResponse {
  success: boolean;
  data: Pass;
  message?: string;
}

// API response when creating a Stripe checkout session
export interface CheckoutSessionResponse {
  url: string;
  session_id: string;
  reservation_id?: string;
  expires_at?: string;
  purchase_id?: string;
  /** What this checkout charges (tiered pricing contract). */
  unitPriceCents?: number;
  quantity?: number;
  totalCents?: number;
  reservationExpiresAt?: string;
}

// API response for fetching a signed video URL
// Backend shape: { success, data: { signed_url } }
export interface SignedUrlResponse {
  success: boolean;
  data: {
    signed_url: string;
  };
}

/**
 * Purchase status response from the /passes/purchase/status/:sessionId endpoint
 */
export interface PurchaseStatus {
  status: 'reserved' | 'pending' | 'processing' | 'minting' | 'claimed' | 'completed' | 'open' | 'expired' | 'failed' | 'refunded' | 'disputed' | 'not_found';
  purchase_id?: string;
  pass_id?: string;
  reservation_id?: string;
  expires_at?: string;
}

/**
 * Parameters for discovering passes
 */
export interface DiscoverPassesParams {
  limit?: number;
  offset?: number;
  search?: string;
  tier?: 'bronze' | 'silver' | 'gold' | string;
  price_min?: number;
  price_max?: number;
  platform?: string;
  channel_id?: string;
  sold_out?: boolean;
}

/**
 * Response from the discover passes endpoint
 */
export interface DiscoverPassesResponse {
  data: Pass[];
  pagination: {
    total: number;
    limit: number;
    offset: number;
  };
}

// ============================================
// Play Token Types (Secure Video URL System)
// ============================================

/**
 * Play token data returned when user initiates video playback
 */
export interface PlayTokenData {
  video_id: string;
  playback_url: string;
  embed_url: string | null;
  platform: string;
  token: string;
  expires_at: string;
  expires_in_seconds: number;
}

/**
 * Successful play token API response
 */
export interface PlayTokenResponse {
  success: true;
  data: PlayTokenData;
}

/**
 * Play token error codes
 */
export type PlayTokenErrorCode =
  | 'UNAUTHORIZED'
  | 'NO_ACCESS'
  | 'NOT_FOUND'
  | 'PLAY_TOKEN_RATE_LIMIT_EXCEEDED'
  | 'USE_PLAY_TOKEN'  // Returned when signed-url endpoint is called for external videos
  | 'SERVER_ERROR';

/**
 * Play token error response
 */
export interface PlayTokenErrorResponse {
  success: false;
  error: {
    code: PlayTokenErrorCode;
    message: string;
  };
}

/** An amount in minor units of one currency. Negative when refunds took more than the account held. */
export interface StripeMoney {
  currency: string;
  decimals: number;
  amount: number;
}

/** What Stripe holds for a creator, and what it sent to their bank. */
export interface StripeBalance {
  channelId: number;
  available: StripeMoney[];
  pending: StripeMoney[];
  schedule: { interval: string; delayDays: number | null };
  /** The last ones, newest first. */
  payouts: Array<StripeMoney & { id: string; status: string; arrivesAt: string }>;
}
