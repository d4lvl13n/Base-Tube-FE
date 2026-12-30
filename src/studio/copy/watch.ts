import { common } from './common';
import { site } from './site';

/** Watching a video: the player, what is said under it, the comments. */
const number = (value: number) => value.toLocaleString('en-US');

export const watch = {
  missing: 'This video isn’t available',
  failed: 'Couldn’t load this video.',
  discover: 'Discover videos',

  player: {
    failed: 'This video can’t be played right now.',
    retry: common.retry,
  },
  mini: {
    label: 'Mini player',
    back: 'Back to the video',
    play: 'Play',
    pause: 'Pause',
    mute: 'Mute',
    unmute: 'Unmute',
    close: 'Close the mini player',
  },

  like: { failed: `Your like wasn’t saved. ${common.tryAgainLater}` },

  /** The round button over the video, and what it opens. */
  wheel: { open: 'Actions', close: 'Close actions', like: 'Like', liked: 'Liked', comments: 'Comments', details: 'Details', share: 'Share', report: 'Report', edit: 'Edit' },

  share: {
    title: 'Share this video',
    link: 'Link',
    on: (place: string) => `Share on ${place}`,
    places: { x: 'X', facebook: 'Facebook', whatsapp: 'WhatsApp', email: 'Email' },
    embed: 'Code for a website',
    size: 'Size',
    sizes: { SMALL: 'Small, 560 × 315', MEDIUM: 'Medium, 640 × 360', LARGE: 'Large, 853 × 480', HD: 'HD, 1280 × 720' },
  },

  description: {
    label: 'About this video',
    /** The exact number here: the cards round it. */
    views: (value: number) => `${number(value)} ${value === 1 ? 'view' : 'views'}`,
  },

  next: {
    label: 'More videos',
    /** The small player while the other videos are in front. */
    back: 'Back to the video',
    stop: 'Stop the video',
    sameChannel: (name: string) => `More from ${name}`,
    others: site.home.trending,
    failed: site.discover.failed,
  },

  comments: {
    title: (value: number) => (value === 0 ? 'Comments' : `${number(value)} ${value === 1 ? 'comment' : 'comments'}`),
    failed: 'Couldn’t load the comments.',
    moreFailed: 'Couldn’t load more comments.',
    order: 'Order of the comments',
    orders: { top: 'Top', latest: 'Newest' },
    add: 'Add a comment',
    replyTo: (name: string) => `Reply to ${name}`,
    signIn: 'Sign in to comment',
    send: 'Comment',
    reply: 'Reply',
    save: 'Save comment',
    editOf: 'Edit your comment',
    notSent: `Your comment wasn’t sent. ${common.tryAgainLater}`,
    muted: 'You can’t comment right now.',
    notSaved: `Your comment wasn’t changed. ${common.tryAgainLater}`,
    notDeleted: `Your comment wasn’t deleted. ${common.tryAgainLater}`,
    notPinned: `Nothing was changed. ${common.tryAgainLater}`,
    unnamed: 'Someone',
    pinned: 'Pinned',
    actions: (name: string) => `More for the comment by ${name}`,
    pin: 'Pin',
    unpin: 'Unpin',
    report: 'Report',
    remove: 'Delete',
    removeTitle: 'Delete this comment?',
    removeAction: 'Delete comment',
    deleted: 'Comment deleted',
    replies: (value: number) => `Show ${value} ${value === 1 ? 'reply' : 'replies'}`,
    hideReplies: 'Hide replies',
  },

  report: {
    titles: { video: 'Report this video', comment: 'Report this comment', message: 'Report this message', file: 'Report this file', note: 'Report this note' },
    reason: 'What is wrong?',
    /** Sent to our team as they are written here. */
    reasons: ['Spam or misleading', 'Hateful or abusive', 'Sexual content', 'Violence or dangerous acts', 'Copyright', 'Something else'],
    details: 'Details (optional)',
    send: 'Send report',
    sent: 'Report sent. Our team will review it.',
    already: 'You already reported this. Our team will review it.',
    failures: {
      sign_in_required: 'Sign in to send a report.',
      account_blocked: 'Your account can’t send reports right now.',
      not_found: 'This was already removed.',
      rate_limited: 'You sent many reports in a short time. Wait a minute, then try again.',
      invalid_reason: 'The details are too long. Shorten them, then try again.',
      network: 'We couldn’t reach Base.Tube. Check your connection, then try again.',
      unknown: 'Your report wasn’t sent. Try again in a moment.',
    },
  },
} as const;
