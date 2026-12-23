/** Can this pass be bought, and what fixes it when it cannot. */
import { hubBusiness } from '../../copy/hubBusiness';
import type { PassRow, PurchaseBlockCode } from '../../../types/creatorBusiness';
import { screenWords } from './earnings';

const words = hubBusiness.sale;

/** Where BaseTube answers creators (the address the account notices use). */
export const BASETUBE_CONTACT_EMAIL = 'hello@base.tube';

export type SaleTone = 'on_sale' | 'draft' | 'publishing' | 'failed' | 'stopped' | 'blocked';

/**
 * What fixes a blocked pass:
 *   link   an app page (internal) or a mailto: to BaseTube (external) when only BaseTube can fix it;
 *   resume the creator's own pause: "Resume sales" runs right there.
 */
export type SaleFix =
  | { kind: 'link'; label: string; href: string; external: boolean }
  | { kind: 'resume'; label: string; passId: string };

export interface SaleState {
  /** The API's own words for the state ("On sale", "Sales paused", "Cannot be bought yet"…). */
  label: string;
  onSale: boolean;
  tone: SaleTone;
  /** Why nobody can buy it; null when it is on sale. */
  reason: string | null;
  /** BaseTube's own reason when BaseTube paused the sales and wrote one. */
  basetubeReason: string | null;
  /** What fixes it, when there is something to do; null otherwise. */
  fix: SaleFix | null;
}

/** Why nobody can buy a pass, in our words: the API only gives the code. */
export const blockReason = (code: PurchaseBlockCode | null): string => (code && words.blocks[code]) || words.cannotBuy;

/** A mail to BaseTube with its subject filled in. */
export const contactHref = (subject: string): string => `mailto:${BASETUBE_CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}`;

const contact = (subject: string): SaleFix => ({ kind: 'link', label: words.contact, href: contactHref(subject), external: true });
const page = (label: string, href: string): SaleFix => ({ kind: 'link', label, href, external: false });

const TONES: Record<PassRow['status'], SaleTone> = {
  on_sale: 'on_sale',
  draft: 'draft',
  publishing: 'publishing',
  publish_failed: 'failed',
  paused: 'stopped',
  paused_by_basetube: 'blocked',
  sold_out: 'stopped',
  sales_off: 'blocked',
  not_available: 'blocked',
};

/** What a channel needs before it can sell: a part of the Business page. */
export const READINESS_ID = 'selling-readiness';
export const readinessHref = (channelId: number | null | undefined): string =>
  `/creator-hub/business${channelId ? `?channel=${channelId}` : ''}#${READINESS_ID}`;

type Subject = Pick<PassRow, 'passId' | 'title' | 'status' | 'statusLabel' | 'purchaseBlock'> & Partial<Pick<PassRow, 'channelId' | 'salePause'>>;

function fixFor(pass: Subject, videoCount: number | undefined): SaleFix | null {
  const { code } = pass.purchaseBlock;
  const id = encodeURIComponent(pass.passId);
  const title = pass.title || words.myPass;
  // Being published right now: nothing to do but wait.
  if (pass.status === 'publishing') return null;
  if (pass.status === 'draft' || pass.status === 'publish_failed' || code === 'PASS_NOT_PUBLISHED') {
    return page(words.finishPublishing, `/creator-hub/create-content-pass?draft=${id}`);
  }
  switch (code) {
    case 'PASS_CONTENT_INVALID': return page(videoCount === 0 ? words.addVideo : words.fixVideos, `/creator-hub/passes/${id}#pass-videos`);
    case 'PASS_SALE_INACTIVE': return { kind: 'resume', label: words.resume, passId: pass.passId };
    case 'PASS_SALE_PAUSED_BY_BASETUBE': return contact(words.pausedSubject(title));
    case 'PASS_CHANNEL_NOT_APPROVED': return page(words.seeMissing, readinessHref(pass.channelId));
    case 'PASS_NOT_ONCHAIN': return contact(words.paymentSubject(title));
    default: return null;
  }
}

/**
 * The real state of a pass from the business API: "On sale" only when someone can buy it right
 * now (`purchaseBlock.canPurchase`), else the reason and the action that fixes it. A contact
 * link to BaseTube is left only for what truly needs BaseTube (its own pause, an unfinished
 * payment setup); everything else has a real action.
 */
export function saleState(pass: Subject, options: { videoCount?: number } = {}): SaleState {
  const block = pass.purchaseBlock;
  const onSale = block.canPurchase && pass.status === 'on_sale';
  const tone = TONES[pass.status] ?? 'blocked';
  return {
    // Never "On sale" when nobody can buy it.
    label: !onSale && pass.status === 'on_sale' ? words.cannotBuy : screenWords(pass.statusLabel),
    onSale,
    tone: !onSale && tone === 'on_sale' ? 'blocked' : tone,
    reason: onSale || !block.code ? null : blockReason(block.code),
    basetubeReason: pass.salePause?.by === 'basetube' ? pass.salePause.reason : null,
    fix: onSale ? null : fixFor(pass, options.videoCount),
  };
}
