/** The creator's money, one currency at a time: this period, the one before, its chart, and what moved it. */
import { hubBusiness } from '../../copy/hubBusiness';
import type { DailyPoint, Definitions, MoneyLine } from '../../../types/creatorBusiness';
import { formatMinor, toMajor } from './format';

const words = hubBusiness.money;

/** The name of the creator's money on every screen (the API calls it `proceeds` / "your share"). */
export const EARNINGS_LABEL = hubBusiness.earnings;

export interface MoneyPair {
  currency: string;
  decimals: number;
  current: MoneyLine | null;
  previous: MoneyLine | null;
}

/**
 * A currency that has something in the selected period (a purchase, or an amount): it gets its
 * own number and chart. One seen only in the previous period gets a quiet line (`idleCurrencyText`).
 */
export const isActivePair = (pair: MoneyPair): boolean =>
  pair.current !== null && (pair.current.purchases > 0 || pair.current.proceeds !== 0);

/** "No USD sales in this period (USD 32.40 in the previous 30 days)." Null when there is nothing to say. */
export function idleCurrencyText(pair: MoneyPair, comparisonLabel: string | null): string | null {
  if (isActivePair(pair)) return null;
  const { currency, decimals, previous } = pair;
  if (!comparisonLabel || !previous || (previous.proceeds === 0 && previous.purchases === 0)) return words.noSales(currency);
  return words.noSalesBefore(currency, formatMinor(previous.proceeds, currency, decimals), comparisonLabel);
}

/** The currencies of this period and the previous one, side by side, sorted by code. */
export function pairMoneyLines(current: readonly MoneyLine[], previous: readonly MoneyLine[]): MoneyPair[] {
  const byCode = new Map<string, MoneyPair>();
  current.forEach((line) => {
    byCode.set(line.currency, { currency: line.currency, decimals: line.decimals, current: line, previous: null });
  });
  previous.forEach((line) => {
    const pair = byCode.get(line.currency);
    if (pair) pair.previous = line;
    else byCode.set(line.currency, { currency: line.currency, decimals: line.decimals, current: null, previous: line });
  });
  return Array.from(byCode.values()).sort((a, b) => a.currency.localeCompare(b.currency));
}

export interface ChartDay {
  /** First day of the point inside the period. */
  day: string;
  /** Last day of the point inside the period (= day for a daily point). */
  end: string;
  /** In the currency's own unit (12.5 = EUR 12.50), for the chart axis only. */
  proceeds: number;
  proceedsMinor: number;
  purchases: number;
}

export interface CurrencySeries {
  currency: string;
  decimals: number;
  days: ChartDay[];
}

/**
 * One series per currency, one entry per point of the API's series (a day, a week or a month:
 * the API sends every point of the period, empty ones included), zero where nothing was paid
 * in that currency.
 */
export function currencySeries(daily: readonly DailyPoint[]): CurrencySeries[] {
  const currencies = new Map<string, number>();
  daily.forEach((point) => point.money.forEach((line) => currencies.set(line.currency, line.decimals)));
  return Array.from(currencies.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([currency, decimals]) => ({
      currency,
      decimals,
      days: daily.map((point) => {
        const entry = point.money.find((line) => line.currency === currency);
        const minor = entry?.proceeds ?? 0;
        return { day: point.day, end: point.end, proceeds: toMajor(minor, decimals), proceedsMinor: minor, purchases: entry?.purchases ?? 0 };
      }),
    }));
}

/** "3 older purchases have no recorded amount" (counted, never summed). */
export const amountUnknownText = (count: number): string => words.amountUnknown(count);

/**
 * Why the earnings of one currency moved, in a few quiet lines: refunds, small refunds that kept
 * the access, bank disputes, and purchases with no recorded amount. No fee, no gross: the creator
 * reads earnings only. An amount that was not recorded is said, never shown as 0.
 */
export function quietMoneyLines(line: MoneyLine): string[] {
  const money = (minor: number) => formatMinor(minor, line.currency, line.decimals);
  const known = (amount: string, unknown: number, count: number) =>
    unknown >= count ? words.amountNotRecorded : unknown > 0 ? words.notRecordedFor(amount, unknown) : amount;
  const { refunds, disputes } = line;
  const out: string[] = [];
  if (refunds.count > 0) out.push(words.refunds(refunds.count, known(words.returned(money(refunds.amountReturned)), refunds.amountUnknownCount, refunds.count)));
  if (refunds.keptAccessCount > 0) out.push(words.smallRefunds(refunds.keptAccessCount, money(refunds.keptAccessAmount)));
  if (disputes.count > 0) out.push(words.disputes(disputes.count, known(money(disputes.gross), disputes.amountUnknownCount, disputes.count)));
  if (line.amountUnknownPurchases > 0) out.push(amountUnknownText(line.amountUnknownPurchases));
  return out;
}

// --- What the API says about earnings --------------------------------------------------------

/** The API's sentences still say "your share" and "BaseTube"; the screens say "your earnings" and "Base.Tube". */
export function earningsWording(sentence: string): string {
  return sentence
    .replace(/\bBaseTube\b/g, 'Base.Tube')
    .replace(/\bYour share is\b/g, 'Your earnings are')
    .replace(/\byour share is\b/g, 'your earnings are')
    .replace(/\bYour share\b/g, 'Your earnings')
    .replace(/\byour share\b/g, 'your earnings');
}

/** An API sentence in the words of the screens, which say "customer", "your earnings" and "Base.Tube". */
export const screenWords = (sentence: string): string =>
  earningsWording(sentence).replace(/\b([Bb])uyer/g, (_, first: string) => (first === 'B' ? 'Customer' : 'customer'));

/**
 * How earnings are counted, from the API's own definitions: "Your earnings are what buyers paid
 * minus Base.Tube's 10% fee, …". The percentage is only added when the API's fee sentence states one.
 */
export function earningsDefinition(definitions: Partial<Pick<Definitions, 'proceeds' | 'platformFee'>> | undefined): string | null {
  const proceeds = definitions?.proceeds;
  if (!proceeds) return null;
  const sentence = earningsWording(proceeds);
  const percent = definitions?.platformFee?.match(/(\d+(?:[.,]\d+)?)\s?%/);
  if (!percent || !sentence.includes("Base.Tube's fee")) return sentence;
  return sentence.replace("Base.Tube's fee", `Base.Tube's ${percent[1]}% fee`);
}

/** Said when the API does not send its own sentence. */
export const EARNINGS_BEFORE_CARD_FEE_FALLBACK = words.cardFee;

/**
 * The line that says earnings are shown before the card processing fee: the API's
 * `earningsBeforeCardFee` sentence when it sends one, otherwise the app's. No amount: the
 * screens show no fee breakdown.
 */
export function earningsCardFeeLine(definitions: Partial<Pick<Definitions, 'earningsBeforeCardFee'>> | undefined): string {
  const fromApi = definitions?.earningsBeforeCardFee;
  return typeof fromApi === 'string' && fromApi.trim() ? earningsWording(fromApi.trim()) : EARNINGS_BEFORE_CARD_FEE_FALLBACK;
}
