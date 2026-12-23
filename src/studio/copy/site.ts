import { common } from './common';

/** The public pages of Base.Tube: finding a video, a channel, a pass. Watching one is in `watch.ts`. */
const short = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 });
const count = (value: number, one: string, many: string) => `${short.format(value)} ${value === 1 ? one : many}`;
/** A ranking is read to the last digit. */
const exact = (value: number, one: string, many: string) => `${value.toLocaleString('en-US')} ${value === 1 ? one : many}`;

export const site = {
  /** After the page's name in the browser tab. */
  product: 'Base.Tube',
  brandHome: 'Base.Tube, go to the home page',
  navigation: 'Base.Tube',
  menu: 'Menu',
  create: 'Create',
  nav: {
    home: 'Home',
    discover: 'Discover',
    subscriptions: 'Subscriptions',
    channels: 'Channels',
    leaderboard: 'Leaderboard',
    creatorHub: 'Creator Hub',
    studio: 'AI thumbnails',
  },
  legal: { label: 'About Base.Tube', privacy: 'Privacy Policy', terms: 'Terms of Service', refunds: 'Refunds' },

  views: (value: number) => count(value, 'view', 'views'),
  subscribers: (value: number) => count(value, 'subscriber', 'subscribers'),
  videos: (value: number) => count(value, 'video', 'videos'),
  joined: (when: string) => `Joined ${when}`,
  untitled: 'Untitled video',
  all: 'Show all',
  toHome: 'Go to the home page',

  search: {
    label: 'Search videos and channels',
    short: 'Search',
    suggestions: 'Suggestions',
    channel: 'Channel',
    channels: 'Channels',
    title: 'Search',
    results: (query: string) => `Results for “${query}”`,
    browse: 'All videos',
    sort: 'Sort by',
    sorts: { relevance: 'Best match', newest: 'Newest', views: 'Popular', trending: 'Trending' },
    filters: 'Filters',
    filtersChosen: (chosen: number) => `Filters (${chosen})`,
    length: 'Length',
    lengths: { any: 'Any length', short: 'Under 4 minutes', medium: '4 to 20 minutes', long: 'Over 20 minutes' },
    categories: 'Categories',
    clear: 'Clear filters',
    none: (query: string) => (query ? `Nothing matches “${query}”` : 'No video matches these filters'),
    didYouMean: (title: string) => `Search “${title}”`,
    failed: 'Search didn’t answer.',
    moreFailed: 'Couldn’t load more results.',
  },

  home: {
    title: 'Base.Tube',
    watch: 'Watch',
    featuredFailed: 'Couldn’t load the featured video.',
    featured: 'Featured videos',
    pause: 'Pause the picture',
    resume: 'Play the picture',
    show: (title: string) => `Show ${title}`,
    before: 'Show the previous ones',
    after: 'Show the next ones',
    more: 'More to watch',
    trending: 'Trending',
    trendingFailed: 'Couldn’t load the trending videos.',
    recommended: 'Recommended',
    recommendedFailed: 'Couldn’t load the recommended videos.',
    channels: 'Popular channels',
    channelsFailed: 'Couldn’t load the channels.',
    passes: 'Passes',
  },

  discover: {
    title: 'Discover',
    tabs: { trending: 'Trending', latest: 'Newest', popular: 'Popular', passes: 'Passes' },
    period: 'Period',
    periods: { today: 'Today', week: 'This week', month: 'This month', all: 'All time' },
    failed: 'Couldn’t load the videos.',
    moreFailed: 'Couldn’t load more videos.',
    none: 'No videos yet',
    nonePeriod: 'No videos in this period',
    showAllTime: 'Show all time',
    passesFailed: 'Couldn’t load the passes.',
    noPasses: 'No passes on sale yet',
  },

  pass: { open: (title: string, price: string) => `${title}, ${price}`, untitled: 'Untitled pass' },

  channels: {
    title: 'Channels',
    sort: 'Sort by',
    sorts: { subscribers_count: 'Popular', createdAt: 'New' },
    create: 'Create a channel',
    failed: 'Couldn’t load the channels.',
    moreFailed: 'Couldn’t load more channels.',
    none: 'No channels yet',
  },

  channel: {
    failed: 'Couldn’t load this channel.',
    missing: 'This channel doesn’t exist',
    toChannels: 'See all channels',
    manage: 'Manage channel',
    videos: 'Videos',
    passes: 'Passes',
    about: 'About',
    views: 'Channel',
    sort: 'Sort videos by',
    sorts: { newest: 'Newest', most_viewed: 'Most viewed', oldest: 'Oldest' },
    none: 'No videos yet',
    videosFailed: 'Couldn’t load the videos.',
    moreFailed: 'Couldn’t load more videos.',
    passesFailed: 'Couldn’t load the passes.',
    noPasses: 'No passes on sale',
    links: (name: string) => `${name} on other sites`,
    on: (name: string, place: string) => `${name} on ${place}`,
  },

  subscribe: {
    action: 'Subscribe',
    done: 'Subscribed',
    /** Read aloud: the button says what pressing it does. */
    to: (name: string) => `Subscribe to ${name}`,
    stop: (name: string) => `Unsubscribe from ${name}`,
    failed: `Your subscription wasn’t changed. ${common.tryAgainLater}`,
    stopped: (name: string) => `Unsubscribed from ${name}`,
    undo: 'Undo',
  },

  subscriptions: {
    title: 'Subscriptions',
    failed: 'Couldn’t load your subscriptions.',
    moreFailed: 'Couldn’t load more channels.',
    none: 'No subscriptions yet',
    find: 'Find channels',
  },

  leaderboard: {
    title: 'Leaderboard',
    mine: 'Your points',
    failed: 'Couldn’t load the leaderboard.',
    hidden: 'The leaderboard is closed for now',
    none: 'Nobody has points yet',
    rank: 'Rank',
    first: 'The first three',
    others: 'From rank 4',
    you: 'You',
    /** What is counted depends on the phase the server is in. */
    amount: {
      xp: (value: number) => exact(value, 'point', 'points'),
      reputation: (value: number) => exact(value, 'reputation', 'reputation'),
      credits: (value: number) => exact(value, 'credit', 'credits'),
    },
  },
} as const;
