/** What a new account gets, and what it costs after. */
interface Trial { days: number; videos: number }
const trial = ({ days, videos }: Trial) => `try any plan free for ${days} day${days === 1 ? '' : 's'}, with thumbnails for ${videos} video${videos === 1 ? '' : 's'} included`;

export const offer = {
  freeCredits: (credits: number) => `${credits} free credits`,
  terms: (days: number, usage: boolean) => `Use them${usage ? ' for about 2 videos' : ''} within ${days} days. No card or subscription required.`,
  givenOut: 'Today’s welcome credits are all given. Create your account now and get them tomorrow.',
  newAccounts: (credits: number) => `New accounts get ${credits} free credits.`,
  newAccountsUse: (credits: number) => `New accounts get ${credits} free credits, enough for one thumbnail, one edit and an audit.`,
  freeThenTrial: (value: Trial) => `The account is free. Then ${trial(value)}. Cancel before day ${value.days + 1} and you pay nothing.`,
  freeAfterTrial: (value: Trial) => `The account is free. After signing up, ${trial(value)}.`,
  freeThenCredits: 'The account is free. Creating and editing use credits from a plan or a pack.',
  tomorrow: 'tomorrow',
  onDay: (day: string) => `on ${day}`,
  deferred: (credits: number | null, when: string) => `Today’s welcome credits are all given. Your ${credits ? `${credits} credits` : 'welcome credits'} will be added ${when}.`,
  auditsUsedUp: {
    credits: (credits: number) => `Free audits are used up for today. Create a free account to get ${credits} credits.`,
    trial: (days: number) => `Free audits are used up for today. Create a free account, then try any plan free for ${days} days to keep auditing.`,
    plain: 'Free audits are used up for today. Create a free account to keep auditing with credits.',
  },
} as const;
