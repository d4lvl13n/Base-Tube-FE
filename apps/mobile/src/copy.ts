/** Every word of the app. A screen holds no sentence. The words are those of the website (src/studio/copy). */
const compact = (value: number): string => {
  const cut = (n: number) => n.toFixed(1).replace(/\.0$/, '');
  if (value >= 999_950) return `${cut(value / 1_000_000)}M`;
  if (value >= 1_000) return `${cut(value / 1_000)}K`;
  return String(value);
};
const count = (value: number, one: string, many: string) => `${compact(value)} ${value === 1 ? one : many}`;
const exact = (value: number) => value.toLocaleString('en-US');
const later = 'Check your connection, then try again.';

export const copy = {
  brand: 'Base.Tube',
  common: {
    back: 'Back', close: 'Close', cancel: 'Cancel', retry: 'Retry', save: 'Save', all: 'Show all',
    showMore: 'Show more', showLess: 'Show less', clear: 'Clear search', loading: 'Loading', failed: `Something went wrong. ${later}`,
  },
  nav: { home: 'Home', discover: 'Discover', search: 'Search', subscriptions: 'Subscriptions', profile: 'Profile' },

  views: (value: number) => count(value, 'view', 'views'),
  exactViews: (value: number) => `${exact(value)} ${value === 1 ? 'view' : 'views'}`,
  subscribers: (value: number) => count(value, 'subscriber', 'subscribers'),
  videos: (value: number) => count(value, 'video', 'videos'),
  joined: (when: string) => `Joined ${when}`,
  untitled: 'Untitled video',

  home: {
    watch: 'Watch', featuredFailed: 'Couldn’t load the featured video.', featured: 'Featured videos',
    show: (title: string) => `Show ${title}`, pause: 'Pause the picture', resume: 'Play the picture',
    trending: 'Trending', recommended: 'Recommended', channels: 'Popular channels', passes: 'Passes', none: 'No videos yet',
  },
  discover: {
    order: 'Order of the videos', orders: { trending: 'Trending', latest: 'Newest', popular: 'Popular' },
    failed: 'Couldn’t load the videos.', moreFailed: 'Couldn’t load more videos.', none: 'No videos yet',
  },
  search: {
    label: 'Search videos and channels', short: 'Search', channels: 'Channels', order: 'Sort by',
    orders: { relevance: 'Best match', newest: 'Newest', views: 'Popular' },
    none: (query: string) => `Nothing matches “${query}”`, failed: 'Search didn’t answer.', moreFailed: 'Couldn’t load more results.',
  },
  channels: {
    title: 'Channels', order: 'Sort by', orders: { subscribers_count: 'Popular', createdAt: 'New' },
    failed: 'Couldn’t load the channels.', moreFailed: 'Couldn’t load more channels.', none: 'No channels yet',
  },
  channel: {
    failed: 'Couldn’t load this channel.', missing: 'This channel doesn’t exist', toChannels: 'See all channels',
    videos: 'Videos', none: 'No videos yet', videosFailed: 'Couldn’t load the videos.', moreFailed: 'Couldn’t load more videos.',
    on: (name: string, place: string) => `${name} on ${place}`,
  },
  subscribe: {
    action: 'Subscribe', done: 'Subscribed',
    to: (name: string) => `Subscribe to ${name}`, stop: (name: string) => `Unsubscribe from ${name}`,
    failed: `Your subscription wasn’t changed. ${later}`,
  },
  subscriptions: {
    signedOut: 'Sign in to follow channels', failed: 'Couldn’t load your subscriptions.', moreFailed: 'Couldn’t load more channels.',
    none: 'No subscriptions yet', find: 'Find channels',
  },

  watch: {
    missing: 'This video isn’t available', failed: 'Couldn’t load this video.', discover: 'Discover videos',
    notPlayable: 'This video can’t be played right now.',
    backToVideo: 'Back to the video', stop: 'Stop the video', about: 'About this video',
    sameChannel: (name: string) => `More from ${name}`, others: 'Trending',
    wheel: { open: 'Actions', close: 'Close actions', like: 'Like', liked: 'Liked', comments: 'Comments', details: 'Details', share: 'Share', report: 'Report' },
    likeFailed: `Your like wasn’t saved. ${later}`,
  },
  comments: {
    title: (value: number) => (value === 0 ? 'Comments' : `${exact(value)} ${value === 1 ? 'comment' : 'comments'}`),
    failed: 'Couldn’t load the comments.', moreFailed: 'Couldn’t load more comments.', add: 'Add a comment', editing: 'Edit your comment', signIn: 'Sign in to comment',
    send: 'Comment', save: 'Save comment', edit: 'Edit', remove: 'Delete', report: 'Report', unnamed: 'Someone',
    removeTitle: 'Delete this comment?', removeAction: 'Delete comment',
    reportBy: (name: string) => `Report the comment by ${name}`,
    notSent: `Your comment wasn’t sent. ${later}`, notSaved: `Your comment wasn’t changed. ${later}`, notDeleted: `Your comment wasn’t deleted. ${later}`,
  },
  report: {
    titles: { video: 'Report this video', comment: 'Report this comment' },
    reason: 'What is wrong?',
    reasons: ['Spam or misleading', 'Hateful or abusive', 'Sexual content', 'Violence or dangerous acts', 'Copyright', 'Something else'],
    details: 'Details (optional)', send: 'Send report',
    sent: 'Report sent. Our team will review it.', already: 'You already reported this. Our team will review it.',
    failures: {
      sign_in_required: 'Sign in to send a report.', not_found: 'This was already removed.',
      rate_limited: 'You sent many reports in a short time. Wait a minute, then try again.',
      invalid_reason: 'The details are too long. Shorten them, then try again.',
      network: 'We couldn’t reach Base.Tube. Check your connection, then try again.',
      unknown: 'Your report wasn’t sent. Try again in a moment.',
    },
  },

  join: {
    signIn: 'Sign in', signUp: 'Create your account', createAccount: 'Create account',
    email: 'Email', password: 'Password', newPassword: 'New password', code: 'Code', passwordInfo: 'At least 8 characters',
    forgot: 'Forgot your password?', google: 'Continue with Google', or: 'or',
    toSignUp: { question: 'New to Base.Tube?', link: 'Create an account' }, toSignIn: { question: 'Already have an account?', link: 'Sign in' },
    agree: 'By creating an account, you accept the ', terms: 'Terms of Service', and: ' and the ', privacy: 'Privacy Policy',
    codeTitle: 'Enter the code', codeSent: (email: string) => `We sent it to ${email}.`, verify: 'Check code', resend: 'Send a new code', resent: 'New code sent',
    resetTitle: 'Reset your password', sendCode: 'Send code', newPasswordTitle: 'Choose a new password', savePassword: 'Save password',
    usernameTitle: 'Choose your username', username: 'Username', saveUsername: 'Save username', skip: 'Skip',
    another: 'This account needs a check that the app can’t do yet. Sign in on beta.base.tube.',
    failed: `That didn’t work. ${later}`,
    errors: {
      form_password_incorrect: 'Wrong password. Try again, or reset it.',
      form_param_format_invalid: 'This isn’t a full email address. Check it, then try again.',
      form_identifier_not_found: 'No account uses this email address.',
      form_identifier_exists: 'An account already uses this. Sign in, or choose another one.',
      form_code_incorrect: 'Wrong code. Check the email, then try again.',
      verification_expired: 'This code is too old. Ask for a new one.',
      verification_failed: 'Too many wrong codes. Ask for a new one.',
      form_password_pwned: 'This password appeared in a data leak. Choose another one.',
      form_password_length_too_short: 'Use at least 8 characters.',
      form_password_not_strong_enough: 'This password is easy to guess. Use a longer one.',
      form_username_invalid_character: 'Use only letters, numbers, dashes and underscores.',
      form_username_invalid_length: 'Use 4 to 64 characters.',
      too_many_requests: 'Too many tries. Wait a minute, then try again.',
      user_locked: 'Too many tries. This account is locked for now. Try again later.',
    } as Record<string, string>,
  },

  profile: {
    title: 'Profile', signedOut: 'Sign in to follow channels, like and comment',
    failed: 'Couldn’t load your profile.', edit: 'Edit profile', settings: 'Settings', passes: 'My passes', channels: 'Channels', myChannel: 'Your channel',
    name: 'Name', bio: 'About you', save: 'Save profile', saved: 'Profile saved', saveFailed: `Your profile wasn’t saved. ${later}`,
    wallet: 'Wallet', unnamed: 'Your account',
  },
  myChannel: {
    title: 'Your channel', see: 'See the channel', change: 'Change channel',
    signedOut: 'Sign in to see your channel', failed: 'Couldn’t load your channel.', none: 'No channel yet', noneBody: 'A channel is created on beta.base.tube.',
    period: 'Period', periods: { '7d': '7 days', '30d': '30 days', all: 'All time' },
    views: 'Views', newSubscribers: 'New subscribers', subscribers: 'Subscribers', watchTime: 'Watch time', reactions: 'Likes and comments',
    before: (value: number, days: number) => `${exact(value)} ${days === 7 ? 'the week before' : `in the ${days} days before`}`,
    total: (value: string) => `${value} in total`,
    perDay: 'Views per day', perMonth: 'Views per month',
    someFailed: 'Some figures couldn’t be loaded.', missing: 'not available',
    videos: 'Most viewed videos', videosFailed: 'Couldn’t load your videos.', noViews: 'No views in this period', noViewsYet: 'No views yet', allTime: 'Show all time',
    comments: 'Top comments', commentsFailed: 'Couldn’t load the comments.', someone: 'Someone',
    likes: (value: number) => `${exact(value)} ${value === 1 ? 'like' : 'likes'}`,
    commentCount: (value: number) => `${exact(value)} ${value === 1 ? 'comment' : 'comments'}`,
  },
  settings: {
    title: 'Settings', account: 'Account', about: 'About', email: 'Email', username: 'Username', version: 'Version',
    terms: 'Terms of Service', privacy: 'Privacy Policy', support: 'Contact support', signOut: 'Sign out', remove: 'Delete account',
  },
  removal: {
    title: 'Delete account',
    question: 'Delete your Base.Tube account?',
    what: 'You lose, for good:',
    list: ['Your profile and your sign-in', 'Your channels and their videos', 'Your comments, likes and subscriptions', 'Your thumbnails, credits and passes on Base.Tube'],
    plan: 'A paid AI thumbnails plan stops with the account.',
    action: 'Delete account', confirmTitle: 'Delete your account?', confirmBody: 'This can’t be undone.',
    checkTitle: 'Check it’s you', checkPassword: 'Enter your password to delete your account.', checkCode: (email: string) => `Enter the code we sent to ${email} to delete your account.`,
    done: 'Your account is deleted', failed: `Your account wasn’t deleted. ${later}`,
    refusals: {
      ACCOUNT_HAS_PASS_HOLDERS: 'People hold passes you made, so your account can’t be deleted here. Write to hello@base.tube.',
    } as Record<string, string>,
    impossible: `We couldn’t check it’s you here. Write to support@base.tube to delete your account.`,
  },
  suspended: {
    titles: { suspended: 'Your account is suspended', banned: 'Your account is banned' },
    bodies: {
      suspended: 'You can still watch videos. Likes, comments, subscriptions and reports are paused until your account is restored.',
      banned: 'You can still watch videos. This account can no longer like, comment, subscribe or report.',
    },
    keep: 'Keep watching', contact: 'Contact support', signOut: 'Sign out',
    subject: { suspended: 'My account is suspended', banned: 'My account is banned' },
    write: (email: string) => `Write to ${email}`,
  },

  passes: {
    title: 'Passes', mine: 'My passes', failed: 'Couldn’t load the passes.', moreFailed: 'Couldn’t load more passes.', none: 'No passes on sale yet', noneMine: 'No passes yet', find: 'Find a pass',
    signedOut: 'Sign in to see your passes', untitled: 'Untitled pass', creator: 'Creator', owned: 'Yours',
    waiting: 'Being prepared', one: 'Couldn’t load this pass.', videos: 'Videos in this pass',
    left: (value: number) => `${exact(value)} left at this price`, then: (price: string) => `Then ${price}`, prices: 'Prices',
    size: (value: number) => `${exact(value)} passes`, now: 'Now', sold: 'Sold',
    supply: (sold: number, cap: number) => `${exact(sold)} of ${exact(cap)} sold`,
    watch: 'Watch', buy: (price: string) => `Buy for ${price}`, buyWeb: (price: string) => `Buy on Base.Tube for ${price}`,
    unavailable: 'Not on sale', lastReserved: 'The last passes are being bought', checkoutFailed: `The payment page didn’t open. ${later}`,
    locked: 'You need this pass to watch', see: 'See the pass', choose: 'Choose a video', external: 'Opens in your browser',
    tooMany: 'Too many videos started in a short time. Wait a minute, then try again.', playFailed: `The video didn’t start. ${later}`,
    confirming: 'Checking your payment', bought: 'Your pass is ready', notConfirmed: 'Your payment isn’t confirmed yet', notConfirmedBody: 'If you paid, your pass appears in My passes in a few minutes.',
  },
} as const;

export { compact };
