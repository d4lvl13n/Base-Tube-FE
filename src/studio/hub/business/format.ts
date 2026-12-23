/**
 * Numbers, money and dates as the business screens write them. Pure functions, unit-tested.
 *
 * Money rules (same as the API): an amount is integer MINOR units of ONE currency plus that
 * currency's `decimals` (2 for EUR / USD, 6 for USDC). Never divide by 100 blindly, never add
 * two currencies together, and always show the currency code.
 *
 * The screens are in US English, so are their numbers and dates, whatever the browser says.
 */
export const LOCALE = 'en-US';

/** Minor units to the currency's own unit: 12_500_000 USDC atoms → 12.5. */
export const toMajor = (minor: number, decimals: number): number => minor / Math.pow(10, Math.max(0, decimals));

export interface MoneyFormatOptions {
  locale?: string;
  /** "+EUR 3.00" / "-EUR 3.00" (zero stays unsigned). */
  signed?: boolean;
}

/** Keeps the code and the amount on one line. */
const NBSP = '\u00a0';

/** The amount alone, with the locale's digits: at least 2 decimals, up to the currency's own. */
const amountText = (absMajor: number, decimals: number, locale = LOCALE): string =>
  new Intl.NumberFormat(locale, {
    minimumFractionDigits: Math.min(2, Math.max(0, decimals)),
    maximumFractionDigits: Math.max(0, decimals),
  }).format(absMajor);

/**
 * ONE money format everywhere, for every currency: the code, a space, the amount.
 * "EUR 12.50", "USD 81.00", "USDC 202.50", "USDC 0.004" (at least 2 decimals, up to the
 * currency's own, so a small crypto amount is never rounded away). Never a symbol, never the
 * code after the number.
 */
export function formatMinor(minor: number, currency: string, decimals: number, options: MoneyFormatOptions = {}): string {
  const code = (currency || '').toUpperCase();
  const amount = amountText(Math.abs(toMajor(minor, decimals)), decimals, options.locale);
  // Minor units are whole numbers shown in full: zero is exactly 0, and stays unsigned.
  const sign = minor === 0 ? '' : minor < 0 ? '-' : options.signed ? '+' : '';
  return `${sign}${code ? `${code}${NBSP}` : ''}${amount}`;
}

export const formatCount = (n: number, locale = LOCALE): string => new Intl.NumberFormat(locale).format(n);

/** 0.125 → "12.5%". */
export const formatRatio = (ratio: number, locale = LOCALE): string =>
  new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 1 }).format(ratio);

/** part / whole, or null when there is no whole to compare with. */
export const stepConversion = (part: number, whole: number | null | undefined): number | null =>
  whole === null || whole === undefined || whole <= 0 ? null : part / whole;

/** "1 purchase" / "3 purchases". */
export const plural = (n: number, one: string, many: string, locale?: string): string =>
  `${formatCount(n, locale)} ${n === 1 ? one : many}`;

const moment = (iso: string | null | undefined, locale: string, options: Intl.DateTimeFormatOptions): string => {
  const date = iso ? new Date(iso) : null;
  if (!date || Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: 'numeric', ...options }).format(date);
};

/** A moment (ISO, UTC) in the viewer's own time zone: "Nov 12, 2026". */
export const formatMomentDate = (iso: string | null | undefined, locale = LOCALE): string => moment(iso, locale, {});

/** The same with the time: "Nov 12, 2026, 02:05 PM". */
export const formatMoment = (iso: string | null | undefined, locale = LOCALE): string =>
  moment(iso, locale, { hour: '2-digit', minute: '2-digit' });
