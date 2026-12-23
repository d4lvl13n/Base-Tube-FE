/** Plans, credit packs, payment. */
const count = (value: number) => value.toLocaleString('en-US');
const thumbnails = (value: number) => `${count(value)} ${value === 1 ? 'thumbnail' : 'thumbnails'}`;
const months = (value: number) => (value === 1 ? '1 month' : `${value} months`);

export const billing = {
  /** All of these credits, spent on new thumbnails only. */
  upTo: (value: number) => `Up to ${thumbnails(value)}`,
  upToMonthly: (value: number) => `Up to ${thumbnails(value)} a month`,
  credits: (value: number) => `${count(value)} ${value === 1 ? 'credit' : 'credits'}`,
  creditsMonthly: (value: number) => `${count(value)} credits a month`,
  /** "Up to" counts thumbnails only: the same credits also pay for edits and audits, and this says so. */
  costs: (thumbnail: number, edit: number, audit: number) =>
    `Thumbnails, edits and audits use the same credits: ${count(thumbnail)} for a thumbnail, ${count(edit)} for an edit, ${count(audit)} or more for an audit.`,
  /** While those prices are not known. */
  shared: 'Edits and audits use the same credits as thumbnails.',
  stripe: 'Secure payment by Stripe.',
  perInterval: { month: '/month', year: '/year' },
  checkoutFailed: 'Checkout did not open. Please try again.',
  checkoutUnavailable: 'Checkout is not available right now. Please try again in a moment.',

  pricing: {
    title: 'Plans and credits',
    plans: 'Plans',
    loading: 'Loading plans',
    failed: 'Plans did not load. Please try again.',
    interval: 'Billing period',
    month: 'Monthly',
    year: 'Yearly',
    save: (percent: number) => `Save ${percent}%`,
    saveUpTo: (percent: number) => `Save up to ${percent}%`,
    perMonth: '/month',
    billedMonthly: 'Billed monthly',
    billedYearly: (price: string) => `Billed ${price} once a year`,
    current: 'Current plan',
    start: (plan: string) => `Start ${plan}`,
    switchTo: (plan: string) => `Switch to ${plan}`,
    switchToInterval: { month: 'Switch to monthly', year: 'Switch to yearly' },
    channelStyles: (value: number) => (value === 1 ? '1 channel style' : `${count(value)} channel styles`),
    exists: 'You already have a plan.',
    /** Lines the server still writes with words the Studio no longer uses. */
    words: {
      'Thumbnail Studio with your brand kit and face': 'Your face, your logo and your colors',
      '3 variants per video for YouTube A/B tests': '3 versions per video for YouTube A/B tests',
      'Attention audit on every thumbnail': 'An audit for every thumbnail',
    } as Record<string, string>,
    cancelled: 'You left checkout. Nothing was charged.',
    noTrial: 'The free trial is for accounts that never had a plan. Pick a plan below.',
    pickAgain: (reason: string) => `${reason} Pick your plan again below.`,
    rollover: (value: number) =>
      value > 0 ? `Plan credits you don't use carry over for ${months(value)}.` : "Plan credits don't carry over to the next month.",
    cancelAnyTime: 'Cancel any time.',
    free: {
      name: 'Free',
      noCard: 'No card needed',
      action: 'Create my first thumbnail',
      once: (credits: number) => `${count(credits)} credits, once`,
      within: (days: number) => `Use them within ${days} days`,
    },
    packs: 'Credit packs',
    packsNote: 'Pay once, with or without a plan. Pack credits never expire.',
    policies: 'Billing policies',
    terms: 'Terms',
    privacy: 'Privacy',
    refunds: 'Refunds',
  },

  trial: {
    action: (days: number) => `Start ${days}-day free trial`,
    actionOf: (days: number, plan: string) => `Start ${days}-day free trial of ${plan}`,
    title: (plan: string, days: number) => `Try ${plan} free for ${days} days`,
    then: (price: string) => `Then ${price}`,
    terms: (credits: number, days: number) =>
      `Every plan starts with ${count(credits)} credits, free for ${days} ${days === 1 ? 'day' : 'days'}. A card is required. Cancel before day ${days + 1} and you pay nothing.`,
    row: (credits: number, price: string, days: number) =>
      `${count(credits)} credits. Then ${price}. Cancel before day ${days + 1} and you pay nothing.`,
  },

  packs: {
    loading: 'Loading credit packs',
    failed: 'Credit packs did not load. Please try again.',
    none: 'No credit packs are available right now.',
    bestValue: 'Best value',
    tooSmall: 'Not enough for this',
    buy: (credits: number, price: string) => `Buy ${count(credits)} credits for ${price}`,
  },

  dialog: {
    title: 'Get more credits',
    group: 'What to buy',
    have: (credits: number) => `You have ${count(credits)} ${credits === 1 ? 'credit' : 'credits'}.`,
    costs: (action: string, credits: number, available: number | null) =>
      `${action} costs ${count(credits)} credits.${available === null ? '' : ` You have ${count(available)}.`}`,
    monthly: (credits: number) => `${count(credits)} credits every month`,
    planMakes: (plan: string, value: number | null) => (value === null ? `${plan} plan` : `${plan} plan, up to ${thumbnails(value)}`),
    startPlan: (plan: string, price: string) => `Start ${plan} for ${price}`,
    buyNothing: 'Buy credits',
    neverExpire: 'Pack credits never expire.',
    comeBack: "Secure payment by Stripe. You'll come back to this page.",
    savedCard: 'Paid with your saved payment method.',
    compare: 'Compare plans',
  },

  upgrade: {
    to: (plan: string) => `Upgrade to ${plan}`,
    /** The charge is on the button: the click pays it. */
    toAndPay: (plan: string, charge: string | null) => `Upgrade to ${plan}, ${charge ? `pay ${charge} now` : 'nothing to pay now'}`,
    payNow: (charge: string | null) => (charge ? `Upgrade, pay ${charge} now` : 'Upgrade, nothing to pay now'),
    /** The same, where a column is narrow. */
    payNowShort: (charge: string | null) => (charge ? `Pay ${charge} now` : 'Nothing to pay now'),
    now: ' now',
    nothing: 'Nothing now',
    then: (price: string) => `then ${price}`,
    /** Under the button: what the click brings, and what is charged after. */
    follows: (added: number | null, monthly: string) => `${added ? `Adds ${count(added)} credits, then` : 'Then'} ${monthly}`,
    adds: (added: number, monthly: number) => `${count(added)} credits now, then ${count(monthly)} a month`,
    changed: (charge: string) => `The amount changed. It is now ${charge}.`,
    declined: 'Your card was declined. Update it in Manage billing.',
    failed: 'The upgrade did not go through. Please try again.',
    unavailable: 'This upgrade is not available right now.',
    done: (plan: string) => `You're on ${plan} now.`,
  },

  portal: {
    manage: 'Manage or cancel',
    billing: 'Manage billing',
    failed: 'Billing did not open. Please try again.',
    unavailable: 'Billing is not available right now. Please try again in a moment.',
  },

  /** Where an account's credits come from. */
  origin: {
    plan: (plan: string) => `${plan} plan`,
    subscription: (credits: number, until: string) =>
      `${count(credits)} from your subscription${until ? `, valid until ${until}` : ''}`,
    welcome: (credits: number, until: string) => `${count(credits)} welcome credits${until ? `, valid until ${until}` : ''}`,
    lot: (credits: number, until: string) => `${count(credits)} until ${until}`,
    other: (credits: number) => `${count(credits)} from packs and gifts, no expiry`,
    settings: 'Subscription settings',
  },

  packSuccess: {
    waiting: 'Adding your credits…',
    added: (credits: number) => `${count(credits)} credits added`,
    balance: (credits: number) => `You have ${count(credits)} credits.`,
    slow: 'Still waiting for your credits',
    slowText: 'Your credits have not appeared yet. Check again, or look in Settings, under Plan and credits. Do not start another checkout.',
    noSessionText: 'This page opens after you buy credits.',
    seePacks: 'See credit packs',
    signedOut: 'Sign in to see your credits',
    signedOutText: 'Your payment is safe. Sign in with the account you bought them with.',
    error: "Couldn't read your credits",
    errorText: 'Your payment is safe. Check again in a minute.',
  },
  success: {
    waiting: 'Confirming your plan…',
    waitingText: 'This usually takes a few seconds.',
    onPlan: (plan: string) => `You're on ${plan}`,
    received: (credits: number, makes: number | null) => `${count(credits)} plan credits are ready${makes === null ? '' : `, enough for up to ${thumbnails(makes)}`}.`,
    trial: (plan: string) => `Your free trial of ${plan} has started`,
    trialReceived: (credits: number, makes: number | null) => `${count(credits)} trial credits are ready${makes === null ? '' : `, enough for up to ${thumbnails(makes)}`}.`,
    trialUntil: (date: string) =>
      `Nothing is charged before ${date}. Cancel before ${date} in Settings, under Plan and credits, and you pay nothing.`,
    trialNoDate: 'Nothing is charged until your trial ends. Cancel before then in Settings, under Plan and credits, and you pay nothing.',
    slow: 'Still waiting for your plan',
    slowText: 'Your plan and credits have not appeared yet. Check again, or look in Settings, under Plan and credits. Do not start another checkout.',
    checkAgain: 'Check again',
    noSession: 'No payment to confirm',
    noSessionText: 'This page opens after you subscribe to a plan.',
    seePlans: 'See plans',
    signedOut: 'Sign in to see your plan',
    signedOutText: 'Your payment is safe. Sign in with the account you subscribed with.',
    signIn: 'Sign in',
    error: "Couldn't read your plan",
    unreadable: 'Your plan could not be read just now.',
    errorText: (reason: string) => `${reason} Your payment is safe. Check again in a minute.`.trim(),
    reference: (id: string) => `Payment reference ${id}`,
    /** The way on, by where it leads. */
    back: {
      create: 'Back to Create',
      project: 'Back to your project',
      batch: 'Back to your videos',
      audit: 'Back to your audit',
      images: 'Back to your images',
      settings: 'Back to settings',
      other: 'Back to where you were',
      library: 'Go to your library',
    },
  },

  /** The line under the landing page's start button, kept word for word: that page is not part of the Studio. */
  start: {
    // design-check: allow the landing page's own punctuation
    welcome: (credits: number, days: number) => `${credits} free credits for ${days} days · No card required`,
    // design-check: allow the landing page's own punctuation
    plan: (plan: string, makes: string, price: string) => `${plan}: ${makes} for ${price} · Cancel any time`,
  },
} as const;
