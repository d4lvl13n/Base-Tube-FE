import { site } from './site';
import { watch } from './watch';

/** One pass on the public site: its sale page, paying for it, watching it. The legal sentences are in `constants/passConsent`. */
const number = (value: number) => value.toLocaleString('en-US');
const passes = (value: number) => `${number(value)} ${value === 1 ? 'pass' : 'passes'}`;

export const pass = {
  untitled: site.pass.untitled,
  failed: 'Couldn’t load this pass.',
  missing: 'This pass isn’t available',
  find: 'Discover passes',

  sale: {
    buy: 'Buy',
    buyMore: 'Buy more',
    watch: site.home.watch,
    /** How many can still be bought. */
    left: (left: number, cap: number) => `${number(left)} of ${number(cap)} left`,
    contents: 'In this pass',
    about: 'About this pass',
    questions: 'Questions',
    faq: {
      get: {
        ask: 'What do I get?',
        answer: 'Every video in this pass, to watch as often as you like. It has no end date. Access stops only if you resell the pass, or if the payment is refunded or disputed.',
      },
      wallet: {
        ask: 'Do I need a crypto wallet?',
        answer: 'No. Pay by card and watch as soon as the payment is confirmed. You can move the pass to a wallet of yours later, from your profile. With a wallet on Base, you can also pay in USDC.',
      },
      resell: {
        ask: 'Can I resell it?',
        yes: (split: string) => `Yes, on Base.Tube, at the price you choose. The person who buys it can then watch, and you no longer can. ${split}`,
        no: 'Not this one, for now.',
      },
    },
  },

  pay: {
    title: 'Buy this pass',
    failed: 'Couldn’t open the payment.',
    method: 'Pay with',
    methods: { card: 'Card', crypto: 'Crypto' },
    quantity: 'Passes',
    fewer: 'One less',
    more: 'One more',
    total: 'Total',
    prices: 'All prices',
    tier: (size: number) => passes(size),
    now: 'Now',
    sold: 'Sold',
    withCard: 'Continue to payment',
    withWallet: 'Pay with your wallet',
    connect: 'Connect a wallet',
    creatorsSee: 'What creators see',
    testNetwork: 'Test network: no real money is used.',
    limit: (sentence: string) => `${sentence}.`,
    newPrice: (sentence: string) => `${sentence} Press the button again to buy at this price.`,
    /** What happens after the press, when a wallet pays. */
    steps: {
      reserving: 'Holding your pass…',
      signing: 'Confirm in your wallet',
      sending: 'Sending the payment…',
      confirming: 'Confirming the payment…',
    },
    canClose: 'You can close this page. The payment goes on.',
    transaction: 'See the transaction',
    done: 'This pass is yours',
    notDone: 'The payment didn’t go through',
    again: 'Try again',
  },

  paid: {
    checking: 'Confirming your payment…',
    late: 'This takes longer than usual. You can leave this page: the pass appears in your profile once it is paid.',
    toPasses: 'My passes',
    title: 'It’s yours',
    watch: site.home.watch,
    unknown: 'Couldn’t check your payment',
    back: 'Back to the pass',
    refused: {
      failed: 'The payment didn’t go through',
      expired: 'The time to pay ran out',
      refunded: 'This payment was refunded',
      disputed: 'This payment is disputed',
    },
  },

  watch: {
    yours: 'Your other passes',
    sameCreator: (name: string) => `More passes from ${name}`,
    playing: 'Playing',
    locked: 'Not open to you',
    failed: watch.player.failed,
    controls: {
      play: 'Play',
      pause: 'Pause',
      next: 'Next video',
      mute: 'Mute',
      unmute: 'Unmute',
      place: 'Place in the video',
      speed: 'Speed',
      full: 'Full screen',
      leaveFull: 'Leave full screen',
    },
    again: 'Watch again',
    next: (title: string) => `Next: ${title}`,
  },

  resale: {
    label: 'Pass resale',
    buy: 'Buy from a holder',
    sell: 'Resell your pass',
    lowest: (price: string) => `From ${price}`,
    none: 'No holder is selling right now.',
    last: (price: string) => `Last sold for ${price}`,
    claimFirst: 'Move your pass to your wallet from your profile before you resell it.',
    which: 'Pass number',
    named: (id: string) => `#${id}`,
    price: 'Price in USDC',
    list: 'Put on sale',
    split: (you: string, creator: string, platform: string) => `You keep ${you}. The creator gets ${creator} and Base.Tube ${platform}.`,
    mine: 'Yours',
    cancel: 'Stop selling',
    resume: 'Resume checkout',
    reserved: 'Reserved',
    reserve: 'Reserve pass',
    pay: (price: string) => `Pay ${price}`,
    until: (time: string) => `Reserved until ${time}`,
    check: 'Check payment',
    ready: 'Your pass is ready to watch.',
    refunded: 'Your payment was refunded.',
    refundDue: 'Your payment needs a refund. Keep the transaction number and write to Base.Tube support.',
    failures: {
      price: 'Connect your wallet and enter a price of at least 1 USDC.',
      wrongWallet: 'Connect the wallet you used to reserve this pass.',
      expired: 'This reservation ran out. Reserve the pass again.',
      network: 'This payment network isn’t supported.',
      reconnect: 'Reconnect the wallet that reserved this pass.',
      unknown: 'Try again.',
    },
  },
} as const;
