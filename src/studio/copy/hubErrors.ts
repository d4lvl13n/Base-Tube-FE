import { hubBusiness } from './hubBusiness';

/** Why the server refused something in the Creator Hub, by the code of its answer: what happened, then what to do. */
const notConfirmed = 'YouTube couldn’t confirm this video. It must be unlisted, on the channel you connected.';
const tooFast = 'Too many changes in a short time. Wait a few minutes, then try again.';

export const hubErrors = {
  /** For the pages whose title already says what failed. */
  ourSide: 'Something went wrong on our side. Try again in a moment.',

  codes: {
    CHANNEL_HAS_PASS_HOLDERS: 'Customers hold passes of this channel or are buying one, so it can’t be deleted. Write to hello@base.tube.',

    // Passes: their sales
    PASS_NOT_FOUND: 'This pass isn’t in your account.',
    PASS_NOT_DRAFT: 'Only a draft can be deleted. You can pause the sales of a published pass.',
    SALE_NOT_STARTED: 'This pass isn’t published yet, so it has no sales to pause.',
    SALE_PAUSED_BY_BASETUBE: 'Base.Tube paused the sales of this pass, so only Base.Tube can resume them. Contact us if you think it’s a mistake.',
    CHANNEL_NOT_APPROVED: hubBusiness.sale.blocks.PASS_CHANNEL_NOT_APPROVED,
    RATE_LIMITED: tooFast,
    CREATOR_ACTION_RATE_LIMITED: tooFast,
    CREATOR_BUSINESS_RATE_LIMITED: tooFast,

    // Passes: their videos
    VIDEO_NOT_FOUND: 'This video isn’t in the pass anymore. Reload the page.',
    LAST_VIDEO: 'A pass needs at least one video. Replace this one instead.',
    VIDEO_STILL_WORKS: 'People hold this pass and this video works, so it stays in the pass.',
    INVALID_VIDEO_URL: 'This isn’t the link of a YouTube video.',
    UNSUPPORTED_PLATFORM: 'Only YouTube videos can be in a pass.',
    VIDEO_ALREADY_IN_PASS: 'This video is already in the pass. Choose another one.',
    VIDEO_NOT_VERIFIED: notConfirmed,
    VIDEO_OWNERSHIP_VERIFICATION_FAILED: notConfirmed,
    YOUTUBE_API_RATE_LIMITED: 'YouTube is refusing requests for now. Try again in a minute.',

    // Passes: what is inside
    ORDER_STALE: 'The list changed in the meantime. Look at it again.',
    INVALID_VIDEO_DESCRIPTION: 'A description can have 1,000 characters at most.',
    FILE_NOT_FOUND: 'This file isn’t in the pass anymore.',
    FILE_TYPE_REFUSED: 'This file can’t be in a pass: its kind isn’t accepted, or its content doesn’t match its name.',
    FILE_TOO_LARGE: 'A file can be up to 500 MB.',
    FILE_LIMIT_REACHED: 'This pass is full. It holds up to 20 files and links, and 2 GB in all.',
    FILE_SIZE_MISMATCH: 'The file didn’t arrive whole. Try again.',
    FILE_NOT_READY: 'This file isn’t ready yet.',
    UPLOAD_NOT_FOUND: 'This upload was stopped. Send the file again.',
    INVALID_LINK: 'This link can’t be added. Paste a full https:// link, without a user name or a password in it.',
    FILE_PROMISED: 'People bought this pass with this file, so it stays. You can replace it.',
    STORAGE_UNAVAILABLE: 'The file storage doesn’t answer. Try again in a moment.',
    INVALID_NOTE: 'A note can have 500 characters at most.',
    UPDATE_NOT_PENDING: 'This email has already left, or was already stopped.',

    // Passes: how they pay
    PREFERENCE_FROZEN: 'How this pass pays you is already set, so it can’t change.',
    CONNECT_ACCOUNT_LIVE: 'This Stripe account already accepts payments, so its country can’t change.',
    CONNECT_COUNTRY_REQUIRED: 'Choose the country of your Stripe account.',

    // A review by Base.Tube
    REVIEW_NOT_NEEDED: 'Base.Tube hasn’t stopped your pass sales, so there is nothing to review.',
    REVIEW_ALREADY_REQUESTED: 'You already asked for a review this week. Base.Tube will answer you by email.',

    // API keys
    API_KEY_LIMIT_REACHED: 'You have the most API keys allowed. Revoke one, then create another.',
    API_KEY_NOT_FOUND: 'This API key no longer exists. Reload the page.',
    CHANNEL_FORBIDDEN: 'This channel isn’t one of yours. Choose another one.',
    CHANNEL_NOT_FOUND: 'This channel isn’t one of yours. Choose another one.',
  } as Record<string, string>,
} as const;
