import type { Pass } from '../../../types/pass';
import { displayedUnitPrice, pricingOf, type PassPricingDto } from '../../../utils/passPricing';

/** An amount as it is charged: "$44.00". */
export function money(cents: number, currency?: string): string {
  try {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: (currency || 'EUR').toUpperCase(), minimumFractionDigits: 2 }).format(cents / 100);
  } catch {
    return (cents / 100).toFixed(2);
  }
}

export const canBuy = (pass: Pass, pricing: PassPricingDto = pricingOf(pass)): boolean =>
  pass.can_purchase === true && pricing.state === 'on_sale' && (pass.publish_status === undefined || pass.publish_status === 'published');

/** The passes nobody has bought yet, whatever their price. Null when the pass has no number of its own. */
export function leftToBuy(pass: Pass): number | null {
  if (pass.available_count != null) return Math.max(0, pass.available_count);
  if (pass.supply_cap && pass.supply_cap > 0) return Math.max(0, pass.supply_cap - (pass.sold_count ?? pass.minted_count ?? 0));
  return null;
}

/** One pass, at the price of the moment. */
export function unitPriceOf(pass: Pass, pricing: PassPricingDto = pricingOf(pass)): string {
  const cents = displayedUnitPrice(pricing, pass.price_cents) ?? pass.price_cents;
  return pricing.mode === 'tiered' && cents != null ? money(cents, pass.currency) : pass.formatted_price;
}
