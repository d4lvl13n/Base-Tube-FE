const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;

/** Audits: one thumbnail, its result, and the past ones. */
export const audit = {
  title: 'Audits',
  tabs: { thumbnail: 'Thumbnail', channel: 'Channel', history: 'History' },

  source: {
    drop: 'Drop or paste your thumbnail',
    choose: 'Choose an image',
    link: 'YouTube or image link',
    remove: 'Remove thumbnail',
    missing: 'Add a thumbnail or a link.',
    notALink: 'Paste a YouTube or image link.',
    noVideo: 'This YouTube link has no video in it.',
    wrongType: 'Use a PNG, JPEG or WebP image.',
    broken: 'This file can’t be opened. Choose another image.',
    noPreview: 'No preview for this link. You can still audit it.',
  },
  form: {
    label: 'Thumbnail audit',
    title: 'Video title',
    titleMissing: 'Add the video title.',
    category: 'Category',
    automatic: 'Automatic',
    other: 'Other…',
    ownCategory: 'Your category',
    backToList: 'Back to the list',
    opinions: 'Audience opinions',
    opinionsInfo: 'AI plays three different viewers and says who would click. These are opinions, not measured results.',
    /** Why it can be free, and what the audit of a project does more. */
    scope: 'A quick look: a score and general advice.',
    scopeLabel: 'this audit',
    scopeInfo: 'It looks at the image and its title. Free audits read a smaller copy of the image. In a project, an audit reads the full image, also checks its text, your rules and your channel style, and you apply its fixes in one click.',
    /** The price of the audit of a project, after the words above. */
    projectPrice: (credits: string) => `It costs ${credits}.`,
    submit: 'Audit thumbnail',
    working: 'Auditing your thumbnail…',
    noneLeft: 'No audits left today.',
    noFreeLeft: 'No free audits left today.',
    signIn: 'Sign in',
    createAccount: 'Create a free account',
  },
  /** What a video is about; it decides what the thumbnail is compared with. */
  categories: [
    'Gaming', 'Tech', 'AI', 'Finance', 'Crypto', 'Business', 'Entrepreneurship', 'Education', 'Science', 'Productivity',
    'Fitness', 'Health', 'Cooking', 'Travel', 'Beauty', 'Fashion', 'Music', 'Sports', 'Comedy', 'Vlogs', 'Podcast', 'Cars',
    'Real Estate', 'News', 'Politics',
  ],

  result: {
    image: 'Audited thumbnail',
    newAudit: 'New audit',
    larger: 'View larger',
    smaller: 'View smaller',
    original: 'Open original',
    score: 'Score',
    outOf: '/ 10',
    outOfSpoken: 'out of 10',
    words: { excellent: 'Excellent', good: 'Good', average: 'Average', weak: 'Weak' },
    scoreInfo: (category: string) => `An AI estimate from the image${category ? `, compared with ${category} videos` : ''}. Not a measured click rate.`,
    fixes: 'What to fix',
    moreFixes: (count: number) => `Show ${count} more`,
    noFixes: 'Nothing to fix.',
    /** The same way on when there is nothing to fix. */
    another: 'Make another version',
    fix: 'Fix it in a project',
    tooMany: 'Untick some fixes: they are too long for one project.',
    notSaved: 'This browser couldn’t keep the fixes. Allow site storage, then try again.',
    withoutImage: 'Try without the image',
    problems: 'What holds it back',
    strengths: 'What works',
  },
  opinions: {
    title: 'Audience opinions',
    source: 'Simulated by AI, not measured',
    would: (yes: number, all: number) => `${yes} of ${all} would click`,
    yes: 'Would click',
    no: 'Would skip',
    partial: (given: number, asked: number) => (given
      ? `Only ${given} of ${asked} viewers gave an opinion of their own. Audit again to ask the others.`
      : 'No viewer gave an opinion, so you didn’t pay for them. Audit again to ask them.'),
  },
  history: {
    signIn: 'Sign in to see your past audits',
    list: 'Past audits',
    show: 'Show',
    all: 'All',
    thumbnails: 'Thumbnails',
    channels: 'Channels',
    category: 'Category',
    anyCategory: 'All categories',
    /** The name of an audit whose category is not known. */
    thumbnail: 'Thumbnail',
    /** The result of an audit made in a project, which gives fixes and no score. */
    fixes: (count: number) => (count ? plural(count, 'fix', 'fixes') : 'Ready'),
    /** A channel audit without its report yet. */
    running: 'In progress',
    unknown: 'No result yet',
    stopped: 'Did not finish',
    opened: 'Thumbnail audit',
    failed: 'Your past audits couldn’t load.',
    openFailed: 'This audit couldn’t open.',
    empty: 'No audits yet',
    auditThumbnail: 'Audit a thumbnail',
    auditChannel: 'Audit a channel',
    noMatch: 'No audits match',
    clearFilters: 'Clear filters',
  },
} as const;
