import type { Pass } from '../../../types/pass';
import { isTieredPass, priceRangeText } from '../../../utils/passPricing';
import { hubPasses } from '../../copy/hubPasses';
import { formatMinor } from '../business/businessFormat';

/** Passes sold, with the ones in a checkout: the server counts both. */
export const soldCount = (pass: Pass): number => pass.sold_count ?? pass.minted_count ?? 0;

/** "23 of 200" when the pass has a cap, "23 sold" otherwise. */
export const soldText = (sold: number, cap: number | null | undefined): string => (cap ? hubPasses.soldOf(sold, cap) : hubPasses.sold(sold));

/** A pass with no `publish_status` predates the drafts and is published. */
export const isPublished = (pass: Pass): boolean => !pass.publish_status || pass.publish_status === 'published';

export const draftHref = (pass: Pass): string => `/creator-hub/create-content-pass?draft=${pass.id}`;

/** Where a pass opens: its page, or the page that finishes its draft. */
export const passHref = (pass: Pass): string => (isPublished(pass) ? `/creator-hub/passes/${pass.id}` : draftHref(pass));

export const publicPassPath = (pass: Pass): string => `/p/${pass.slug || pass.id}`;

export const publicPassUrl = (pass: Pass): string => `${window.location.origin}${publicPassPath(pass)}`;

/** The picture of its first video stands for a pass. */
export const passImage = (pass: Pass): string => pass.videos?.[0]?.thumbnail_url || '/assets/Content-pass.webp';

/**
 * A pass's price: from the business figures when they are here (they carry the currency's own
 * decimals), else its cents. A price that rises by tiers shows its range: "EUR 5 – 25".
 */
export const passPriceText = (
  pass: Pick<Pass, 'price_cents' | 'currency' | 'price_tiers' | 'pricing'>,
  businessPrice?: { amount: number; currency: string; decimals: number } | null,
): string => {
  if (isTieredPass(pass)) return priceRangeText(pass);
  const { amount, currency, decimals } = businessPrice ?? { amount: pass.price_cents ?? 0, currency: pass.currency || 'EUR', decimals: 2 };
  return formatMinor(amount, currency, decimals, { locale: 'en-US' });
};

/** "1:02:05", "4:09". Null when the length is not known. */
export const formatDuration = (seconds: number | null | undefined): string | null => {
  if (!seconds || seconds <= 0) return null;
  const total = Math.round(seconds);
  const [hours, minutes, secs] = [Math.floor(total / 3600), Math.floor((total % 3600) / 60), total % 60];
  const pad = (n: number) => n.toString().padStart(2, '0');
  return hours > 0 ? `${hours}:${pad(minutes)}:${pad(secs)}` : `${minutes}:${pad(secs)}`;
};
