import type { CreditLedgerEntry } from '../../types/ctr';
import { formatMoney } from '../../utils/money';
import { planCredits } from '../copy/settings';

const { entries: text } = planCredits;

/** What a person thinks of as credits in or out. Credits held and spent by work are left out. */
const TYPES = new Set(['purchase', 'grant', 'refund', 'adjustment']);
const GRANTS: ReadonlyMap<unknown, string> = new Map([
  ['subscription', text.subscription],
  ['bonus', text.bonus],
  ['referral', text.referral],
  ['signup_grant', text.signup_grant],
]);

export const creditEntries = (ledger: CreditLedgerEntry[] | undefined) => (ledger ?? []).filter((entry) => entry.type && TYPES.has(entry.type));

export function creditEntryLabel(entry: CreditLedgerEntry): string {
  if (entry.type === 'purchase') return text.purchase;
  if (entry.type === 'refund') return text.refund;
  // A refunded or disputed purchase takes its credits back as an adjustment.
  if (entry.type === 'adjustment') return entry.metadata?.creditPurchaseId ? text.refund : text.adjustment;
  return GRANTS.get(entry.metadata?.source) ?? text.other;
}

/** What was paid, for a purchase that says it. */
export function creditEntryPrice({ metadata }: CreditLedgerEntry): string | null {
  return typeof metadata?.priceCents === 'number' && typeof metadata.currency === 'string' ? formatMoney(metadata.priceCents, metadata.currency) : null;
}
