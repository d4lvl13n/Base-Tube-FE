/**
 * "How numbers are counted": the help page's content. Pure, unit-tested.
 *
 * The sentences come from the API (`definitions` of GET /creator/business/overview), in the
 * screens' words. When the API is not reachable, the same sentences kept in the copy file are
 * shown instead. Fees, gross sales and net received are not listed: the screens show the
 * creator's earnings only.
 */
import { hubBusiness } from '../../copy/hubBusiness';
import type { DefinitionKey, Definitions } from '../../../types/creatorBusiness';
import { EARNINGS_LABEL, earningsCardFeeLine, earningsDefinition, screenWords } from './businessFormat';

export const HELP_PATH = '/creator-hub/business/help';

const { sections, terms, own, fallback } = hubBusiness.help;

/** The API's sentences, used only when the API does not answer. */
export const FALLBACK_DEFINITIONS: Partial<Definitions> = fallback;

export interface HelpEntry {
  term: string;
  sentence: string;
}

export interface HelpSection {
  id: string;
  title: string;
  entries: HelpEntry[];
}

/** A sentence of the API, or one the screens write themselves. */
type Item = (DefinitionKey & keyof typeof terms) | keyof typeof own;

const GROUPS: ReadonlyArray<{ id: keyof typeof sections; items: readonly Item[] }> = [
  { id: 'earnings', items: ['refunded', 'disputed', 'amountUnknown', 'currencies', 'paymentMoment'] },
  { id: 'buyers', items: ['purchase', 'unit', 'buyer', 'newBuyer', 'returningBuyer', 'activeHolder', 'sold'] },
  { id: 'visits', items: ['visits', 'uniqueVisitors', 'checkoutStarted', 'paidCheckout', 'abandoned', 'conversion', 'source'] },
  { id: 'opened', items: ['opened', 'neverOpened', 'started', 'previews'] },
  { id: 'periods', items: ['days', 'previousPeriod', 'allTime', 'series'] },
  { id: 'privacy', items: ['canContact', 'emails', 'averages'] },
];

const isOwn = (item: Item): item is keyof typeof own => item in own;

/** What the API defines in words; a blank sentence does not erase the kept one. */
function known(api: Partial<Definitions> | undefined | null): Partial<Definitions> {
  const sent = Object.entries(api ?? {}).filter(([, value]) => typeof value === 'string' && value.trim());
  return { ...FALLBACK_DEFINITIONS, ...Object.fromEntries(sent) };
}

/** The help page's sections. How earnings are counted comes first, with the line about the card fee. */
export function helpSections(api: Partial<Definitions> | undefined | null): HelpSection[] {
  const definitions = known(api);
  const earnings = [earningsDefinition(definitions), earningsCardFeeLine(definitions)].filter(Boolean).join(' ');
  return GROUPS.map(({ id, items }) => {
    const entries = items.flatMap((item): HelpEntry[] => {
      const sentence = isOwn(item) ? own[item] : definitions[item];
      return sentence ? [{ term: terms[item], sentence: screenWords(sentence) }] : [];
    });
    return { id, title: sections[id], entries: id === 'earnings' ? [{ term: EARNINGS_LABEL, sentence: screenWords(earnings) }, ...entries] : entries };
  });
}
