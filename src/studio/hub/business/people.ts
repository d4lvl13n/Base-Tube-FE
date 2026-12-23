/** What the screens say about one customer. */
import { hubBusiness } from '../../copy/hubBusiness';
import type { AccessState, CustomerRow, EmailHiddenReason } from '../../../types/creatorBusiness';

const words = hubBusiness.customers;

export const ACCESS_LABELS: Record<AccessState, string> = words.access;

export interface HoldingText {
  /** What they can open now: "2 passes", "No pass now". */
  main: string;
  /** Only when it differs from what they bought: "1 more refunded or disputed", "Refunded", "No longer has access". */
  note: string | null;
}

/**
 * What a customer HAS, in a creator's words. A pass they bought and no longer hold had every
 * purchase of it refunded or disputed (any other paid purchase still gives access).
 */
export function holdingText(row: Pick<CustomerRow, 'passesBought' | 'passesHeld' | 'accessState'>): HoldingText {
  if (row.passesHeld <= 0) {
    const note = row.accessState === 'refunded' ? words.access.refunded : row.accessState === 'disputed' ? words.disputedByBank : words.noLongerAccess;
    return { main: words.noPassNow, note };
  }
  const lost = row.passesBought - row.passesHeld;
  return { main: hubBusiness.passes(row.passesHeld), note: lost > 0 ? words.lost(lost) : null };
}

/** Why a customer's email is not on screen. */
export const emailHiddenText = (reason: EmailHiddenReason | null): string => words.emailHidden[reason ?? 'other'] ?? words.emailHidden.other;

/** "Opened 3 of 5 videos" / "Not opened yet". */
export const videosOpenedText = (opened: number, total: number): string => (opened <= 0 ? words.notOpened : words.opened(opened, total));
